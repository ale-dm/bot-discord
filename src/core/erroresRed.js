// 🌐 Errores de red que llegan sin nadie que los escuche y que no deben tirar el bot (#633).
//
// @discordjs/ws quita `onerror` a un socket que todavía está conectando cuando reintenta. Cuando a ese socket
// abandonado le vence el handshake, `ws` emite `error` sin escuchador y salta `uncaughtException`, aunque el
// shard ya está reconectando con un socket nuevo.

/** True solo para el handshake vencido de un websocket: cualquier otra excepción sigue reiniciando el proceso. */
function esHandshakeAbandonado(err) {
    if (err?.message !== "Opening handshake has timed out") return false;
    return /[\\/]ws[\\/]lib[\\/]websocket\.js/.test(err.stack || "");
}

module.exports = { esHandshakeAbandonado };
