export class WorldBankAPI {
    constructor() {
        this.urlBase = "https://api.worldbank.org/v2/es";
        this.cache = new Map();
    }
    async pedir(ruta, urlBase = this.urlBase) {
        const url = `${urlBase}${ruta}`;
        if (this.cache.has(url)) {
            return this.cache.get(url);
        }
        const peticion = fetch(url, { signal: AbortSignal.timeout(20_000) })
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
        const [, observaciones] = await this.pedir(ruta, "https://api.worldbank.org/v2");
        const dato = observaciones?.[0];
        if (dato?.value == null) {
            return { valor: null };
        }
        return { valor: dato.value, anio: dato.date };
    }
}
