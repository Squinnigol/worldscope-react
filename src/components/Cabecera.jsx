export function Cabecera({ totalFavoritos, enFavoritos }) {
    return (
        <header className="cabecera">
            <a href="#/" className="logo" aria-label="WorldScope, inicio">
                <span aria-hidden="true">🌍</span> <span className="logo-texto">WorldScope</span>
            </a>
            <nav aria-label="Navegación principal">
                <a href="#/favoritos" aria-current={enFavoritos ? 'page' : undefined}>
                    <span aria-hidden="true">★</span> Favoritos
                    {totalFavoritos > 0 && <span className="contador">{totalFavoritos}</span>}
                </a>
            </nav>
        </header>
    );
}
