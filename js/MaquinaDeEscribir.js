export class MaquinaDeEscribir {
    constructor(input, palabras) {
        this.input = input;
        this.palabras = palabras;
        this.textoOriginal = input.placeholder;
        this.temporizador = null;
        this.movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");

        this.alEnfocar = () => this.detener();
        this.alDesenfocar = () => this.iniciar();
        this.alCambiarPreferencia = () => {
            if (this.movimientoReducido.matches) this.detener();
            else this.iniciar();
        };

        this.input.addEventListener("focus", this.alEnfocar);
        this.input.addEventListener("blur", this.alDesenfocar);
        this.movimientoReducido.addEventListener("change", this.alCambiarPreferencia);
        this.iniciar();
    }

    destruir() {
        this.detener();
        this.input.removeEventListener("focus", this.alEnfocar);
        this.input.removeEventListener("blur", this.alDesenfocar);
        this.movimientoReducido.removeEventListener("change", this.alCambiarPreferencia);
    }

    elegirPalabra() {
        const indice = Math.floor(Math.random() * this.palabras.length);
        return this.palabras[indice];
    }

    iniciar() {
        if (this.movimientoReducido.matches || this.input.matches(":focus") || this.palabras.length === 0) {
            return;
        }
        clearTimeout(this.temporizador);
        this.palabra = this.elegirPalabra();
        this.letras = 0;
        this.borrando = false;
        this.paso();
    }

    detener() {
        clearTimeout(this.temporizador);
        this.input.placeholder = this.textoOriginal;
    }

    paso() {
        if (this.borrando) {
            this.letras--;
        } else {
            this.letras++;
        }
        this.input.placeholder = "Buscar: " + this.palabra.slice(0, this.letras);

        let espera = 100;
        if (!this.borrando && this.letras === this.palabra.length) {
            this.borrando = true;
            espera = 1500;
        } else if (this.borrando && this.letras === 0) {
            this.borrando = false;
            this.palabra = this.elegirPalabra();
            espera = 400;
        } else if (this.borrando) {
            espera = 50;
        }

        this.temporizador = setTimeout(() => this.paso(), espera);
    }
}
