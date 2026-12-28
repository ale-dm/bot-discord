// 🏇 Las carreras en Discord (#535, dibujadas en #1018): en cada servidor con canal de carreras, abrir y publicar la
// siguiente, avisar 2 minutos antes de la salida y, al llegar la hora, resolverla (el ganador y los pagos quedan
// guardados antes de animar nada), animarla editando el mensaje cada 3 segundos y anunciar quién gana. Una carrera
// que pilló el bot apagado se resuelve al arrancar, sin animación. Cron cada minuto.
const carreras = require("../../systems/carreras");
const { mensajeCarrera, vistaEscena, fotogramas, recortarLista } = require("../../paneles/carrera");
const carreraDibujo = require("../../paneles/carreraDibujo");
const { editarConEscena, enviarConEscena } = require("./salasComun");
const { fmtNumero } = require("../../core/formato");
const { createLogger } = require("../../core/logger");

const log = createLogger("Carreras");
const PAUSA_MS = 3000;
const NOMBRE_IMAGEN = "carreras.png";

const esperar = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

async function canal(client, id) {
    return id ? client.channels.fetch(id).catch(() => null) : null;
}

async function editar(client, c, opciones = {}) {
    const { posiciones = null, ganadores = null } = opciones;
    const posicionesEscena = opciones.posicionesEscena === undefined ? posiciones : opciones.posicionesEscena;
    const ganadorEscena = opciones.ganadorEscena ?? null;
    return editarConEscena(client, c, {
        crearPayload: (conImagen) => mensajeCarrera(c, posiciones, ganadores, { conImagen }),
        dibujar: () => carreraDibujo.renderizarEscena(vistaEscena(c, posicionesEscena, { ganador: ganadorEscena })),
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `la carrera ${c.id}`,
    });
}

/** Publica la carrera abierta del servidor si es nueva. */
async function abrirSiFalta(client, guildId, ahora, azar) {
    const { canal: canalId } = carreras.ajustes(guildId);
    if (!canalId) return;
    const { carrera, nueva } = carreras.asegurarAbierta(guildId, canalId, { azar, ahora });
    if (!nueva) return;
    const ch = await canal(client, canalId);
    if (!ch?.send) return log.debug(`Sin canal de carreras en ${guildId}`);
    const m = await enviarConEscena(ch, {
        crearPayload: (conImagen) => mensajeCarrera(carrera, null, null, { conImagen }),
        dibujar: () => carreraDibujo.renderizarEscena(vistaEscena(carrera)),
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `la carrera ${carrera.id}`,
    });
    carreras.guardarMensaje(carrera.id, m.id);
}

/** Resuelve, anima (si se pide) y anuncia una carrera vencida. */
async function correr(client, id, { ahora, azar, animar, pausaMs = PAUSA_MS }) {
    const r = carreras.resolver(id, { azar, ahora });
    if (!r) return false;
    const c = r.carrera;
    let ultimas = null;
    if (animar) {
        for (const posiciones of fotogramas(c.ganador, c.corredores.length, azar)) {
            await editar(client, c, { posiciones });
            ultimas = posiciones;
            await esperar(pausaMs);
        }
    }
    await editar(client, c, {
        ganadores: r.ganadores,
        posicionesEscena: ultimas,
        ganadorEscena: ultimas ? c.ganador : null,
    });
    const g = c.corredores[c.ganador];
    const ch = await canal(client, c.channelId);
    const prefijo = `🏁 **Carrera #${c.id}**: gana ${g.emoji} **${g.nombre}** (×${String(g.cuota).replace(".", ",")}). `;
    let cobran;
    if (r.ganadores.length) {
        const lista = r.ganadores.map((x) => `<@${x.userId}> **${fmtNumero(x.premio)}** 🪙`);
        cobran = recortarLista(lista, Math.max(0, 2000 - prefijo.length - 1), " · ");
    } else {
        cobran = r.apostado ? "nadie acertó" : "nadie apostó";
    }
    await ch
        ?.send?.({
            content: `${prefijo}${cobran}.`,
            allowedMentions: { parse: [] },
        })
        .catch(() => {});
    return true;
}

/** Cron. `animar`: si la carrera es de ahora (no la que pilló el bot apagado). */
async function revisar(client, ahora = Date.now(), { azar = Math.random, pausaMs = PAUSA_MS } = {}) {
    let corridas = 0;
    for (const id of carreras.vencidas(ahora)) {
        try {
            const c = carreras.obtener(id);
            const animar = ahora - c.empieza < 2 * 60 * 1000;
            if (await correr(client, id, { ahora, azar, animar, pausaMs })) corridas++;
        } catch (e) {
            log.warn(`Falló la carrera ${id}: ${e.message}`);
        }
    }
    for (const c of carreras.porAvisar(ahora)) {
        const ch = await canal(client, c.channelId);
        await ch
            ?.send?.({ content: `🏇 **La carrera #${c.id} sale en 2 minutos.** ¡Últimas apuestas!`, allowedMentions: { parse: [] } })
            .catch(() => {});
    }
    for (const guildId of client.guilds?.cache?.keys?.() || []) {
        await abrirSiFalta(client, guildId, ahora, azar).catch((e) => log.warn(`No se pudo abrir la carrera de ${guildId}: ${e.message}`));
    }
    return corridas;
}

module.exports = { revisar, correr };
