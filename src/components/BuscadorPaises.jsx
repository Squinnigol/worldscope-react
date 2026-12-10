import { useEffect, useId, useRef, useState } from 'react';
import { MaquinaDeEscribir } from '../../js/MaquinaDeEscribir.js';

function normalizar(texto) {
    return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function BuscadorPaises({ paises, disponible }) {
    const [consulta, setConsulta] = useState('');
    const [abierto, setAbierto] = useState(false);
    const [indiceActivo, setIndiceActivo] = useState(-1);
    const campo = useRef(null);
    const opcionActiva = useRef(null);
    const idLista = useId();
    const texto = normalizar(consulta);
    const animar = disponible && paises.length > 0 && !consulta;
    const resultados = texto
        ? paises.filter(pais => normalizar(pais.name).includes(texto)).slice(0, 8)
        : [];
    const listaVisible = abierto && resultados.length > 0;
    const idActivo = listaVisible && resultados[indiceActivo]
        ? `${idLista}-${resultados[indiceActivo].id}`
        : undefined;

    useEffect(() => {
        if (!animar) return;

        const animacion = new MaquinaDeEscribir(campo.current, paises.map(pais => pais.name));
        return () => animacion.destruir();
    }, [animar, paises]);

    useEffect(() => {
        if (idActivo) opcionActiva.current?.scrollIntoView({ block: 'nearest' });
    }, [idActivo]);

    function cerrarLista() {
        setAbierto(false);
        setIndiceActivo(-1);
    }

    function limpiarBusqueda() {
        setConsulta('');
        cerrarLista();
    }

    function manejarTecla(evento) {
        if (evento.key === 'Tab') {
            cerrarLista();
            return;
        }

        if (evento.nativeEvent.isComposing || evento.altKey || evento.ctrlKey
            || evento.metaKey || evento.shiftKey) return;

        if (evento.key === 'Escape' && consulta) {
            evento.preventDefault();
            limpiarBusqueda();
            return;
        }

        if (resultados.length === 0) return;

        if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
            evento.preventDefault();
            setAbierto(true);
            setIndiceActivo(indice => {
                if (evento.key === 'ArrowDown') return Math.min(indice + 1, resultados.length - 1);
                return indice < 0 ? resultados.length - 1 : Math.max(indice - 1, 0);
            });
        } else if (evento.key === 'Enter' && listaVisible) {
            evento.preventDefault();
            const pais = resultados[Math.max(indiceActivo, 0)];
            limpiarBusqueda();
            window.location.hash = `/pais/${pais.id}`;
        }
    }

    return (
        <div
            className="buscador buscador-grande"
            role="search"
            onBlur={evento => {
                if (!evento.currentTarget.contains(evento.relatedTarget)) cerrarLista();
            }}
        >
            <input
                ref={campo}
                type="search"
                role="combobox"
                aria-label="Buscar país"
                aria-autocomplete="list"
                aria-expanded={listaVisible}
                aria-controls={listaVisible ? idLista : undefined}
                aria-activedescendant={idActivo}
                placeholder="Buscar país…"
                autoComplete="off"
                value={consulta}
                disabled={!disponible}
                onFocus={() => setAbierto(true)}
                onChange={evento => {
                    setConsulta(evento.target.value);
                    setAbierto(true);
                    setIndiceActivo(-1);
                }}
                onKeyDown={manejarTecla}
            />
            {listaVisible && (
                <ul id={idLista} role="listbox" aria-label="Países encontrados" tabIndex={-1}>
                    {resultados.map((pais, indice) => (
                        <li key={pais.id} role="presentation">
                            <a
                                id={`${idLista}-${pais.id}`}
                                ref={indice === indiceActivo ? opcionActiva : undefined}
                                href={`#/pais/${pais.id}`}
                                role="option"
                                tabIndex={-1}
                                aria-selected={indice === indiceActivo}
                                onMouseDown={evento => {
                                    if (evento.button === 0) evento.preventDefault();
                                }}
                                onClick={limpiarBusqueda}
                            >
                                {pais.iso2Code && (
                                    <img
                                        src={`https://flagcdn.com/w40/${pais.iso2Code.toLowerCase()}.png`}
                                        alt=""
                                        width={24}
                                        onError={evento => { evento.currentTarget.hidden = true; }}
                                    />
                                )}
                                {pais.name}
                            </a>
                        </li>
                    ))}
                </ul>
            )}
            {abierto && texto && resultados.length === 0 && (
                <ul><li><span role="status">No se encontraron países.</span></li></ul>
            )}
        </div>
    );
}
