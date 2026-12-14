function crearLienzo(ancho, alto) {
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    return lienzo;
}

function leerTextura(imagen) {
    const { naturalWidth: ancho, naturalHeight: alto } = imagen;
    const contexto = crearLienzo(ancho, alto).getContext('2d');
    contexto.drawImage(imagen, 0, 0);
    return contexto.getImageData(0, 0, ancho, alto);
}

function prepararAnillos(textura, ancho, alto, radio, eje, latitud) {
    const posterior = crearLienzo(ancho, alto);
    const frontal = crearLienzo(ancho, alto);
    const contextoPosterior = posterior.getContext('2d');
    const contextoFrontal = frontal.getContext('2d');
    const pixelesPosteriores = contextoPosterior.createImageData(ancho, alto);
    const pixelesFrontales = contextoFrontal.createImageData(ancho, alto);
    const coseno = Math.cos(eje);
    const seno = Math.sin(eje);
    const inclinacion = Math.sin(latitud);
    const filaTextura = Math.floor(textura.height / 2) * textura.width;

    for (let fila = 0; fila < alto; fila++) {
        const y = (fila + 0.5 - alto / 2) / radio;
        for (let columna = 0; columna < ancho; columna++) {
            const x = (columna + 0.5 - ancho / 2) / radio;
            const horizontal = x * coseno + y * seno;
            const vertical = -x * seno + y * coseno;
            const distancia = Math.hypot(horizontal, vertical / inclinacion);
            if (distancia < 1.18 || distancia >= 2.45) continue;

            const muestra = Math.floor((distancia - 1.18) / (2.45 - 1.18) * textura.width);
            const origen = (filaTextura + muestra) * 4;
            const destino = (fila * ancho + columna) * 4;
            const pixeles = vertical >= 0 ? pixelesFrontales.data : pixelesPosteriores.data;
            const sombra = vertical < 0 && horizontal > 0 && horizontal < 0.9 ? 0.65 : 1;
            pixeles[destino] = Math.min(255, textura.data[origen] * 1.5 * sombra);
            pixeles[destino + 1] = Math.min(255, textura.data[origen + 1] * 1.5 * sombra);
            pixeles[destino + 2] = Math.min(255, textura.data[origen + 2] * 1.5 * sombra);
            pixeles[destino + 3] = textura.data[origen + 3];
        }
    }

    contextoPosterior.putImageData(pixelesPosteriores, 0, 0);
    contextoFrontal.putImageData(pixelesFrontales, 0, 0);
    return { posterior, frontal };
}

export async function cargarTextura(url) {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    return leerTextura(imagen);
}

export function prepararPlaneta(lienzo, textura, { inclinacion, vista }, texturaAnillos, diametro) {
    const radio = diametro / 2 - 1;
    const eje = inclinacion * Math.PI / 180;
    const latitud = vista * Math.PI / 180;
    const coseno = Math.cos(eje);
    const seno = Math.sin(eje);
    const cosenoLatitud = Math.cos(latitud);
    const senoLatitud = Math.sin(latitud);
    const tieneAnillos = Boolean(texturaAnillos);
    lienzo.width = tieneAnillos ? Math.round(diametro * 280 / 112) : diametro;
    lienzo.height = tieneAnillos ? Math.round(diametro * 208 / 112) : diametro;
    const contexto = lienzo.getContext('2d');
    const esfera = tieneAnillos ? crearLienzo(diametro, diametro) : lienzo;
    const contextoEsfera = esfera.getContext('2d');
    const cuadro = contextoEsfera.createImageData(diametro, diametro);
    const pixeles = cuadro.data;
    const anillos = tieneAnillos
        ? prepararAnillos(texturaAnillos, lienzo.width, lienzo.height, radio, eje, latitud)
        : null;
    const maximoPixeles = diametro * diametro;
    const destinos = new Uint32Array(maximoPixeles);
    const filasTextura = new Uint32Array(maximoPixeles);
    const longitudes = new Float32Array(maximoPixeles);
    const luces = new Float32Array(maximoPixeles);
    const colores = textura.data;
    let cantidad = 0;

    for (let fila = 0; fila < diametro; fila++) {
        const y = (diametro / 2 - fila - 0.5) / radio;
        for (let columna = 0; columna < diametro; columna++) {
            const x = (columna + 0.5 - diametro / 2) / radio;
            const horizontal = x * coseno - y * seno;
            const vertical = (x * seno + y * coseno) / (tieneAnillos ? 0.91 : 1);
            const distancia = horizontal ** 2 + vertical ** 2;
            if (distancia >= 1) continue;

            const frente = Math.sqrt(1 - distancia);
            const paralelo = Math.asin(Math.max(-1, Math.min(1, vertical * cosenoLatitud + frente * senoLatitud)));
            const meridiano = Math.atan2(horizontal, frente * cosenoLatitud - vertical * senoLatitud);
            const filaTextura = Math.floor(textura.height * (0.5 - paralelo / Math.PI));
            const luz = 0.23 + 0.77 * Math.max(0, -0.57 * x + 0.42 * y + 0.7 * frente);
            const destino = (fila * diametro + columna) * 4;
            pixeles[destino + 3] = Math.min(255, frente * 1200);
            destinos[cantidad] = destino;
            filasTextura[cantidad] = Math.min(textura.height - 1, filaTextura) * textura.width;
            longitudes[cantidad] = 0.5 + meridiano / (2 * Math.PI);
            luces[cantidad] = luz;
            cantidad++;
        }
    }

    return function dibujar(giro) {
        for (let i = 0; i < cantidad; i++) {
            const fase = longitudes[i] + giro;
            const origen = 4 * (filasTextura[i] + Math.floor((fase - Math.floor(fase)) * textura.width));
            const destino = destinos[i];
            const luz = luces[i];
            pixeles[destino] = colores[origen] * luz;
            pixeles[destino + 1] = colores[origen + 1] * luz;
            pixeles[destino + 2] = colores[origen + 2] * luz;
        }

        contextoEsfera.putImageData(cuadro, 0, 0);
        if (anillos) {
            contexto.clearRect(0, 0, lienzo.width, lienzo.height);
            contexto.drawImage(anillos.posterior, 0, 0);
            contexto.drawImage(esfera, (lienzo.width - diametro) / 2, (lienzo.height - diametro) / 2);
            contexto.drawImage(anillos.frontal, 0, 0);
        }
    };
}
