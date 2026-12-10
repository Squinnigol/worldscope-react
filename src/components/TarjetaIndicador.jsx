const formatoNumero = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const formatoGrande = new Intl.NumberFormat('es-ES', {
    notation: 'compact',
    compactDisplay: 'long',
    maximumFractionDigits: 2,
});

export function TarjetaIndicador({ indicador, dato, onAbrirHistorico }) {
    let texto = 'Cargando…';
    let detalle = indicador.unidad;

    if (dato?.error) {
        texto = 'Error al cargar';
    } else if (dato?.valor === null) {
        texto = 'Sin datos';
    } else if (dato) {
        const formato = Math.abs(dato.valor) >= 1_000_000 ? formatoGrande : formatoNumero;
        texto = formato.format(dato.valor);
        detalle = `${indicador.unidad} · ${dato.anio}`;
    }

    return (
        <article className={dato?.error ? 'tarjeta tarjeta-error' : 'tarjeta'}>
            <h5>{indicador.nombre}</h5>
            <p className="tarjeta-valor">{texto}</p>
            <p className="tarjeta-detalle">{detalle}</p>
            <button
                type="button"
                className="tarjeta-historico"
                aria-haspopup="dialog"
                aria-label={`Ver histórico de ${indicador.nombre}`}
                onClick={onAbrirHistorico}
            >
                Ver histórico <span aria-hidden="true">→</span>
            </button>
        </article>
    );
}
