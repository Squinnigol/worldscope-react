import { useEffect, useRef } from 'react';
import { cargarTextura, prepararPlaneta } from '../lib/renderizarPlaneta.js';

const intervalo = 1000 / 24;

export function GloboEnRotacion({ textura, ajustes, texturaAnillos }) {
    const lienzo = useRef(null);

    useEffect(() => {
        const canvas = lienzo.current;
        const preferencias = window.matchMedia('(prefers-reduced-motion: reduce)');
        let vigente = true;
        let enPantalla = false;
        let cargando = false;
        let mapa;
        let mapaAnillos;
        let resolucion = 0;
        let dibujar;
        let fotograma = null;
        let giro = ajustes.inicio;
        let ultimoDibujo = null;

        function animar(tiempo) {
            if (ultimoDibujo === null) ultimoDibujo = tiempo;

            const transcurrido = tiempo - ultimoDibujo;
            if (transcurrido >= intervalo) {
                giro = (giro - ajustes.sentido * transcurrido / ajustes.periodo) % 1;
                dibujar(giro);
                ultimoDibujo = tiempo;
            }

            fotograma = window.requestAnimationFrame(animar);
        }

        function sincronizar() {
            if (fotograma !== null) window.cancelAnimationFrame(fotograma);
            fotograma = null;
            ultimoDibujo = null;

            if (dibujar && enPantalla && !document.hidden && !preferencias.matches) {
                fotograma = window.requestAnimationFrame(animar);
            }
        }

        function ajustarResolucion() {
            if (!mapa) return;

            const densidad = Math.min(window.devicePixelRatio || 1, texturaAnillos ? 2 : 1.5);
            const anchoFisico = canvas.clientWidth * densidad;
            const diametro = ajustes.grande
                ? Math.min(832, Math.max(224, Math.ceil(anchoFisico / 32) * 32))
                : texturaAnillos
                    ? Math.min(224, Math.max(176, Math.ceil(anchoFisico / 2.5 / 16) * 16))
                    : 112;
            if (diametro === resolucion) return;

            dibujar = prepararPlaneta(canvas, mapa, ajustes, mapaAnillos, diametro);
            resolucion = diametro;
            dibujar(giro);
        }

        async function cargar() {
            if (cargando) return;
            cargando = true;

            try {
                const [imagen, anillos] = await Promise.all([
                    cargarTextura(textura),
                    texturaAnillos ? cargarTextura(texturaAnillos) : null,
                ]);
                if (!vigente) return;

                mapa = imagen;
                mapaAnillos = anillos;
                ajustarResolucion();
                canvas.dataset.listo = '';
                sincronizar();
            } catch {
                cargando = false;
            }
        }

        const observador = new IntersectionObserver(([entrada]) => {
            enPantalla = entrada.isIntersecting;
            if (enPantalla && !dibujar) cargar();
            sincronizar();
        });
        const observadorTamano = ajustes.grande || texturaAnillos ? new ResizeObserver(ajustarResolucion) : null;

        observador.observe(canvas);
        observadorTamano?.observe(canvas);
        preferencias.addEventListener('change', sincronizar);
        document.addEventListener('visibilitychange', sincronizar);
        return () => {
            vigente = false;
            if (fotograma !== null) window.cancelAnimationFrame(fotograma);
            observador.disconnect();
            observadorTamano?.disconnect();
            preferencias.removeEventListener('change', sincronizar);
            document.removeEventListener('visibilitychange', sincronizar);
        };
    }, [textura, ajustes, texturaAnillos]);

    return <canvas ref={lienzo} className="globo-rotacion" aria-hidden="true" />;
}
