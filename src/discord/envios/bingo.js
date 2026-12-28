// 🎱 El bingo en Discord (#528, dibujado en #1018): cantar las bolas (una cada 3 segundos, editando el mensaje de la
// sala) hasta la del bingo, que ya se decidió al empezar, y entonces pagar y anunciarlo. La escena pública (bolas y
// bote) se redibuja cada 5 bolas y al acabar; entre medias solo se edita el texto conservando el adjunto. El cron
// (cada minuto) empieza las salas que han agotado la espera (o las cancela si no hay gente) y termina directamente las
// que se quedaron a medias por un reinicio.
const bingo = require("../../systems/bingo");
const { mensajeSala, vistaSala } = require("../../paneles/bingo");
const bingoDibujo = require("../../paneles/bingoDibujo");
const { fmtNumero } = require("../../core/formato");
const { createLogger } = require("../../core/logger");
const { editarConEscena, editarSoloTexto } = require("./salasComun");

const log = createLogger("Bingo");
const PAUSA_MS = 3000;
const CADA_BOLAS = 5;
const NOMBRE_IMAGEN = "bingo.png";
/** Las partidas que se están cantando ahora en este proceso (para no confundirlas con huérfanas). */
const enJuego = new Set();

const esperar = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

const crearPayload = (p, cantadas, ganadores) => () => mensajeSala(p, cantadas, ganadores);

async function editar(client, p, cantadas = 0, ganadores = null) {
    return editarConEscena(client, p, {
        crearPayload: crearPayload(p, cantadas, ganadores),
        dibujar: () => bingoDibujo.renderizarSala(vistaSala(p, cantadas)),
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `el bingo ${p.id}`,
    });
}

async function editarTexto(client, p, cantadas, adjunto = null) {
    return editarSoloTexto(client, p, {
        crearPayload: crearPayload(p, cantadas),
        adjunto,
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `el bingo ${p.id}`,
    });
}

async function anunciar(client, p, r) {
    try {
        const canal = await client.channels.fetch(p.channelId);
        const texto = r.ganadores.map((g) => `<@${g.userId}> **${fmtNumero(g.premio)}** 🪙`).join(" · ");
        await canal.send({ content: `🎉 **¡Bingo!** en la sala #${p.id}: ${texto || "nadie"}.`, allowedMentions: { parse: [] } });
    } catch (e) {
        log.debug(`No se pudo anunciar el bingo ${p.id}: ${e.message}`);
    }
}

/** Termina, repinta con la escena final y anuncia. */
async function cerrar(client, id) {
    const r = bingo.terminar(id);
    if (!r) return null;
    await editar(client, r.partida, r.partida.bola_ganadora, r.ganadores);
    await anunciar(client, r.partida, r);
    return r;
}

/** Canta las bolas de una partida que acaba de empezar y la termina. */
async function cantar(client, id, { pausaMs = PAUSA_MS, estado = { imagen: false, adjunto: null } } = {}) {
    if (enJuego.has(id)) return;
    enJuego.add(id);
    try {
        const p = bingo.obtener(id);
        let actual = estado || { imagen: false, adjunto: null };
        for (let n = 1; n <= p.bola_ganadora; n++) {
            await esperar(pausaMs);
            if (n % CADA_BOLAS === 0) {
                actual = await editar(client, p, n);
            } else if (actual.imagen) {
                const ok = actual.adjunto ? await editarTexto(client, p, n, actual.adjunto) : false;
                if (!ok) actual = await editar(client, p, n);
            } else {
                await editarTexto(client, p, n, null);
            }
        }
        await cerrar(client, id);
    } catch (e) {
        log.warn(`Falló el canto del bingo ${id}: ${e.message}`);
    } finally {
        enJuego.delete(id);
    }
}

/** Empieza una sala (o la cancela si no hay gente) y lanza el canto sin esperar a que acabe. */
async function arrancar(client, id, opciones = {}) {
    const r = bingo.empezar(id, opciones);
    if (r.ok === false) return r;
    const estado = await editar(client, r.partida, 0);
    if (!r.cancelada) {
        const canto = cantar(client, id, { ...opciones, estado });
        if (opciones.esperarCanto) await canto;
    }
    return { ok: true, ...r };
}

/** Cron: salas sin espera y partidas huérfanas. */
async function revisar(client, ahora = Date.now(), opciones = {}) {
    for (const id of bingo.esperasVencidas(ahora)) {
        await arrancar(client, id, { ...opciones, ahora }).catch((e) => log.warn(`Falló empezar el bingo ${id}: ${e.message}`));
    }
    const maximo = bingo.BOLAS * PAUSA_MS + 60 * 1000;
    for (const id of bingo.jugandoDesde(maximo, ahora)) {
        if (!enJuego.has(id)) await cerrar(client, id);
    }
}

module.exports = { arrancar, cantar, cerrar, revisar };
