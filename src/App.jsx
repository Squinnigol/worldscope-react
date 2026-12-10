import { useEffect, useState } from 'react';
import { WorldBankAPI } from '../js/WorldBankAPI.js';
import { Cabecera } from './components/Cabecera.jsx';
import { BuscadorPaises } from './components/BuscadorPaises.jsx';
import { FichaPais } from './components/FichaPais.jsx';
import { VistaFavoritos } from './components/VistaFavoritos.jsx';

const api = new WorldBankAPI();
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
    const [ruta, setRuta] = useState(() => window.location.hash);
    const [favoritos, setFavoritos] = useState(leerFavoritos);
    const [errorGuardado, setErrorGuardado] = useState(false);
    const [catalogo, setCatalogo] = useState({ estado: 'cargando', paises: [] });
    const [intento, setIntento] = useState(0);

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
            .then(paises => {
                if (vigente) setCatalogo({ estado: 'listo', paises });
            })
            .catch(() => {
                if (vigente) setCatalogo({ estado: 'error', paises: [] });
            });

        return () => { vigente = false; };
    }, [intento]);

    function reintentarCatalogo() {
        setCatalogo({ estado: 'cargando', paises: [] });
        setIntento(anterior => anterior + 1);
    }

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
    const pais = catalogo.paises.find(actual => actual.id === codigoPais);
    const necesitaCatalogo = !enFavoritos || favoritos.length > 0;

    return (
        <>
            <Cabecera totalFavoritos={favoritos.length} enFavoritos={enFavoritos} />
            <main>
                {errorGuardado && (
                    <p className="avisos" role="alert">No se pudieron guardar los favoritos en este navegador.</p>
                )}
                {necesitaCatalogo && catalogo.estado === 'cargando' && (
                    <p className="avisos" role="status">Cargando países…</p>
                )}
                {necesitaCatalogo && catalogo.estado === 'error' && (
                    <div className="avisos">
                        <p role="alert">No se pudo cargar el catálogo de países del Banco Mundial.</p>
                        <button className="boton-secundario" type="button" onClick={reintentarCatalogo}>Reintentar</button>
                    </div>
                )}
                {enFavoritos ? (
                    <VistaFavoritos favoritos={favoritos} paises={catalogo.paises} onQuitar={quitarFavorito} />
                ) : (
                    <section id="vista-inicio" className="vista">
                        <div className={codigoPais === null ? 'inicio-portada' : 'inicio-portada inicio-portada-compacta'}>
                            <div className="globo-contenedor">
                                <div className="globo" aria-hidden="true" />
                                <div className="globo-capa">
                                    <h1>Explora el mundo en datos</h1>
                                    <BuscadorPaises
                                        paises={catalogo.paises}
                                        disponible={catalogo.estado === 'listo'}
                                    />
                                </div>
                            </div>
                        </div>
                        {pais && (
                            <FichaPais
                                key={pais.id}
                                api={api}
                                pais={pais}
                                esFavorito={favoritos.includes(pais.id)}
                                onAlternarFavorito={alternarFavorito}
                            />
                        )}
                        {codigoPais !== null && !pais && catalogo.estado === 'listo' && (
                            <p className="avisos" role="status">País no encontrado.</p>
                        )}
                    </section>
                )}
            </main>
            <footer className="pie">
                <p>Datos del <a href="https://data.worldbank.org/">Banco Mundial</a></p>
                <p>Imagen de la Tierra de NASA Blue Marble</p>
            </footer>
        </>
    );
}
