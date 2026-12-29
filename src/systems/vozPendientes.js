// 🧰 Mapas temporales de /voz (pruebas y lecturas pendientes): caducidad, token y copias de voz/sonido compartidas.
const vozEfectos = require("./vozEfectos");

const CADUCIDAD_MS = 10 * 60 * 1000;

const copiarVoz = (voz) => (voz && typeof voz === "object" ? { ...voz } : voz);
const copiarSonido = (sonido) => (sonido?.id ? { id: sonido.id, nombre: String(sonido.nombre ?? "") } : null);

/** Crea el mapa de pendientes: guarda con token, caduca a los 10 min y quita la más antigua si no cabe. */
function crear({ maximo, conSonido = false, limpiarAlObtener = true } = {}) {
    const pendientes = new Map(); // token -> { guildId, userId, texto, voz, efecto, sonido, creada }
    let contador = 0;

    /** Olvida las pendientes caducadas. */
    function limpiar(ahora) {
        for (const [token, p] of pendientes) {
            if (ahora - p.creada >= CADUCIDAD_MS) pendientes.delete(token);
        }
    }

    function preparar(guildId, userId, { texto, voz, efecto, sonido } = {}, ahora = Date.now()) {
        limpiar(ahora);
        while (pendientes.size >= maximo) pendientes.delete(pendientes.keys().next().value);
        const token = `${ahora.toString(36)}-${++contador}`;
        pendientes.set(token, {
            guildId: String(guildId),
            userId: String(userId),
            texto: String(texto ?? ""),
            voz: copiarVoz(voz),
            efecto: vozEfectos.normalizar(efecto),
            ...(conSonido && { sonido: copiarSonido(sonido) }),
            creada: ahora,
        });
        return token;
    }

    function obtener(token, { guildId, userId, ahora = Date.now() } = {}) {
        if (limpiarAlObtener) limpiar(ahora);
        const p = pendientes.get(String(token));
        if (!p || p.guildId !== String(guildId) || p.userId !== String(userId)) return null;
        if (!limpiarAlObtener && ahora - p.creada >= CADUCIDAD_MS) return null;
        return {
            texto: p.texto,
            voz: copiarVoz(p.voz),
            ...(p.efecto && { efecto: p.efecto }),
            ...(p.sonido && { sonido: { ...p.sonido } }),
        };
    }

    function consumir(token) {
        pendientes.delete(String(token));
    }

    function _reiniciar() {
        pendientes.clear();
        contador = 0;
    }

    return { preparar, obtener, consumir, _reiniciar };
}

module.exports = { CADUCIDAD_MS, copiarVoz, copiarSonido, crear };
