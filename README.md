# WorldScope

Explora países con datos del Banco Mundial. Cada ficha reúne 15 indicadores de demografía, economía, salud y sociedad, con el último valor disponible y su año. Abre una tarjeta y pasa el ratón por el gráfico histórico para consultar el valor de cada año.

- [Memoria técnica](docs/memoria-tecnica.md)

## Arranque local

Requiere Node.js 20.19+ dentro de la rama 20, o Node.js 22.12 o posterior.

```bash
npm ci
npm run dev
```

Abre la URL que imprime Vite, normalmente `http://localhost:5173`. El catálogo y los valores de la copia local se muestran sin esperar a la red. Con conexión, la aplicación consulta al Banco Mundial en segundo plano y obtiene las series históricas cuando se necesitan. Las respuestas de indicadores pueden reutilizarse durante 24 horas entre recargas si el almacenamiento del navegador está disponible.

Vite reenvía las peticiones `/api/worldbank` al Banco Mundial desde el servidor local para evitar bloqueos CORS. Si cambias `vite.config.js`, detén y reinicia `npm run dev`.

La copia local procede de [World Development Indicators del Banco Mundial](https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0037712/world-development-indicators) (CC BY 4.0). La app indica la fecha de la copia cuando muestra valores de ella. Para renovarla, descarga el ZIP de WDI en CSV y el [catálogo de países en JSON](https://api.worldbank.org/v2/country?format=json&per_page=300). Con Python 3 y Node.js instalados, ejecuta desde la raíz del proyecto:

```bash
python3 scripts/actualizar-datos.py WDI_CSV.zip paises.json
```

Para compilar y servir la versión de producción en local:

```bash
npm run build
npm run preview
```

El servidor de `preview` también incluye el proxy. Si publicas `dist` en otro servidor, configura allí un proxy inverso que reenvíe `/api/worldbank/v2/…` a `https://api.worldbank.org/v2/…`. Los archivos estáticos no incluyen ese proxy.

## Pruebas

```bash
node test/WorldBankAPI.test.js
```

La suite usa respuestas simuladas para comprobar el catálogo, los indicadores, los históricos, los reintentos y la caché sin depender de la red.

## Requisitos de la entrega

| Requisito | Dónde se cumple |
| --- | --- |
| React, Vite y JavaScript | `vite.config.js`, `index.html` y `src/main.jsx` configuran la entrada y montan React. |
| `useState` | `App` mantiene la ruta, el catálogo y los favoritos. `BuscadorPaises` mantiene el texto de búsqueda y `FichaPais` los resultados de los indicadores. |
| `useEffect` | `App` consulta el catálogo, escucha la navegación por hash y guarda los favoritos. `FichaPais` consulta los indicadores al abrir un país. |
| `localStorage` | `App` lee los códigos de país al arrancar y los guarda cuando cambian, con la clave `worldscope-favoritos`. |
| Cinco componentes además de `App` | `Cabecera` muestra la navegación y el contador. `BuscadorPaises` filtra sin distinguir tildes, muestra las banderas y anima el texto del campo cuando está vacío y sin foco. `FichaPais` carga los 15 indicadores y permite marcar el país. `TarjetaIndicador` presenta el valor, la unidad y el año. `VistaFavoritos` lista los países guardados y permite abrirlos o quitarlos. |
| API del Banco Mundial | `src/lib/WorldBankAPI.js` realiza las consultas y mantiene una caché en memoria. `src/lib/catalogo.js` aporta los códigos, nombres y unidades. El parámetro `mrnev=1` pide el último dato con valor de los indicadores directos. Para estimar nacimientos y defunciones, `src/lib/IndicadorDerivado.js` combina la población con la tasa del último año que comparten. |

Para probar el flujo, escribe `espana` en el buscador y abre **España**. Recorre los cuatro grupos de indicadores, pulsa **Favorito**, abre la sección **Favoritos** y recarga. Abre de nuevo la ficha desde la lista o pulsa **Quitar** para comprobar que se actualiza al instante.

Con el teclado, usa **Tab** para llegar al buscador, **↑/↓** para recorrer las sugerencias y **Enter** para abrir la seleccionada. **Esc** borra la búsqueda.
