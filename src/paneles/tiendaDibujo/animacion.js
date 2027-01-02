// Animaciones de la tienda (#1326): barrido de luz sobre cabeceras y ficha de objeto. Reutiliza el motor GIF de
// /perfil, no repite trabajos iguales en curso, limita cuántas se dibujan a la vez y descarta las que se pasan de
// tiempo o de peso para que salga la imagen fija sin bloquear la respuesta (#881).
const gif = require("../perfilDibujo/gif");
const { LIMITE_ANIMACION_MS, nombreDeImagen } = require("../perfil/imagenBase");
const { BARRIDO_MS } = require("./barrido");
const { dibujarCabecera, ALTO: ALTO_CABECERA } = require("./cabecera");
const { dibujarObjeto, ALTO: ALTO_OBJETO, ALTO_LOTE } = require("./objeto");

const MAX_PESO_BYTES = 1024 * 1024;
const MAX_PARALELAS = 2;
const MAX_COLA = 16;
const PALETA = {
    coloresFondo: 64,
    coloresResto: 58,
    pasoResto: 4,
    coloresFijos: [
        [255, 255, 255],
        [227, 189, 104],
    ],
};

const ANIM_CABECERA = {
    dibujar: (datos, opciones) => dibujarCabecera(datos, opciones),
    alto: ALTO_CABECERA,
    finMs: BARRIDO_MS,
    duracionMs: 2800,
    pasoMs: 60,
    paleta: PALETA,
};
const ANIM_OBJETO = {
    dibujar: (datos, opciones) => dibujarObjeto(datos, undefined, undefined, opciones),
    alto: (datos) => (datos?.lote ? ALTO_LOTE : ALTO_OBJETO),
    finMs: BARRIDO_MS,
    duracionMs: 2800,
    pasoMs: 60,
    paleta: PALETA,
};

let activas = 0;
const cola = [];
const enCurso = new Map();

function bombear() {
    while (activas < MAX_PARALELAS && cola.length) {
        const tarea = cola.shift();
        if (Date.now() >= tarea.deadline) {
            tarea.rechazar(new Error("La animación ha tardado demasiado"));
            continue;
        }
        activas++;
        Promise.resolve()
            .then(tarea.ejecutar)
            .then(tarea.resolver, tarea.rechazar)
            .finally(() => {
                activas--;
                bombear();
            });
    }
}

function encolar(ejecutar, deadline) {
    return new Promise((resolver, rechazar) => {
        if (Date.now() >= deadline) return rechazar(new Error("La animación ha tardado demasiado"));
        if (cola.length >= MAX_COLA) return rechazar(new Error("Hay demasiadas animaciones en cola"));
        cola.push({ ejecutar, deadline, resolver, rechazar });
        bombear();
    });
}

function animar(tipo, def, datos = {}) {
    const clave = nombreDeImagen(`tienda-${tipo}-animada`, datos, "gif");
    const ya = enCurso.get(clave);
    if (ya) return ya;
    const deadline = Date.now() + LIMITE_ANIMACION_MS;
    const promesa = encolar(() => gif.generarGifCon(def, datos, { bucle: false, ancho: 700 }), deadline)
        .then((buffer) => {
            if (buffer.length > MAX_PESO_BYTES) {
                throw new Error(`La animación pesa demasiado (${Math.round(buffer.length / 1024)} KB)`);
            }
            return buffer;
        })
        .finally(() => {
            if (enCurso.get(clave) === promesa) enCurso.delete(clave);
        });
    enCurso.set(clave, promesa);
    return promesa;
}

/** GIF del barrido de una cabecera de la tienda. */
const generarGifCabecera = (datos) => animar("cabecera", ANIM_CABECERA, datos);

/** GIF del barrido de una ficha de objeto (o de su lote). */
const generarGifObjeto = (datos) => animar("objeto", ANIM_OBJETO, datos);

module.exports = {
    MAX_PESO_BYTES,
    LIMITE_ANIMACION_MS,
    MAX_PARALELAS,
    generarGifCabecera,
    generarGifObjeto,
};
