// ⏱️ Debounce común de los paneles que se repintan: primero pinta ya y agrupa las ráfagas dentro del segundo siguiente.
const ESPERA_MS = 1000;

/**
 * Crea el programador de repintados de un panel. Cada llamada lleva su propio estado por servidor y su cliente para que
 * dos paneles no compartan ventanas ni temporizadores. `textoError(id, e)` arma el aviso del log si falla el pintado.
 */
function crearRepintado({ actualizar, log, textoError, esperaMs = ESPERA_MS }) {
    let cliente = null;
    const estados = new Map(); // guildId -> { editado, temporizador }

    function lanzar(id) {
        const estado = estados.get(id);
        if (!estado || !cliente) return;
        estado.editado = Date.now();
        actualizar(cliente, id).catch((e) => log.warn(textoError(id, e)));
    }

    function programar(guildId) {
        if (!cliente) return;
        const id = String(guildId);
        let estado = estados.get(id);
        if (!estado) {
            estado = { editado: -Infinity, temporizador: null };
            estados.set(id, estado);
        }
        const espera = estado.editado + esperaMs - Date.now();
        if (espera <= 0) {
            if (estado.temporizador) {
                clearTimeout(estado.temporizador);
                estado.temporizador = null;
            }
            lanzar(id);
            return;
        }
        if (estado.temporizador) return;
        estado.temporizador = setTimeout(() => {
            estado.temporizador = null;
            lanzar(id);
        }, espera);
        estado.temporizador.unref?.();
    }

    function fijarCliente(client) {
        cliente = client;
    }

    /** Cancela los temporizadores pendientes y olvida el cliente (solo para tests). */
    function reiniciar() {
        for (const estado of estados.values()) {
            if (estado.temporizador) clearTimeout(estado.temporizador);
        }
        estados.clear();
        cliente = null;
    }

    return { programar, fijarCliente, reiniciar };
}

module.exports = { crearRepintado };
