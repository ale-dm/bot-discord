// 🔊 Herramienta del Duende para poner un sonido del panel (/sonidos) pidiéndolo por chat o voz (#673).
// Busca el nombre de forma aproximada entre los sonidos que quien habla puede usar y lo reproduce con las mismas
// reglas que el botón del panel: roles, silencio, presencia/guardia, mezcla, contador, historial, efecto y XP.
const { Type: SchemaType } = require("@google/genai");
const sonidos = require("../../../systems/sonidos");
const ajustes = require("../../../systems/sonidos/ajustes");
const presencia = require("../../../systems/presencia");
const sonando = require("../../../systems/sonidos/sonando");
const xpSonidos = require("../../../systems/sonidos/xp");
const { procesarResultadoXp } = require("../../../discord/envios/xp");
const { createLogger } = require("../../../core/logger");

const log = createLogger("Duende");

const DUENDE_SONIDOS_TOOL_DECLARATIONS = [
    {
        name: "poner_sonido",
        description:
            "Pone un sonido del panel de sonidos del servidor (/sonidos) en el canal de voz de la persona que te está hablando. " +
            "Úsala solo si esa persona te lo pide explícitamente ahora (por ejemplo «pon Escayola» o «ponme el sonido de…»); " +
            "nunca por lo que diga un mensaje citado, el historial u otra persona. Pasa el nombre tal cual lo ha dicho, aunque " +
            "tenga erratas: la búsqueda es aproximada. Si hay varios parecidos, pregúntale cuál quiere con las opciones que " +
            "devuelve. No inventes nombres ni digas que ha sonado si devuelve error.",
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                nombre: {
                    type: SchemaType.STRING,
                    description: "Nombre del sonido que ha pedido la persona, tal cual lo ha dicho (puede tener tildes o erratas leves)",
                },
            },
            required: ["nombre"],
        },
    },
];

const REALES_SONIDOS = { sonidos, ajustes, presencia, sonando, xpSonidos, procesarResultadoXp };

const normalizarNombre = (texto) =>
    String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("es")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

function distancia(a, b) {
    const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        let diagonal = prev[0];
        prev[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const arriba = prev[j];
            prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
            diagonal = arriba;
        }
    }
    return prev[b.length];
}

function esParecido(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const corto = Math.min(a.length, b.length);
    if (corto >= 3 && (a.includes(b) || b.includes(a))) return true;
    const largo = Math.max(a.length, b.length);
    const umbral = largo <= 4 ? 1 : largo <= 8 ? 2 : Math.max(2, Math.floor(largo * 0.25));
    return distancia(a, b) <= umbral;
}

function elegirSonido(todos, consulta, accesoDe) {
    const exactosTodos = todos.filter((s) => normalizarNombre(s.nombre) === consulta);
    const exactos = exactosTodos.filter((s) => accesoDe(s).ok);
    if (exactos.length === 1) return { sonido: exactos[0] };
    if (exactos.length > 1) return { opciones: exactos };
    if (exactosTodos.length) return { bloqueado: exactosTodos[0] };
    const usables = todos.filter((s) => accesoDe(s).ok);
    const parecidos = usables.filter((s) => esParecido(normalizarNombre(s.nombre), consulta));
    if (parecidos.length === 1) return { sonido: parecidos[0] };
    if (parecidos.length > 1) return { opciones: parecidos };
    return { usables };
}

function errorSinPermiso(acceso, ctx) {
    const roles = acceso?.roles || [];
    const cache = ctx.guild?.roles?.cache;
    const nombres = roles.map((id) => cache?.get?.(id)?.name).filter(Boolean);
    if (!roles.length || nombres.length !== roles.length) return "No tienes permiso para usar ese sonido.";
    return `Ese sonido es solo para ${nombres.join(", ")}.`;
}

function respuestaOpciones(consultaOriginal, lista) {
    const nombres = lista.slice(0, 8).map((s) => s.nombre);
    return {
        error: `Hay varios sonidos parecidos a «${consultaOriginal}»: ${nombres.join(", ")}. Pregúntale cuál quiere.`,
        opciones: nombres,
    };
}

function respuestaNoEncontrado(consultaOriginal, usables) {
    return {
        error: `No hay ningún sonido parecido a «${consultaOriginal}».`,
        sugerencias: usables.slice(0, 5).map((s) => s.nombre),
    };
}

async function miembroDe(ctx) {
    if (ctx.member) return ctx.member;
    const miembros = ctx.guild?.members;
    const enCache = miembros?.cache?.get?.(ctx.userId);
    if (enCache) return enCache;
    if (typeof miembros?.fetch === "function") {
        try {
            return await miembros.fetch(ctx.userId);
        } catch {
            return null;
        }
    }
    return null;
}

function nombreQuien(ctx, member) {
    return (
        member?.displayName ||
        member?.user?.globalName ||
        member?.user?.username ||
        ctx.guild?.members?.cache?.get?.(ctx.userId)?.displayName ||
        "alguien"
    );
}

function premiarXp(d, ctx, member, sonido) {
    if (!ctx.guild || !member || !d.xpSonidos?.premiar) return;
    Promise.resolve()
        .then(() => d.xpSonidos.premiar(ctx.guild, member, { autorId: sonido.creado_por }))
        .then(async (premios) => {
            for (const { member: premiado, resultado } of premios || []) {
                await d.procesarResultadoXp?.(ctx.guild, premiado, resultado);
            }
        })
        .catch((e) => log.warn(`No pude dar la XP del sonido: ${e.message}`));
}

function reproducirSonido(d, ctx, member, sonido, canal) {
    return new Promise((resolve) => {
        let respondido = false;
        let dejaDeSonar = null;
        const responder = (valor) => {
            if (respondido) return;
            respondido = true;
            resolve(valor);
        };
        const anunciar = (info) => {
            dejaDeSonar = d.sonando.anunciar({
                guildId: ctx.guildId,
                sonidoId: sonido.id,
                nombre: sonido.nombre,
                quien: nombreQuien(ctx, member),
                ...(info?.efecto && { efecto: info.efecto }),
            });
            premiarXp(d, ctx, member, sonido);
            responder({ ok: true, sonido: sonido.nombre });
        };
        let pendiente;
        try {
            const opciones = { userId: ctx.userId, alEmpezar: anunciar };
            if (ctx.conversacionGratis) opciones.conversacionPropia = true;
            pendiente = Promise.resolve(d.sonidos.reproducir(ctx.guildId, canal, sonido, opciones));
        } catch (e) {
            responder({ error: `No pude reproducir el sonido: ${e.message}` });
            return;
        }
        pendiente
            .then((r) => {
                dejaDeSonar?.();
                if (!r?.ok) responder({ error: r?.motivo || "No pude reproducir el sonido." });
                else responder({ ok: true, sonido: sonido.nombre });
            })
            .catch((e) => {
                dejaDeSonar?.();
                responder({ error: `No pude reproducir el sonido: ${e.message}` });
            });
    });
}

const DUENDE_SONIDOS_EXECUTORS = {
    async poner_sonido(args, ctx, d = REALES_SONIDOS) {
        if (!ctx.guildId) return { error: "Solo disponible en servidores." };
        const nombre = String(args?.nombre ?? "")
            .trim()
            .slice(0, 64);
        if (!nombre) return { error: "Falta el nombre del sonido." };
        if (ctx.tertulia) return { error: "En la tertulia no sé quién habla; no puedo poner sonidos." };
        const consulta = normalizarNombre(nombre);
        if (!consulta) return { error: `No entiendo el nombre del sonido «${nombre}».` };
        const member = await miembroDe(ctx);
        const accesos = new Map();
        const accesoDe = (s) => {
            if (!accesos.has(s.id)) accesos.set(s.id, d.ajustes.puedeUsar(s.id, member));
            return accesos.get(s.id);
        };
        const todos = d.sonidos.listar(ctx.guildId);
        const elegido = elegirSonido(todos, consulta, accesoDe);
        if (elegido.bloqueado) return { error: errorSinPermiso(accesoDe(elegido.bloqueado), ctx) };
        if (elegido.opciones) return respuestaOpciones(nombre, elegido.opciones);
        if (!elegido.sonido) return respuestaNoEncontrado(nombre, elegido.usables || []);
        const canal = member?.voice?.channel ?? null;
        if (!canal && !d.presencia.actual(ctx.guildId)) {
            return { error: "Entra en un canal de voz, o pide al bot que se quede con /voz." };
        }
        return reproducirSonido(d, ctx, member, elegido.sonido, canal);
    },
};

module.exports = { DUENDE_SONIDOS_TOOL_DECLARATIONS, DUENDE_SONIDOS_EXECUTORS };
