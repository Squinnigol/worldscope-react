export function VistaFavoritos({ favoritos, paises, onQuitar }) {
    return (
        <section className="vista" aria-labelledby="titulo-favoritos">
            <h1 id="titulo-favoritos">Favoritos</h1>
            {favoritos.length === 0 ? (
                <p>Todavía no tienes favoritos. Busca un país y pulsa el botón Favorito para guardarlo.</p>
            ) : (
                <ul className="lista-favoritos">
                    {favoritos.map(codigo => {
                        const nombre = paises.find(pais => pais.id === codigo)?.name ?? codigo;

                        return (
                            <li key={codigo}>
                                <a href={`#/pais/${codigo}`}>{nombre}</a>
                                <button
                                    className="boton-quitar"
                                    type="button"
                                    aria-label={`Quitar ${nombre} de favoritos`}
                                    onClick={() => onQuitar(codigo)}
                                >
                                    Quitar
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
