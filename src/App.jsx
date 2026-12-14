import { useEffect, useRef, useState } from 'react';
import { normalizarPaises, WorldBankAPI } from './lib/WorldBankAPI.js';
import respaldoBancoMundial from './data/banco-mundial.json';
import { Cabecera } from './components/Cabecera.jsx';
import { BuscadorPaises } from './components/BuscadorPaises.jsx';
import { CreditosPlanetas, Planeta, Tierra } from './components/Planetas.jsx';
import { FichaPais } from './components/FichaPais.jsx';
import { VistaFavoritos } from './components/VistaFavoritos.jsx';
import { VolverArriba } from './components/VolverArriba.jsx';

const api = new WorldBankAPI();
const paisesLocales = normalizarPaises(respaldoBancoMundial.paises);
const claveFavoritos = 'worldscope-favoritos';

function leerFavoritos() {
    try {
        const guardados = JSON.parse(localStorage.getItem(claveFavoritos));
        return Array.isArray(guardados)
            ? [...new Set(guardados.filter(codigo => typeof codigo === 'string'))]
            : [];
    } catch {
        return [];
    }
}

export function App() {
    const tituloPortada = useRef(null);
    const [ruta, setRuta] = useState(() => window.location.hash);
    const [favoritos, setFavoritos] = useState(leerFavoritos);
    const [errorGuardado, setErrorGuardado] = useState(false);
    const [paises, setPaises] = useState(paisesLocales);

    useEffect(() => {
        function actualizarRuta() {
            setRuta(window.location.hash);
            window.scrollTo(0, 0);
        }

        window.addEventListener('hashchange', actualizarRuta);
        return () => window.removeEventListener('hashchange', actualizarRuta);
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(claveFavoritos, JSON.stringify(favoritos));
            setErrorGuardado(false);
        } catch {
            setErrorGuardado(true);
        }
    }, [favoritos]);

    useEffect(() => {
        let vigente = true;

        api.obtenerPaises()
            .then(actualizados => {
                if (!vigente) return;
                const porCodigo = new Map(paisesLocales.map(pais => [pais.id, pais]));
                actualizados.forEach(pais => porCodigo.set(pais.id, pais));
                setPaises([...porCodigo.values()]);
            })
            .catch(error => {
                if (vigente) console.warn('No se pudo actualizar el catálogo del Banco Mundial.', error);
            });

        return () => { vigente = false; };
    }, []);

    function alternarFavorito(codigo) {
        setFavoritos(anteriores => anteriores.includes(codigo)
            ? anteriores.filter(actual => actual !== codigo)
            : [...anteriores, codigo]);
    }

    function quitarFavorito(codigo) {
        setFavoritos(anteriores => anteriores.filter(actual => actual !== codigo));
    }

    const enFavoritos = ruta === '#/favoritos';
    const codigoPais = ruta.startsWith('#/pais/') ? ruta.slice(7) : null;
    const pais = paises.find(actual => actual.id === codigoPais);

    return (
        <>
            <Cabecera totalFavoritos={favoritos.length} enFavoritos={enFavoritos} />
            <main className={enFavoritos ? 'main-favoritos' : undefined}>
                {errorGuardado && (
                    <p className="avisos" role="alert">No se pudieron guardar los favoritos en este navegador.</p>
                )}
                {enFavoritos ? (
                    <VistaFavoritos favoritos={favoritos} paises={paises} onQuitar={quitarFavorito} />
                ) : (
                    <section id="vista-inicio" className={pais ? 'vista vista-con-ficha' : 'vista'}>
                        {pais && (
                            <div className="cielo-fugaces" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                            </div>
                        )}
                        <div className={codigoPais === null ? 'inicio-portada' : 'inicio-portada inicio-portada-compacta'}>
                            {pais && (
                                <>
                                    <Planeta id="mercurio" />
                                    <Planeta id="saturno" />
                                </>
                            )}
                            <div className="globo-contenedor">
                                <Tierra />
                                <div className="globo-capa">
                                    <h1 ref={tituloPortada} tabIndex={pais ? -1 : undefined}>Explora el mundo en datos</h1>
                                    <BuscadorPaises
                                        paises={paises}
                                        disponible
                                    />
                                </div>
                            </div>
                        </div>
                        {pais && (
                            <div className="fondo-ficha">
                                <FichaPais
                                    key={pais.id}
                                    api={api}
                                    pais={pais}
                                    esFavorito={favoritos.includes(pais.id)}
                                    onAlternarFavorito={alternarFavorito}
                                />
                            </div>
                        )}
                        {codigoPais !== null && !pais && (
                            <p className="avisos" role="status">País no encontrado.</p>
                        )}
                    </section>
                )}
            </main>
            {pais && <VolverArriba key={pais.id} destino={tituloPortada} />}
            <footer className="pie">
                <div className="pie-interior">
                    <a href="#/" className="pie-logo"><span aria-hidden="true">🌍</span> WorldScope</a>
                    <div className="pie-fuentes">
                        <p>Datos del <a href="https://data.worldbank.org/">Banco Mundial</a></p>
                        <CreditosPlanetas />
                        {enFavoritos && (
                            <p>
                                <a href="https://esawebb.org/images/weic2212a/">Nebulosa de la Tarántula</a>
                                {' · NASA, ESA, CSA, and STScI · '}
                                <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
                            </p>
                        )}
                    </div>
                </div>
            </footer>
        </>
    );
}
