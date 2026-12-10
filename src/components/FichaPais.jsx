import { useEffect, useState } from 'react';
import { catalogo } from '../../js/catalogo.js';
import { TarjetaIndicador } from './TarjetaIndicador.jsx';

const grupos = new Map();
for (const indicador of catalogo) {
    if (!grupos.has(indicador.categoria)) grupos.set(indicador.categoria, []);
    grupos.get(indicador.categoria).push(indicador);
}

export function FichaPais({ api, pais, esFavorito, onAlternarFavorito }) {
    const [datos, setDatos] = useState({});
    const [intento, setIntento] = useState(0);
    const codigoPais = pais.id;

    useEffect(() => {
        let vigente = true;

        for (const indicador of catalogo) {
            indicador.obtenerUltimoDato(api, codigoPais)
                .then(dato => {
                    if (!vigente) return;
                    setDatos(anteriores => ({
                        ...anteriores,
                        [indicador.codigo]: dato,
                    }));
                })
                .catch(() => {
                    if (vigente) {
                        setDatos(anteriores => ({ ...anteriores, [indicador.codigo]: { error: true } }));
                    }
                });
        }

        return () => { vigente = false; };
    }, [api, codigoPais, intento]);

    function reintentar() {
        setDatos({});
        setIntento(anterior => anterior + 1);
    }

    const hayError = Object.values(datos).some(dato => dato.error);
    const cargando = Object.keys(datos).length < catalogo.length;

    return (
        <section className="bloque" aria-labelledby="nombre-pais">
            <div className="pais-cabecera">
                <h2 id="nombre-pais">{pais.name}</h2>
                <button
                    className="boton-favorito"
                    type="button"
                    aria-pressed={esFavorito}
                    onClick={() => onAlternarFavorito(codigoPais)}
                >
                    <span aria-hidden="true">{esFavorito ? '★' : '☆'}</span> Favorito
                </button>
                <p>{pais.region.value.trim()}{pais.capitalCity && ` · Capital: ${pais.capitalCity}`}</p>
            </div>
            <h3>Últimos datos disponibles</h3>
            {cargando && <p role="status">Cargando indicadores…</p>}
            {hayError && (
                <div>
                    <p role="alert">No se pudieron cargar todos los indicadores.</p>
                    <button className="boton-secundario" type="button" onClick={reintentar}>Reintentar indicadores</button>
                </div>
            )}
            {Array.from(grupos, ([categoria, indicadores]) => (
                <div className="grupo-indicadores" key={categoria}>
                    <h4>{categoria}</h4>
                    <div className="rejilla">
                        {indicadores.map(indicador => (
                            <TarjetaIndicador
                                key={indicador.codigo}
                                indicador={indicador}
                                dato={datos[indicador.codigo]}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </section>
    );
}
