import { Serie } from './Serie.js';

export class Indicador {
    constructor(codigo, nombre, categoria, unidad) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.categoria = categoria;
        this.unidad = unidad;
    }

    async obtenerUltimoDato(api, codigoPais) {
        const serie = await this.obtenerSerie(api, codigoPais);
        return { valor: serie.ultimoValor(), anio: serie.ultimoAnio() };
    }

    async obtenerSerie(api, codigoPais) {
        const datos = await api.obtenerIndicador(codigoPais, this.codigo);
        const puntos = datos
            .map(d => ({ anio: Number(d?.date), valor: d?.value }))
            .filter(({ anio, valor }) => Number.isInteger(anio) && Number.isFinite(valor))
            .sort((a, b) => a.anio - b.anio);
        return new Serie(puntos);
    }
}
