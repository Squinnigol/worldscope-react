import { useState } from 'react';

export function BotonFavorito({ esFavorito, onAlternar }) {
    const [destello, setDestello] = useState(false);

    function alternar() {
        const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setDestello(!esFavorito && !reducirMovimiento);
        onAlternar();
    }

    return (
        <button
            className="boton-favorito"
            type="button"
            aria-pressed={esFavorito}
            aria-label={esFavorito ? 'Guardado en favoritos' : 'Guardar en favoritos'}
            title={esFavorito ? 'Quitar de favoritos' : undefined}
            onClick={alternar}
        >
            <span className="favorito-icono" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                    <path d="m12 2.8 2.85 5.85 6.45.95-4.65 4.55 1.1 6.45L12 17.55l-5.75 3.05 1.1-6.45L2.7 9.6l6.45-.95Z" />
                </svg>
                {destello && <span className="favorito-destello" onAnimationEnd={() => setDestello(false)} />}
            </span>
            {esFavorito ? 'Guardado' : 'Guardar'}
        </button>
    );
}
