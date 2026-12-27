// Quién sigue en el servidor para los rankings (#991): se lee del caché de miembros y, si no está completo,
// se pide una vez (con tope de tiempo). Si no se puede saber con certeza (sin intent, fallo, timeout o
// respuesta parcial) devuelve null y el ranking no filtra a nadie.
const enCurso = new Map();

function permitido(guild) {
    const intents = guild?.client?.options?.intents;
    if (!intents || typeof intents.has !== "function") return true; // dobles de los tests sin cliente de Discord
    return intents.has(2); // GatewayIntentBits.GuildMembers, sin importar discord.js en systems
}

function completo(guild) {
    const cache = guild?.members?.cache;
    if (!cache || typeof cache.size !== "number") return false;
    if (!permitido(guild)) return false;
    const total = guild.memberCount;
    if (typeof total !== "number" || !Number.isFinite(total)) return false;
    return cache.size >= total;
}

function instantanea(guild) {
    if (!completo(guild)) return null;
    return new Set([...guild.members.cache.keys()].map(String));
}

/** Los IDs presentes, o null si no se puede saber con seguridad. */
async function asegurar(guild, { tiempo = 1200 } = {}) {
    const ya = instantanea(guild);
    if (ya) return ya;
    if (!guild || !permitido(guild) || typeof guild.members?.fetch !== "function") return null;
    if (typeof guild.memberCount !== "number" || !Number.isFinite(guild.memberCount)) return null;
    const clave = String(guild.id ?? "");
    if (enCurso.has(clave)) return enCurso.get(clave);
    const promesa = (async () => {
        let temporizador;
        try {
            const plazo = new Promise((_, rechazar) => {
                temporizador = setTimeout(() => rechazar(new Error("timeout")), tiempo);
                if (temporizador.unref) temporizador.unref();
            });
            const traidos = await Promise.race([guild.members.fetch({ time: tiempo }), plazo]);
            const cuantos = traidos && typeof traidos.size === "number" ? traidos.size : null;
            if (cuantos !== null && guild.memberCount > 0 && cuantos < guild.memberCount) return null;
            return instantanea(guild);
        } catch {
            return null;
        } finally {
            clearTimeout(temporizador);
        }
    })().finally(() => enCurso.delete(clave));
    enCurso.set(clave, promesa);
    return promesa;
}

/** Quita de `filas` (con campo `campo`) a quien no esté en `presentes`; sin `presentes` las deja igual. */
function filtrar(filas, presentes, campo = "userId") {
    if (!presentes) return filas;
    return filas.filter((f) => presentes.has(String(f[campo])));
}

/** Si alguien cuenta como presente (sin conjunto conocido, todos cuentan). */
function dentro(presentes, id) {
    return !presentes || presentes.has(String(id));
}

/** Cuántas filas con `campo` mayor que `valor` son de gente presente. */
function contarMayores(filas, presentes, campo, valor) {
    let n = 0;
    for (const f of filas) if (dentro(presentes, f.userId) && f[campo] > valor) n++;
    return n;
}

module.exports = { asegurar, filtrar, dentro, contarMayores };
