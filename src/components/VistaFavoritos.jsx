import { BanderaPais } from './BanderaPais.jsx';

export function VistaFavoritos({ favoritos, paises, onQuitar }) {
    const total = favoritos.length;

    return (
        <section className="vista vista-favoritos" aria-labelledby="titulo-favoritos">
            <header className="favoritos-encabezado">
                <h1 id="titulo-favoritos"><span aria-hidden="true">★</span> Favoritos</h1>
                {total > 0 && <p>{total === 1 ? '1 país guardado' : `${total} países guardados`}</p>}
            </header>
            {total === 0 ? (
                <div className="favoritos-vacio">
                    <p>Todavía no tienes favoritos. Busca un país y pulsa Guardar en su ficha.</p>
                    <a href="#/" className="favorito-ver">Explorar países <span aria-hidden="true">→</span></a>
                </div>
            ) : (
                <ul className="lista-favoritos">
                    {favoritos.map(codigo => {
                        const pais = paises.find(actual => actual.id === codigo);
                        const nombre = pais?.name ?? codigo;
                        const detalle = [pais?.region?.value?.trim(), pais?.capitalCity].filter(Boolean).join(' · ');

                        return (
                            <li key={codigo}>
                                <a href={`#/pais/${codigo}`} className="favorito-enlace">
                                    <BanderaPais codigo={pais?.iso2Code} destacada />
                                    <span className="favorito-pais">
                                        <strong>{nombre}</strong>
                                        {detalle && <span>{detalle}</span>}
                                    </span>
                                    <span className="favorito-ver" aria-hidden="true">Ver ficha →</span>
                                </a>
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
