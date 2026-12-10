import { useEffect, useRef, useState } from 'react';
import { catalogo } from '../../js/catalogo.js';
import { IndicadorDerivado } from '../../js/IndicadorDerivado.js';
import { BanderaPais } from './BanderaPais.jsx';
import { BotonFavorito } from './BotonFavorito.jsx';
import { DialogoHistorico } from './DialogoHistorico.jsx';
import { Planeta } from './Planetas.jsx';
import { TarjetaIndicador } from './TarjetaIndicador.jsx';

const grupos = new Map();
const directos = [];
const derivados = [];
for (const indicador of catalogo) {
    if (!grupos.has(indicador.categoria)) grupos.set(indicador.categoria, []);
    grupos.get(indicador.categoria).push(indicador);
    if (indicador instanceof IndicadorDerivado) derivados.push(indicador);
    else directos.push(indicador);
}
const codigosDirectos = directos.map(indicador => indicador.codigo);
const planetaPorCategoria = {
    Demografía: 'venus',
    Economía: 'marte',
    Salud: 'jupiter',
    Sociedad: 'urano',
};

export function FichaPais({ api, pais, esFavorito, onAlternarFavorito }) {
    const ficha = useRef(null);
    const [datos, setDatos] = useState({});
    const [intento, setIntento] = useState(0);
    const [indicadorSeleccionado, setIndicadorSeleccionado] = useState(null);
    const codigoPais = pais.id;

    useEffect(() => {
        const zonas = ficha.current.querySelectorAll('.zona-fugaz');
        const observador = new IntersectionObserver(entradas => {
            for (const { target, isIntersecting } of entradas) {
                target.classList.toggle('fugaz-visible', isIntersecting);
            }
        }, { threshold: 0.25 });

        zonas.forEach(zona => observador.observe(zona));
        return () => observador.disconnect();
    }, []);

    useEffect(() => {
        let vigente = true;

        function cargarIndicador(indicador) {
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

        api.obtenerUltimosIndicadores(codigoPais, codigosDirectos)
            .then(ultimos => {
                if (vigente) setDatos(anteriores => ({ ...anteriores, ...ultimos }));
            })
            .catch(() => {
                if (vigente) directos.forEach(cargarIndicador);
            });

        derivados.forEach(cargarIndicador);

        return () => { vigente = false; };
    }, [api, codigoPais, intento]);

    function reintentar() {
        setDatos(anteriores => Object.fromEntries(
            Object.entries(anteriores).filter(([, dato]) => !dato.error),
        ));
        setIntento(anterior => anterior + 1);
    }

    const hayError = Object.values(datos).some(dato => dato.error);
    const cargando = Object.keys(datos).length < catalogo.length;

    return (
        <section ref={ficha} className="bloque" aria-labelledby="nombre-pais">
            <div className="pais-cabecera">
                <div className="pais-identidad">
                    <BanderaPais codigo={pais.iso2Code} destacada />
                    <h2 id="nombre-pais">{pais.name}</h2>
                </div>
                <BotonFavorito esFavorito={esFavorito} onAlternar={() => onAlternarFavorito(codigoPais)} />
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
                    <div className="grupo-cabecera zona-fugaz">
                        <h4>{categoria}</h4>
                        <Planeta id={planetaPorCategoria[categoria]} />
                    </div>
                    <div className="rejilla">
                        {indicadores.map(indicador => (
                            <TarjetaIndicador
                                key={indicador.codigo}
                                indicador={indicador}
                                dato={datos[indicador.codigo]}
                                onAbrirHistorico={() => setIndicadorSeleccionado(indicador)}
                            />
                        ))}
                    </div>
                </div>
            ))}
            <div className="cierre-ficha zona-fugaz">
                <Planeta id="neptuno" />
            </div>
            {indicadorSeleccionado && (
                <DialogoHistorico
                    api={api}
                    pais={pais}
                    indicador={indicadorSeleccionado}
                    onCerrar={() => setIndicadorSeleccionado(null)}
                />
            )}
        </section>
    );
}
