# Memoria técnica de WorldScope

WorldScope es una aplicación web en React que permite explorar indicadores del Banco Mundial por país. El usuario busca un país, abre su ficha, consulta el año de cada dato y puede examinar la serie histórica o guardar el país en Favoritos. La copia local incluida, fechada el **16 de noviembre de 2026**, contiene un catálogo de **217 países y economías**. Cada ficha tiene **15 tarjetas**, distribuidas entre demografía, economía, salud y sociedad. La cobertura de cada indicador depende de la fuente.

Documentos relacionados  
[README y puesta en marcha](../README.md)

## Tecnologías y organización

El frontend usa **React 19**, JavaScript con módulos ES, JSX y CSS. **Vite** sirve el proyecto durante el desarrollo y genera los archivos de producción en `dist/`. [`main.jsx`](../src/main.jsx) monta la aplicación con `createRoot`.

| Ruta | Responsabilidad |
| --- | --- |
| [`src/App.jsx`](../src/App.jsx) | Estado compartido, navegación, catálogo y favoritos. |
| [`src/components/`](../src/components/) | Buscador, fichas, tarjetas, gráficos, favoritos y elementos visuales. |
| [`src/lib/`](../src/lib/) | Cliente del Banco Mundial, catálogo de indicadores, series y renderizado de planetas. |
| [`src/data/banco-mundial.json`](../src/data/banco-mundial.json) | Catálogo y últimos valores disponibles en la copia incluida. |
| [`css/styles.css`](../css/styles.css) | Diseño adaptable, estados visuales y animaciones CSS. |
| [`scripts/actualizar-datos.py`](../scripts/actualizar-datos.py) | Generación de la copia local a partir de WDI y los metadatos de países. |
| [`test/WorldBankAPI.test.js`](../test/WorldBankAPI.test.js) | Pruebas automatizadas de la capa de datos. |

## Arquitectura React

| Componente | Diseño y comportamiento |
| --- | --- |
| [`App`](../src/App.jsx) | Usa `useState` para la ruta, los países y los favoritos. Entrega los datos mediante *props* y pasa funciones para que los hijos comuniquen acciones. |
| [`BuscadorPaises`](../src/components/BuscadorPaises.jsx) | El campo es controlado. `value` lee la consulta del estado y `onChange` la actualiza. Las sugerencias se calculan a partir del catálogo recibido y de la consulta normalizada, sin distinguir tildes. |
| [`FichaPais`](../src/components/FichaPais.jsx) | Un `useEffect` actualiza los indicadores del país activo. La ficha agrupa las tarjetas por categoría y usa el mismo componente para todos los indicadores. |
| [`TarjetaIndicador`](../src/components/TarjetaIndicador.jsx) | Recibe el indicador y su resultado. El renderizado condicional muestra un valor con su unidad y año, «Sin datos», un estado de carga o un error. |
| [`DialogoHistorico`](../src/components/DialogoHistorico.jsx) | Usa `useRef` para abrir el elemento nativo `<dialog>` y `useEffect` para cargar la serie. El gráfico SVG permite inspeccionar puntos y ofrece una tabla con los datos por año. |
| [`VistaFavoritos`](../src/components/VistaFavoritos.jsx) | Recibe los códigos guardados y el catálogo, muestra la lista y llama a la función de App al quitar un país. |

Al seleccionar España, el buscador navega a `#/pais/ESP`. `App` escucha `hashchange`, actualiza la ruta y monta `FichaPais` con `key={pais.id}`. La clave hace que React inicialice de nuevo el estado de la ficha al cambiar de país. La limpieza del efecto invalida las respuestas pendientes de la vista anterior para evitar que actualicen una ficha cerrada.

Los favoritos usan estado compartido. El botón de la ficha llama a `onAlternarFavorito` y `App` actualiza la lista de códigos mediante una función que recibe el estado anterior. De esa lista se derivan el estado del botón, el contador de la cabecera y la vista de Favoritos. Un efecto guarda los códigos en `localStorage` bajo `worldscope-favoritos` y el inicializador de estado los recupera al arrancar. La navegación por fragmentos también admite enlaces directos y el historial del navegador.

En la interfaz visual, [`GloboEnRotacion`](../src/components/GloboEnRotacion.jsx) usa un canvas para los planetas. La animación se activa cuando el canvas está visible y respeta la preferencia de movimiento reducido. [`VolverArriba`](../src/components/VolverArriba.jsx) usa estado para mostrar el cohete y una referencia para gestionar el fotograma pendiente. Ambos limpian sus suscripciones al desmontarse.

## Flujo y consistencia de los datos

1. **Arranque.** React parte del catálogo de la copia local. En segundo plano, la API consulta los metadatos de países y combina su respuesta con el catálogo incluido.
2. **Búsqueda.** Escribir filtra la lista en memoria. Cada pulsación se resuelve en el navegador.
3. **Ficha.** Los valores locales aparecen mientras se consultan los datos en vivo. Los indicadores directos se agrupan en lotes pequeños y el resumen pide el último dato no vacío con `mrnev=1`. Si falta un resultado del lote, la ficha consulta su serie cuando necesita cubrirlo y carece de un valor local. Cuando la API falla, la ficha conserva los valores disponibles de la copia.
4. **Histórico.** Al abrir un gráfico, el diálogo obtiene la serie o reutiliza la respuesta ya descargada. El cliente recorre las páginas de la API si hay más de una. `Indicador` descarta valores inválidos y ordena los puntos por año. El diálogo comunica a la ficha el último valor de la serie cargada para mantener coherentes la tarjeta y el gráfico.

[El catálogo](../src/lib/catalogo.js) define los códigos, nombres, categorías y unidades. Trece indicadores se toman directamente de la fuente. Las tarjetas de nacimientos y defunciones son **estimaciones**. [`IndicadorDerivado`](../src/lib/IndicadorDerivado.js) calcula, para cada año común, `redondear(población × tasa / 1000)` y usa el año común más reciente en la ficha. Cada tarjeta indica el año del valor, que puede variar entre indicadores del mismo país.

[El cliente de la API](../src/lib/WorldBankAPI.js) comparte peticiones idénticas en curso, aplica un límite de espera y reintenta ciertos fallos transitorios. Conserva en memoria las respuestas correctas y puede reutilizar respuestas de indicadores durante 24 horas entre recargas mediante `localStorage`. Los favoritos y la caché son datos separados del navegador.

## Ejecución y despliegue

El [README](../README.md) contiene los comandos de instalación, desarrollo y compilación. Vite monta el proxy tanto con `npm run dev` como con `npm run preview`. El navegador pide `/api/worldbank/v2/…` a su mismo origen y el servidor reenvía la consulta a `https://api.worldbank.org/v2/…`. En otro alojamiento, el proxy inverso debe configurarse en el servidor que sirve la web.

La copia local contiene el catálogo y valores de resumen. Si el Banco Mundial no responde, pueden seguir mostrándose esos valores. Los históricos dependen de la API o de una respuesta guardada anteriormente. Actualizar el archivo local requiere ejecutar el [script de generación](../scripts/actualizar-datos.py) con los archivos fuente, siguiendo los pasos del README, y recompilar la aplicación.

## Verificación

La suite `node test/WorldBankAPI.test.js` usa respuestas simuladas para comprobar paginación, errores de red, reintentos, caché, estimaciones y reutilización del histórico. `npm run build` verifica que Vite puede generar la aplicación de producción.

Para comprobar el recorrido en el navegador:

1. Busca `espana` con el teclado y abre la ficha. Comprueba los grupos de indicadores y el año de cada valor disponible.
2. Abre el histórico de **Población total** y revisa el gráfico y la tabla por año.
3. Guarda España en Favoritos, abre la lista, recarga y comprueba que la entrada persiste. Desde ella puedes volver a la ficha o quitar el país.
4. Con los archivos de la app ya accesibles, bloquea las peticiones a `/api/worldbank/` y abre una ficha del catálogo local. Comprueba que sus valores de resumen siguen visibles y que se indica la fecha de la copia. Un histórico que aún no se haya descargado puede mostrar un error.

## Fuentes

- Datos y copia de respaldo. [World Development Indicators del Banco Mundial (CC BY 4.0)](https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0037712/world-development-indicators).
- Créditos de imágenes, texturas y mapas planetarios. [Componente de créditos](../src/components/Planetas.jsx).
