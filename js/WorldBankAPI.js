const urlIndicadores = "https://api.worldbank.org/v2";

export class WorldBankAPI {
    constructor() {
        this.urlBase = "https://api.worldbank.org/v2/es";
        this.cache = new Map();
    }
    async pedir(ruta, urlBase = this.urlBase, tiempoEspera = 20_000) {
        const url = `${urlBase}${ruta}`;
        if (this.cache.has(url)) {
            return this.cache.get(url);
        }
        const peticion = fetch(url, { signal: AbortSignal.timeout(tiempoEspera) })
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error(`Error ${respuesta.status} al pedir ${ruta}`);
                }
                return respuesta.json();
            })
            .then(datos => {
                if (!Array.isArray(datos) || typeof datos[0]?.page !== "number"
                    || (datos[1] !== null && !Array.isArray(datos[1]))) {
                    throw new Error(`Respuesta inesperada al pedir ${ruta}`);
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
        const datos = await this.pedir(`/country?format=json&per_page=300`);
        return (datos[1] ?? []).filter(pais => pais.region.id !== "NA");
    }

    async obtenerIndicador(codigoPais, codigoIndicador) {
        const datos = await this.pedir(`/country/${codigoPais}/indicator/${codigoIndicador}?format=json&per_page=300`);

        return datos[1] ?? [];
    }

    async obtenerUltimoIndicador(codigoPais, codigoIndicador) {
        const ruta = `/country/${codigoPais}/indicator/${codigoIndicador}?format=json&mrnev=1`;
        const [, observaciones] = await this.pedir(ruta, urlIndicadores);
        const dato = observaciones?.[0];
        if (dato?.value == null) {
            return { valor: null };
        }
        return { valor: dato.value, anio: dato.date };
    }

    async obtenerUltimosIndicadores(codigoPais, codigos) {
        const ruta = `/country/${codigoPais}/indicator/${codigos.join(";")}?source=2&format=json&mrnev=1`;
        const [, observaciones] = await this.pedir(ruta, urlIndicadores, 4_000);
        const porCodigo = new Map((observaciones ?? []).map(dato => [dato.indicator.id, dato]));

        return Object.fromEntries(codigos.map(codigo => {
            const dato = porCodigo.get(codigo);
            return [codigo, dato?.value == null ? { valor: null } : { valor: dato.value, anio: dato.date }];
        }));
    }
}
