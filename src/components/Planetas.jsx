import mercurio from '../../assets/img/mercurio.jpg';
import venus from '../../assets/img/venus.jpg';
import marte from '../../assets/img/marte.jpg';
import jupiter from '../../assets/img/jupiter.jpg';
import saturno from '../../assets/img/saturno-cassini.jpg';
import urano from '../../assets/img/urano.jpg';
import neptuno from '../../assets/img/neptuno.jpg';
import texturaTierra from '../../assets/img/earth-blue-marble.jpg';
import texturaMercurio from '../../assets/img/texturas/mercurio.jpg';
import texturaVenus from '../../assets/img/texturas/venus.jpg';
import texturaMarte from '../../assets/img/texturas/marte.jpg';
import texturaJupiter from '../../assets/img/texturas/jupiter.jpg';
import texturaSaturno from '../../assets/img/texturas/saturno.jpg';
import texturaAnillos from '../../assets/img/texturas/anillos-saturno.png';
import texturaUrano from '../../assets/img/texturas/urano.jpg';
import texturaNeptuno from '../../assets/img/texturas/neptuno.jpg';
import { GloboEnRotacion } from './GloboEnRotacion.jsx';

const rotacionTierra = { periodo: 40_000, sentido: 1, inclinacion: 23, vista: 9, inicio: 0.1, grande: true };

const planetas = [
    {
        id: 'mercurio', nombre: 'Mercurio', imagen: mercurio,
        textura: texturaMercurio, rotacion: { periodo: 95_000, sentido: 1, inclinacion: 0, vista: 8, inicio: 0.1 },
        fuente: 'https://science.nasa.gov/photojournal/mercury-globe-0n-180e/',
        credito: 'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington',
    },
    {
        id: 'venus', nombre: 'Venus', imagen: venus,
        textura: texturaVenus, rotacion: { periodo: 125_000, sentido: -1, inclinacion: -3, vista: 5, inicio: 0.2 },
        fuente: 'https://science.nasa.gov/image-detail/venus-mariner-10-pia23791-fig2-2/',
        credito: 'NASA/JPL-Caltech',
    },
    {
        id: 'marte', nombre: 'Marte', imagen: marte,
        textura: texturaMarte, rotacion: { periodo: 42_000, sentido: 1, inclinacion: 25, vista: 8, inicio: 0.55 },
        fuente: 'https://science.nasa.gov/resource/mars-planet-globe/',
        credito: 'NASA/JPL-Caltech',
    },
    {
        id: 'jupiter', nombre: 'Júpiter', imagen: jupiter,
        textura: texturaJupiter, rotacion: { periodo: 24_000, sentido: 1, inclinacion: 3, vista: 5, inicio: 0.2 },
        fuente: 'https://science.nasa.gov/photojournal/jupiter-marble/',
        credito: 'Kevin M. Gill (CC BY), NASA/JPL-Caltech/SwRI/MSSS',
    },
    {
        id: 'saturno', nombre: 'Saturno', imagen: saturno,
        textura: texturaSaturno, anillos: texturaAnillos,
        rotacion: { periodo: 18_000, sentido: 1, inclinacion: 13, vista: 22, inicio: 0.17 },
        fuente: 'https://science.nasa.gov/photojournal/ringworld-waiting/',
        credito: 'NASA/JPL/Space Science Institute',
    },
    {
        id: 'urano', nombre: 'Urano', imagen: urano,
        textura: texturaUrano, rotacion: { periodo: 34_000, sentido: -1, inclinacion: 82, vista: 15, inicio: 0.15 },
        fuente: 'https://www.jpl.nasa.gov/images/pia18182-uranus-as-seen-by-nasas-voyager-2/',
        credito: 'NASA/JPL-Caltech',
    },
    {
        id: 'neptuno', nombre: 'Neptuno', imagen: neptuno,
        textura: texturaNeptuno, rotacion: { periodo: 33_000, sentido: 1, inclinacion: 28, vista: 8, inicio: 0.3 },
        fuente: 'https://science.nasa.gov/resource/neptune-full-disk-view/',
        credito: 'NASA/JPL',
    },
];

export function Tierra() {
    return (
        <div className="globo" aria-hidden="true">
            <GloboEnRotacion textura={texturaTierra} ajustes={rotacionTierra} />
        </div>
    );
}

export function Planeta({ id }) {
    const planeta = planetas.find(actual => actual.id === id);
    if (!planeta) return null;

    return (
        <span className={`cielo-planeta cielo-planeta-${id}`} aria-hidden="true">
            <img src={planeta.imagen} alt="" decoding="async" />
            <GloboEnRotacion textura={planeta.textura} ajustes={planeta.rotacion} texturaAnillos={planeta.anillos} />
        </span>
    );
}

export function CreditosPlanetas() {
    return (
        <details className="pie-planetas">
            <summary>Imágenes de los planetas</summary>
            <ul>
                <li>Tierra · NASA Blue Marble</li>
                {planetas.map(({ id, nombre, fuente, credito }) => (
                    <li key={id}><a href={fuente}>{nombre}</a> · {credito}</li>
                ))}
                <li>
                    <a href="https://doi.org/10.17189/rkkb-6y30">Nubes de Saturno</a>
                    {' · '}Mapas de Cassini ISS de Li, West, Jiang y Knowles (2023), con contraste realzado
                </li>
                <li>
                    Mapas adaptados al visor · <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>
                    {' · '}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
                </li>
            </ul>
        </details>
    );
}
