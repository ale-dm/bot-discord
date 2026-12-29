// Ayudas de las publicaciones semanales y de la liga: resolver el canal de texto, la guardia del lunes desde una hora y
// que dos pasadas seguidas (el cron y el arranque) no se solapen.
const { momentoMadrid, diaSemana } = require("../core/zonaMadrid");

/** El canal de texto `canalId` del servidor (en caché o pedido a Discord), o null avisando con `aviso` en el log. */
async function canalDeTexto(guild, canalId, { log, aviso } = {}) {
    const canal = guild.channels?.cache?.get(canalId) || (await guild.channels?.fetch?.(canalId).catch(() => null));
    if (canal?.isTextBased?.()) return canal;
    log?.warn(`${aviso} ${canalId} no existe o no es de texto en ${guild.name || guild.id}`);
    return null;
}

/** Si en `ahora` es lunes y ya han pasado las `hora` en Madrid. */
function esLunesDesde(ahora, hora) {
    const { dia, hora: h } = momentoMadrid(ahora);
    return diaSemana(dia) === 1 && h >= hora;
}

/** Una tarea que no se repite mientras la anterior sigue en curso: devuelve la pasada en curso. */
function sinSolapar(tarea) {
    let enCurso = null;
    return (client, ahora = Date.now()) => {
        if (!enCurso) enCurso = tarea(client, ahora).finally(() => (enCurso = null));
        return enCurso;
    };
}

module.exports = { canalDeTexto, esLunesDesde, sinSolapar };
