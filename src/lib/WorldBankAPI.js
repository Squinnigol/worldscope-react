const urlIndicadores = '/api/worldbank/v2';
const claveCache = 'worldscope-indicadores-v1';
const vigenciaCache = 24 * 60 * 60 * 1000;
const maximoEntradasCache = 100;
const nombresPaises = new Intl.DisplayNames(['es'], { type: 'region' });
const regiones = {
    EAS: 'Asia oriental y el Pacífico', ECS: 'Europa y Asia central',
    LCN: 'América Latina y el Caribe', MEA: 'Oriente Medio y Norte de África',
    NAC: 'América del Norte', SAS: 'Asia meridional', SSF: 'África subsahariana',
};

export function normalizarPaises(paises) {
    return paises.filter(pais => pais.region?.id && pais.region.id !== 'NA').map(pais => {
        const codigo = pais.iso2Code;
        const nombre = /^[A-Z]{2}$/.test(codigo) ? nombresPaises.of(codigo) : null;
        return {
            ...pais,
            name: nombre && nombre !== codigo ? nombre : pais.name,
            region: { ...pais.region, value: regiones[pais.region.id] ?? pais.region.value },
        };
    });
}

export class WorldBankAPI {
    constructor() {
        this.urlBase = urlIndicadores;
        this.cache = new Map();
        try {
            const guardados = JSON.parse(globalThis.localStorage?.getItem(claveCache) ?? '{}');
            this.cachePersistente = guardados && typeof guardados === 'object' && !Array.isArray(guardados)
                ? guardados : {};
        } catch {
            this.cachePersistente = {};
        }
    }
    async pedir(ruta, urlBase = this.urlBase, tiempoEspera = 10_000, reintentos = 1) {
        const url = `${urlBase}${ruta}`;
        if (this.cache.has(url)) {
            return this.cache.get(url);
        }
        const entrada = this.cachePersistente[url];
        if (ruta.includes('/indicator/') && entrada && Number.isFinite(entrada.fecha)
            && Date.now() >= entrada.fecha && Date.now() - entrada.fecha < vigenciaCache
            && Array.isArray(entrada.datos) && /^\d+$/.test(String(entrada.datos[0]?.page ?? ''))
            && (entrada.datos[1] === null || Array.isArray(entrada.datos[1]))) {
            return entrada.datos;
        }
        const consultar = async () => {
            for (let intento = 0; ; intento++) {
                try {
                    const respuesta = await fetch(url, { signal: AbortSignal.timeout(tiempoEspera) });
                    if ((respuesta.status === 429 || respuesta.status >= 500) && intento < reintentos) {
                        await new Promise(resolve => setTimeout(resolve, 300 * (intento + 1)));
                        continue;
                    }
                    return respuesta;
                } catch (error) {
                    if (intento >= reintentos || !(error instanceof TypeError || error.name === 'TimeoutError')) throw error;
                    await new Promise(resolve => setTimeout(resolve, 300 * (intento + 1)));
                }
            }
        };
        const peticion = consultar()
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error(`Error ${respuesta.status} al pedir ${ruta}`);
                }
                return respuesta.json();
            })
            .then(datos => {
                if (!Array.isArray(datos) || !/^\d+$/.test(String(datos[0]?.page ?? ''))
                    || (datos[1] !== null && !Array.isArray(datos[1]))) {
                    throw new Error(`Respuesta inesperada al pedir ${ruta}`);
                }
                if (ruta.includes('/indicator/')) {
                    this.cachePersistente[url] = { fecha: Date.now(), datos };
                    const entradas = Object.entries(this.cachePersistente)
                        .filter(([, entrada]) => Number.isFinite(entrada?.fecha) && Date.now() - entrada.fecha < vigenciaCache)
                        .sort((a, b) => b[1].fecha - a[1].fecha)
                        .slice(0, maximoEntradasCache);
                    this.cachePersistente = Object.fromEntries(entradas);
                    try {
                        globalThis.localStorage?.setItem(claveCache, JSON.stringify(this.cachePersistente));
                    } catch {
                        // El almacenamiento puede estar desactivado o lleno; la caché en memoria sigue funcionando.
                    }
                }
                return datos;
            })
            .catch(error => {
                this.cache.delete(url);
                throw error;
            });
        this.cache.set(url, peticion);
        return peticion;
    }
    async obtenerPaises() {
        const ruta = '/country?format=json&per_page=300';
        const [metadatos, primeraPagina] = await this.pedir(ruta);
        if (!primeraPagina?.length || !Number.isInteger(Number(metadatos.pages)) || Number(metadatos.pages) < 1) {
            throw new Error('El catálogo de países está vacío o incompleto');
        }
        const paginas = await Promise.all(Array.from(
            { length: Math.max(0, Number(metadatos.pages) - 1) },
            (_, indice) => this.pedir(`${ruta}&page=${indice + 2}`),
        ));
        return normalizarPaises([primeraPagina, ...paginas.map(datos => datos[1])].flatMap(paises => paises ?? []));
    }

    async obtenerIndicador(codigoPais, codigoIndicador) {
        const ruta = `/country/${codigoPais}/indicator/${codigoIndicador}?format=json&per_page=300`;
        const [metadatos, observaciones] = await this.pedir(ruta);
        const paginas = await Promise.all(Array.from(
            { length: Math.max(0, Number(metadatos.pages) - 1) },
            (_, indice) => this.pedir(`${ruta}&page=${indice + 2}`),
        ));
        return [observaciones, ...paginas.map(datos => datos[1])].flatMap(datos => datos ?? []);
    }

    async obtenerUltimosIndicadores(codigoPais, codigos) {
        const ruta = `/country/${codigoPais}/indicator/${codigos.join(";")}?source=2&format=json&mrnev=1&per_page=300`;
        const [, observaciones] = await this.pedir(ruta, this.urlBase, 3_000, 0);
        const resultados = new Map();
        const solicitados = new Set(codigos);
        for (const dato of observaciones ?? []) {
            const codigo = dato?.indicator?.id;
            if (!solicitados.has(codigo) || !Number.isFinite(dato.value) || !/^\d{4}$/.test(dato.date)) continue;
            if (!resultados.has(codigo) || Number(dato.date) > Number(resultados.get(codigo).anio)) {
                resultados.set(codigo, { valor: dato.value, anio: dato.date });
            }
        }
        return Object.fromEntries(resultados);
    }
}
