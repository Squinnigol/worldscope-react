import { useEffect, useRef, useState } from 'react';

const tiempoEncendido = 100;
const duracionVuelo = 720;

export function VolverArriba({ destino }) {
    const [visible, setVisible] = useState(false);
    const [despegando, setDespegando] = useState(false);
    const fotograma = useRef(null);

    useEffect(() => {
        function comprobarDesplazamiento() {
            setVisible(window.scrollY > 0);
        }

        comprobarDesplazamiento();
        window.addEventListener('scroll', comprobarDesplazamiento, { passive: true });
        return () => {
            window.removeEventListener('scroll', comprobarDesplazamiento);
            if (fotograma.current !== null) window.cancelAnimationFrame(fotograma.current);
        };
    }, []);

    function subir(evento) {
        if (fotograma.current !== null) return;

        const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

        function terminarVuelo() {
            fotograma.current = null;
            destino.current?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'instant' });
            setVisible(false);
            setDespegando(false);
        }

        if (movimientoReducido.matches) {
            terminarVuelo();
            return;
        }

        const boton = evento.currentTarget;
        const desplazamientoInicial = window.scrollY;
        const recorridoCohete = boton.getBoundingClientRect().bottom + 8;
        const inicio = performance.now() + tiempoEncendido;

        function avanzar(tiempo) {
            const progreso = Math.max(0, Math.min(1, (tiempo - inicio) / duracionVuelo));
            if (progreso === 1 || movimientoReducido.matches) {
                terminarVuelo();
                return;
            }

            if (progreso > 0) {
                const avance = progreso * progreso * (3 - 2 * progreso);
                boton.style.setProperty('--desplazamiento-cohete', `${-recorridoCohete * avance}px`);
                window.scrollTo({ top: desplazamientoInicial * (1 - avance), behavior: 'instant' });
            }

            fotograma.current = window.requestAnimationFrame(avanzar);
        }

        setDespegando(true);
        fotograma.current = window.requestAnimationFrame(avanzar);
    }

    if (!visible && !despegando) return null;

    return (
        <button
            className="boton-volver-arriba"
            type="button"
            aria-label="Volver arriba"
            aria-disabled={despegando || undefined}
            data-despegando={despegando || undefined}
            onClick={subir}
        >
            <svg className="cohete" viewBox="0 0 32 40" aria-hidden="true" focusable="false">
                <g className="cohete-llama">
                    <path d="M12 26h8c1 4-1.6 8.4-4 12-2.4-3.6-5-8-4-12Z" fill="#ff954a" />
                    <path d="M14 26h4c.5 2.8-.7 5.2-2 7.3-1.3-2.1-2.5-4.5-2-7.3Z" fill="#ffe59a" />
                </g>
                <path d="M10 17 5 22v5l7-3m10-7 5 5v5l-7-3" fill="#8bbdff" />
                <path d="M16 3C10 7.2 8.5 14 9.7 20.2l2.4 4.8h7.8l2.4-4.8C23.5 14 22 7.2 16 3Z" fill="#f2f7ff" />
                <path d="M12.1 24.7h7.8l-1.2 2.1h-5.4Z" fill="#8bbdff" />
                <circle cx="16" cy="13.8" r="3.3" fill="#35659e" />
                <circle cx="15.3" cy="13" r="1" fill="#b6d6ff" />
            </svg>
        </button>
    );
}
