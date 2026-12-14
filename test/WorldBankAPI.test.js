import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Indicador } from '../src/lib/Indicador.js';
import { WorldBankAPI } from '../src/lib/WorldBankAPI.js';

const fetchOriginal = globalThis.fetch;
afterEach(() => { globalThis.fetch = fetchOriginal; });
const respuesta = datos => ({ ok: true, json: async () => datos });
const poblacion = new Indicador('SP.POP.TOTL');

test('carga todas las páginas y presenta los países en español', async () => {
    const llamadas = [];
    globalThis.fetch = async url => {
        llamadas.push(url);
        const segunda = url.includes('&page=2');
        return respuesta([{ page: segunda ? '2' : 1, pages: 2 }, segunda
            ? [{ id: 'FRA', iso2Code: 'FR', name: 'France', region: { id: 'ECS', value: 'Europe' } }]
            : [{ id: 'ESP', iso2Code: 'ES', name: 'Spain', region: { id: 'ECS', value: 'Europe' } },
                { id: 'WLD', region: { id: 'NA' } }]]);
    };
    const paises = await new WorldBankAPI().obtenerPaises();
    assert.deepEqual(paises.map(pais => pais.name), ['España', 'Francia']);
    assert.equal(paises[0].region.value, 'Europa y Asia central');
    assert.equal(llamadas.length, 2);
    assert.ok(llamadas.every(url => url.startsWith('/api/worldbank/v2/country')));
});

test('permite reintentar tras un fallo de red', async () => {
    let intentos = 0;
    globalThis.fetch = async () => {
        if (++intentos === 1) throw new Error('red');
        return respuesta([{ page: 1, pages: 1 }, [{ id: 'ESP', iso2Code: 'ES', name: 'Spain', region: { id: 'ECS' } }]]);
    };
    const api = new WorldBankAPI();
    await assert.rejects(api.obtenerPaises());
    assert.equal((await api.obtenerPaises())[0].name, 'España');
});

test('rechaza respuestas de error de la API', async () => {
    globalThis.fetch = async () => respuesta([{ message: [{ id: '120', value: 'error' }] }]);
    await assert.rejects(new WorldBankAPI().obtenerPaises(), /Respuesta inesperada/);
});

test('interpreta los últimos valores de una respuesta agrupada', async () => {
    globalThis.fetch = async url => {
        assert.match(url, /country\/ESP\/indicator\/SP\.POP\.TOTL;NY\.GDP\.MKTP\.CD\?source=2/);
        return respuesta([{ page: 1, pages: 1 }, [
            { indicator: { id: 'SP.POP.TOTL' }, value: 49000000, date: '2024' },
            { indicator: { id: 'NY.GDP.MKTP.CD' }, value: null, date: '2024' },
        ]]);
    };
    assert.deepEqual(await new WorldBankAPI().obtenerUltimosIndicadores('ESP', ['SP.POP.TOTL', 'NY.GDP.MKTP.CD']), {
        'SP.POP.TOTL': { valor: 49000000, anio: '2024' },
    });
});

test('recupera un indicador individual tras un fallo de la consulta agrupada', async () => {
    globalThis.fetch = async url => {
        if (url.includes(';')) throw new TypeError('Error de red');
        return respuesta([{ page: 1, pages: 1 }, [{ value: 49000000, date: '2024' }]]);
    };
    const api = new WorldBankAPI();
    await assert.rejects(api.obtenerUltimosIndicadores('ESP', ['SP.POP.TOTL', 'NY.GDP.MKTP.CD']));
    assert.deepEqual(await poblacion.obtenerUltimoDato(api, 'ESP'), { valor: 49000000, anio: 2024 });
});

test('reintenta automáticamente respuestas temporales del servidor', async () => {
    let intentos = 0;
    globalThis.fetch = async () => ++intentos === 1
        ? { ok: false, status: 503 }
        : respuesta([{ page: 1, pages: 1 }, [{ value: 100, date: '2024' }]]);
    assert.deepEqual(await poblacion.obtenerUltimoDato(new WorldBankAPI(), 'DEU'), { valor: 100, anio: 2024 });
    assert.equal(intentos, 2);
});

test('carga todas las páginas del histórico', async () => {
    globalThis.fetch = async url => respuesta(url.includes('&page=2')
        ? [{ page: 2, pages: 2 }, [{ date: '2022', value: 8 }]]
        : [{ page: 1, pages: 2 }, [{ date: '2023', value: 9 }]]);
    const datos = await new WorldBankAPI().obtenerIndicador('DEU', 'SP.DYN.CBRT.IN');
    assert.deepEqual(datos.map(dato => dato.date), ['2023', '2022']);
});

test('calcula nacimientos y defunciones con el último año común disponible', async () => {
    const { catalogo } = await import('../src/lib/catalogo.js');
    const api = new WorldBankAPI();
    globalThis.fetch = async url => respuesta([{ page: 1, pages: 1 }, url.includes('SP.POP.TOTL')
        ? [{ date: '2024', value: 100000 }, { date: '2023', value: 90000 }]
        : [{ date: '2024', value: null }, { date: '2023', value: 10 }]]);
    for (const codigo of ['NACIMIENTOS', 'DEFUNCIONES']) {
        const indicador = catalogo.find(actual => actual.codigo === codigo);
        assert.deepEqual(await indicador.obtenerUltimoDato(api, 'DEU'), { valor: 900, anio: 2023 });
    }
});

test('consulta todos los indicadores directos definidos en el catálogo', async () => {
    const { catalogo } = await import('../src/lib/catalogo.js');
    const { IndicadorDerivado } = await import('../src/lib/IndicadorDerivado.js');
    const codigos = catalogo.filter(indicador => !(indicador instanceof IndicadorDerivado)).map(indicador => indicador.codigo);
    globalThis.fetch = async () => respuesta([{ page: 1, pages: 1 }, codigos.map((codigo, indice) => ({
        indicator: { id: codigo }, value: indice, date: '2024',
    }))]);
    const datos = await new WorldBankAPI().obtenerUltimosIndicadores('DEU', codigos);
    assert.equal(Object.keys(datos).length, 13);
    for (const [indice, codigo] of codigos.entries()) assert.deepEqual(datos[codigo], { valor: indice, anio: '2024' });
});

test('reutiliza los indicadores guardados al crear una nueva instancia', async () => {
    const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const almacen = new Map();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: clave => almacen.get(clave) ?? null,
        setItem: (clave, valor) => almacen.set(clave, valor),
    } });
    try {
        let peticiones = 0;
        globalThis.fetch = async () => {
            peticiones++;
            return respuesta([{ page: 1, pages: 1 }, [{ value: 49000000, date: '2024' }]]);
        };
        const primero = await poblacion.obtenerUltimoDato(new WorldBankAPI(), 'ESP');
        const segundo = await poblacion.obtenerUltimoDato(new WorldBankAPI(), 'ESP');
        assert.deepEqual(segundo, primero);
        assert.equal(peticiones, 1);
        const guardados = JSON.parse(almacen.get('worldscope-indicadores-v1'));
        for (const entrada of Object.values(guardados)) entrada.fecha = Date.now() - 25 * 60 * 60 * 1000;
        almacen.set('worldscope-indicadores-v1', JSON.stringify(guardados));
        await poblacion.obtenerUltimoDato(new WorldBankAPI(), 'ESP');
        assert.equal(peticiones, 2);
    } finally {
        if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior);
        else delete globalThis.localStorage;
    }
});

test('la aplicación carga indicadores aunque no se pueda guardar la caché', async () => {
    const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: () => { throw new Error('almacenamiento desactivado'); },
        setItem: () => { throw new Error('almacenamiento desactivado'); },
    } });
    try {
        globalThis.fetch = async () => respuesta([{ page: 1, pages: 1 }, [{ value: 42, date: '2024' }]]);
        assert.deepEqual(await poblacion.obtenerUltimoDato(new WorldBankAPI(), 'ESP'), { valor: 42, anio: 2024 });
    } finally {
        if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior);
        else delete globalThis.localStorage;
    }
});

test('la tarjeta y el gráfico comparten la consulta del histórico tras fallar el resumen', async () => {
    const llamadas = [];
    globalThis.fetch = async url => {
        llamadas.push(url);
        if (url.includes('mrnev=1')) return { ok: false, status: 503 };
        return respuesta([{ page: 1, pages: 1 }, [
            { date: '2023', value: 10 },
            { date: '2025', value: null },
            { date: '2024', value: 12 },
        ]]);
    };

    const api = new WorldBankAPI();
    await assert.rejects(api.obtenerUltimosIndicadores('FRA', [poblacion.codigo, 'NY.GDP.MKTP.CD']), /503/);
    const [dato, serie] = await Promise.all([
        poblacion.obtenerUltimoDato(api, 'FRA'),
        poblacion.obtenerSerie(api, 'FRA'),
    ]);
    assert.deepEqual(dato, { valor: 12, anio: 2024 });
    assert.equal(dato.valor, serie.ultimoValor());
    assert.equal(llamadas.length, 2);
});
