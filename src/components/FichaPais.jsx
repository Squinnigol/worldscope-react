import { useCallback, useEffect, useRef, useState } from 'react';
import { catalogo } from '../lib/catalogo.js';
import respaldoBancoMundial from '../data/banco-mundial.json';
import { IndicadorDerivado } from '../lib/IndicadorDerivado.js';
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
const lotesDirectos = [];
for (let indice = 0; indice < directos.length; indice += 4) {
    lotesDirectos.push(directos.slice(indice, indice + 4));
}
const fechaRespaldo = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(respaldoBancoMundial.fecha));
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
    const respaldo = respaldoBancoMundial.indicadores[codigoPais];
    const actualizarDesdeHistorico = useCallback((codigo, serie) => {
        setDatos(anteriores => ({
            ...anteriores,
            [codigo]: { valor: serie.ultimoValor(), anio: serie.ultimoAnio() },
        }));
    }, []);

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
                .catch(error => {
                    console.error(`Error al cargar ${indicador.codigo} para ${codigoPais}:`, error);
                    if (vigente) {
                        setDatos(anteriores => Object.hasOwn(anteriores, indicador.codigo)
                            ? anteriores
                            : { ...anteriores, [indicador.codigo]: { error: true } });
                    }
                });
        }

        function cargarSinRespaldo(indicadores) {
            indicadores.filter(indicador => !respaldo?.[indicador.codigo])
                .forEach(cargarIndicador);
        }

        lotesDirectos.forEach(lote => {
            if (lote.length === 1) {
                cargarIndicador(lote[0]);
                return;
            }
            api.obtenerUltimosIndicadores(codigoPais, lote.map(indicador => indicador.codigo))
                .then(ultimos => {
                    if (!vigente) return;
                    setDatos(anteriores => ({ ...ultimos, ...anteriores }));
                    cargarSinRespaldo(lote.filter(indicador => !Object.hasOwn(ultimos, indicador.codigo)));
                })
                .catch(error => {
                    console.warn(`Error al cargar un grupo de indicadores para ${codigoPais}:`, error);
                    if (vigente) cargarSinRespaldo(lote);
                });
        });

        derivados.forEach(cargarIndicador);

        return () => { vigente = false; };
    }, [api, codigoPais, intento, respaldo]);

    function reintentar() {
        setDatos(anteriores => Object.fromEntries(
            Object.entries(anteriores).filter(([, dato]) => !dato.error),
        ));
        setIntento(anterior => anterior + 1);
    }

    function datoVisible(codigo) {
        const dato = datos[codigo];
        if (Number.isFinite(dato?.valor) || !Object.hasOwn(respaldo ?? {}, codigo)) return dato;
        const valorLocal = respaldo[codigo];
        return valorLocal ? { valor: valorLocal[0], anio: valorLocal[1] } : { valor: null };
    }

    const hayError = catalogo.some(indicador => datoVisible(indicador.codigo)?.error);
    const cargando = catalogo.some(indicador => !datoVisible(indicador.codigo));
    const usaRespaldo = catalogo.some(({ codigo }) => respaldo?.[codigo] && !Number.isFinite(datos[codigo]?.valor));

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
            {usaRespaldo && <p>Algunos valores proceden de la copia del {fechaRespaldo}.</p>}
            {cargando && <p role="status">Cargando indicadores…</p>}
            {hayError && (
                <div>
                    <p role="alert">No se pudieron cargar todos los indicadores del Banco Mundial. Comprueba tu conexión y vuelve a intentarlo.</p>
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
                                dato={datoVisible(indicador.codigo)}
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
                    onSerie={actualizarDesdeHistorico}
                    onCerrar={() => setIndicadorSeleccionado(null)}
                />
            )}
        </section>
    );
}
