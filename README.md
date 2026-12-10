# WorldScope

Explora países con datos del Banco Mundial. Cada ficha reúne 15 indicadores de demografía, economía, salud y sociedad, con el último valor disponible y su año. Abre una tarjeta y pasa el ratón por el gráfico histórico para consultar el valor de cada año.

## Arranque local

Requiere Node.js 20.19+ dentro de la rama 20, o Node.js 22.12 o posterior.

```bash
npm ci
npm run dev
```

Abre la URL que imprime Vite, normalmente `http://localhost:5173`. La app necesita acceso a Internet para consultar el Banco Mundial.

Para compilar y servir la versión de producción en local:

```bash
npm run build
npm run preview
```

## Requisitos de la entrega

| Requisito | Dónde se cumple |
| --- | --- |
| React, Vite y JavaScript | `vite.config.js`, `index.html` y `src/main.jsx` configuran la entrada y montan React. |
| `useState` | `App` mantiene la ruta, el catálogo y los favoritos. `BuscadorPaises` mantiene el texto de búsqueda y `FichaPais` los resultados de los indicadores. |
| `useEffect` | `App` consulta el catálogo, escucha la navegación por hash y guarda los favoritos. `FichaPais` consulta los indicadores al abrir un país. |
| `localStorage` | `App` lee los códigos de país al arrancar y los guarda cuando cambian, con la clave `worldscope-favoritos`. |
| Cinco componentes además de `App` | `Cabecera` muestra la navegación y el contador. `BuscadorPaises` filtra sin distinguir tildes, muestra las banderas y anima el texto del campo cuando está vacío y sin foco. `FichaPais` carga los 15 indicadores y permite marcar el país. `TarjetaIndicador` presenta el valor, la unidad y el año. `VistaFavoritos` lista los países guardados y permite abrirlos o quitarlos. |
| API del Banco Mundial | `js/WorldBankAPI.js` realiza las consultas y mantiene una caché en memoria. `js/catalogo.js` aporta los códigos, nombres y unidades. El parámetro `mrnev=1` pide el último dato con valor de los indicadores directos. Para estimar nacimientos y defunciones, `js/IndicadorDerivado.js` combina la población con la tasa del último año que comparten. |

Para probar el flujo, escribe `espana` en el buscador y abre **España**. Recorre los cuatro grupos de indicadores, pulsa **Favorito**, abre la sección **Favoritos** y recarga. Abre de nuevo la ficha desde la lista o pulsa **Quitar** para comprobar que se actualiza al instante.

Con el teclado, usa **Tab** para llegar al buscador, **↑/↓** para recorrer las sugerencias y **Enter** para abrir la seleccionada. **Esc** borra la búsqueda.
