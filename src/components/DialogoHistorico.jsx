import { useEffect, useRef, useState } from 'react';

const formatoValor = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
const formatoEje = new Intl.NumberFormat('es-ES', {
    notation: 'compact',
    maximumFractionDigits: 2,
});

function GraficoHistorico({ puntos, unidad }) {
    const [indiceActivo, setIndiceActivo] = useState(null);
    const ancho = 520;
    const alto = 245;
    const primerAnio = puntos[0].anio;
    const ultimoAnio = puntos.at(-1).anio;
    const valores = puntos.map(punto => punto.valor);
    const minimo = Math.min(...valores);
    const maximo = Math.max(...valores);
    const margen = minimo === maximo ? Math.abs(minimo) * 0.05 || 1 : 0;
    const yMin = minimo - margen;
    const yMax = maximo + margen;
    const xInicio = 98;
    const xFin = 504;
    const yInicio = 18;
    const yFin = 214;
    const marcas = Array.from({ length: 5 }, (_, i) => yMin + (yMax - yMin) * i / 4);
    const etiquetasCompactas = marcas.map(valor => formatoEje.format(valor));
    const etiquetas = new Set(etiquetasCompactas).size === marcas.length
        ? etiquetasCompactas
        : marcas.map(valor => formatoValor.format(valor));

    function posicionY(valor) {
        return yFin - (valor - yMin) / (yMax - yMin) * (yFin - yInicio);
    }

    const coordenadas = puntos.map(({ anio, valor }) => ({
        anio,
        valor,
        x: primerAnio === ultimoAnio
            ? (xInicio + xFin) / 2
            : xInicio + (anio - primerAnio) / (ultimoAnio - primerAnio) * (xFin - xInicio),
        y: posicionY(valor),
    }));

    const linea = coordenadas.map(({ anio, x, y }, i) => {
        const unir = coordenadas[i - 1]?.anio === anio - 1;
        return `${unir ? 'L' : 'M'} ${x} ${y}`;
    }).join(' ');
    const activo = coordenadas[indiceActivo];

    function seleccionarPunto(evento) {
        const area = evento.currentTarget.getBoundingClientRect();
        const x = (evento.clientX - area.left) * ancho / area.width;
        const y = (evento.clientY - area.top) * alto / area.height;
        if (x < xInicio - 6 || x > xFin + 6 || y < yInicio - 6 || y > yFin + 6) {
            setIndiceActivo(null);
            return;
        }

        const indice = coordenadas.reduce((masCercano, punto, i) => (
            Math.abs(punto.x - x) < Math.abs(coordenadas[masCercano].x - x) ? i : masCercano
        ), 0);
        setIndiceActivo(indice);
    }

    return (
        <>
            <figure className="grafico-historico">
                <figcaption>{unidad} · {primerAnio === ultimoAnio ? primerAnio : `${primerAnio}–${ultimoAnio}`}</figcaption>
                <div className="historico-trazado">
                    <svg
                        viewBox={`0 0 ${ancho} ${alto}`}
                        role="img"
                        aria-label={`Serie de ${primerAnio} a ${ultimoAnio}. Los valores por año están debajo del gráfico.`}
                        onPointerMove={seleccionarPunto}
                        onPointerDown={seleccionarPunto}
                        onPointerLeave={evento => {
                            if (evento.pointerType !== 'touch') setIndiceActivo(null);
                        }}
                    >
                        {marcas.map((valor, i) => (
                            <g key={i}>
                                <line x1={xInicio} x2={xFin} y1={posicionY(valor)} y2={posicionY(valor)} />
                                <text x={xInicio - 8} y={posicionY(valor)} textAnchor="end" dominantBaseline="middle">
                                    {etiquetas[i]}
                                </text>
                            </g>
                        ))}
                        <path d={linea} />
                        {coordenadas.map(({ anio, x, y }) => <circle key={anio} cx={x} cy={y} r={2.2} />)}
                        {activo && (
                            <g className="historico-punto-activo" aria-hidden="true">
                                <line x1={activo.x} x2={activo.x} y1={yInicio} y2={yFin} />
                                <circle cx={activo.x} cy={activo.y} r={6} />
                            </g>
                        )}
                        <text x={coordenadas[0].x} y="238" textAnchor={puntos.length === 1 ? 'middle' : 'start'}>
                            {primerAnio}
                        </text>
                        {primerAnio !== ultimoAnio && <text x={xFin} y="238" textAnchor="end">{ultimoAnio}</text>}
                    </svg>
                    {activo && (
                        <div
                            className="historico-informacion"
                            data-posicion={activo.y < 85 ? 'debajo' : 'encima'}
                            style={{ '--punto-x': `${activo.x / ancho * 100}%`, '--punto-y': `${activo.y / alto * 100}%` }}
                        >
                            <strong>{activo.anio}</strong>
                            <span>{formatoValor.format(activo.valor)} · {unidad}</span>
                        </div>
                    )}
                </div>
            </figure>
            <details className="tabla-historico">
                <summary>Ver datos por año</summary>
                <table>
                    <thead>
                        <tr><th scope="col">Año</th><th scope="col">{unidad}</th></tr>
                    </thead>
                    <tbody>
                        {puntos.map(({ anio, valor }) => (
                            <tr key={anio}><th scope="row">{anio}</th><td>{formatoValor.format(valor)}</td></tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </>
    );
}

export function DialogoHistorico({ api, pais, indicador, onSerie, onCerrar }) {
    const dialogo = useRef(null);
    const [resultado, setResultado] = useState({ estado: 'cargando' });
    const [intento, setIntento] = useState(0);
    const codigoPais = pais.id;

    useEffect(() => {
        const ventana = dialogo.current;
        ventana.showModal();
        return () => { ventana.close(); };
    }, []);

    useEffect(() => {
        let vigente = true;

        indicador.obtenerSerie(api, codigoPais)
            .then(serie => {
                if (!vigente) return;
                const puntos = serie.puntos;
                onSerie(indicador.codigo, serie);
                setResultado(puntos.length > 0 ? { estado: 'listo', puntos } : { estado: 'vacio' });
            })
            .catch(error => {
                console.error(`Error al cargar el histórico de ${indicador.codigo} para ${codigoPais}:`, error);
                if (vigente) setResultado({ estado: 'error' });
            });

        return () => { vigente = false; };
    }, [api, codigoPais, indicador, intento, onSerie]);

    function reintentar() {
        setResultado({ estado: 'cargando' });
        setIntento(anterior => anterior + 1);
    }

    return (
        <dialog ref={dialogo} className="dialogo-historico" aria-labelledby="titulo-historico" onClose={onCerrar}>
            <div className="historico-cabecera">
                <div>
                    <h2 id="titulo-historico">{indicador.nombre}</h2>
                    <p>{pais.name}</p>
                </div>
                <form method="dialog">
                    <button className="boton-secundario" type="submit" autoFocus>Cerrar</button>
                </form>
            </div>
            {resultado.estado === 'cargando' && <p role="status">Cargando histórico…</p>}
            {resultado.estado === 'vacio' && <p role="status">No hay datos históricos para este indicador.</p>}
            {resultado.estado === 'error' && (
                <div>
                    <p role="alert">No se pudo cargar el histórico.</p>
                    <button className="boton-secundario" type="button" onClick={reintentar}>Reintentar</button>
                </div>
            )}
            {resultado.estado === 'listo' && <GraficoHistorico puntos={resultado.puntos} unidad={indicador.unidad} />}
        </dialog>
    );
}
