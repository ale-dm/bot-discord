// 🎱 El mensaje de una sala de bingo (#528, dibujado en #1018): quién está dentro, la entrada y el bote mientras se
// espera; la última bola y las cantadas mientras se juega; y quién ha cantado bingo al final. También el cartón de
// cada jugador con lo ya marcado, en Components V2 y con su escena. Solo construye mensajes; las reglas están en
// systems/bingo.js.
const { ButtonStyle } = require("discord.js");
const bingo = require("../systems/bingo");
const { fmtNumero } = require("../core/formato");
const { boton, contenedor, fila, texto, v2 } = require("./v2Comun");

const COLOR = 0x1f7a8c;
const ts = (ms, estilo = "R") => `<t:${Math.floor(ms / 1000)}:${estilo}>`;

/** «B-7», «N-42»… */
const nombreBola = (n) => `${bingo.COLUMNAS[Math.floor((n - 1) / 15)]}-${n}`;

/** El cartón en una cuadrícula de texto: los números cantados entre corchetes y el centro libre con una estrella. */
function cartonTexto(carton, cantadas = new Set()) {
    const cabecera = bingo.COLUMNAS.map((c) => ` ${c}  `).join("");
    const filas = [0, 1, 2, 3, 4].map((f) =>
        carton
            .map((col) => {
                const n = col[f];
                if (n === bingo.LIBRE) return "[★] ";
                const t = String(n).padStart(2, " ");
                return cantadas.has(n) ? `[${t}]` : ` ${t} `;
            })
            .join(""),
    );
    return `\`\`\`\n${cabecera}\n${filas.join("\n")}\n\`\`\``;
}

function descripcion(p, cantadas, ganadores) {
    const lista = bingo.jugadores(p.id);
    const quienes = lista.map((j) => `<@${j.userId}>`).join(" · ") || "Nadie.";
    if (p.estado === "esperando") {
        return (
            `🎟️ Entrada **${fmtNumero(p.entrada)}** 🪙 · 💰 Bote **${fmtNumero(p.bote)}** 🪙 · ${lista.length}/${bingo.MAX_JUGADORES} jugadores\n` +
            `Empieza ${ts(p.cierra_espera)} o cuando se llene (hacen falta ${bingo.MIN_JUGADORES}). Gana quien complete el cartón entero; ` +
            `el bot marca solo.\n\n${quienes}`
        );
    }
    if (p.estado === "jugando") {
        const salidas = p.bolas.slice(0, cantadas);
        const ultima = salidas[salidas.length - 1];
        return (
            `💰 Bote **${fmtNumero(p.bote)}** 🪙 · ${quienes}\n\n` +
            (ultima
                ? `🎱 **${nombreBola(ultima)}** · van ${cantadas} de ${bingo.BOLAS}\n${salidas.slice(-12, -1).reverse().map(nombreBola).join(" · ")}`
                : "🎱 ¡Que empiece el canto!")
        );
    }
    if (p.estado === "terminada") {
        const g = (ganadores || bingo.jugadores(p.id).filter((j) => j.premio > 0)).map(
            (x) => `<@${x.userId}> · **${fmtNumero(x.premio)}** 🪙`,
        );
        return `🎉 **¡BINGO!** con la bola ${nombreBola(p.bolas[p.bola_ganadora - 1])} (la ${p.bola_ganadora}.ª)\n${g.join("\n")}`;
    }
    return `✖️ Sala cancelada: hacían falta al menos ${bingo.MIN_JUGADORES} jugadores. Se ha devuelto la entrada.`;
}

function botonesSala(p) {
    if (p.estado === "esperando") {
        return fila(
            boton(`bingo_entrar_${p.id}`, `🎟️ Entrar (${fmtNumero(p.entrada)} 🪙)`, ButtonStyle.Success),
            boton(`bingo_empezar_${p.id}`, "▶️ Empezar ya", ButtonStyle.Primary),
            boton(`bingo_carton_${p.id}`, "🎫 Mi cartón"),
        );
    }
    if (p.estado === "jugando") return fila(boton(`bingo_carton_${p.id}`, "🎫 Mi cartón"));
    return null;
}

/** El mensaje de la sala. `cantadas`: cuántas bolas han salido ya (mientras se juega). */
function mensajeSala(p, cantadas = 0, ganadores = null, opciones = {}) {
    const c = contenedor(COLOR);
    c.addTextDisplayComponents(texto(`## 🎱 Bingo #${p.id}`));
    if (opciones.aviso) c.addTextDisplayComponents(texto(opciones.aviso));
    c.addTextDisplayComponents(texto(descripcion(p, cantadas, ganadores)));
    const filaBotones = botonesSala(p);
    if (filaBotones) c.addActionRowComponents(filaBotones);
    return v2(c);
}

/** Vista para la escena pública: las bolas cantadas (sin cartón) y el bote. */
function vistaSala(p, cantadas = 0) {
    const salidas = Array.isArray(p.bolas) ? p.bolas.slice(0, Math.max(0, cantadas)) : [];
    return {
        tipo: "sala",
        sala: p.id,
        estado: p.estado,
        bote: p.bote,
        bolas: salidas,
        cantadas: salidas.length,
        total: bingo.BOLAS,
    };
}

/** Vista para el cartón privado de un jugador. */
function vistaCarton(p, jugador, salidas = []) {
    const lista = Array.isArray(salidas) ? salidas : [];
    return { tipo: "carton", carton: jugador.carton, marcadas: lista, bolas: lista, bote: p.bote };
}

/** El mensaje privado del cartón de un jugador (solo lo ve su dueño). */
function mensajeCarton(p, jugador, salidas = [], opciones = {}) {
    const lista = Array.isArray(salidas) ? salidas : [];
    const marcadas = new Set(lista);
    const ultima = lista[lista.length - 1];
    const resumen =
        `💰 Bote **${fmtNumero(p.bote)}** 🪙 · ${ultima ? `última bola **${nombreBola(ultima)}**` : "todavía sin bolas"} · ` +
        `${marcadas.size} marcadas`;
    const c = contenedor(COLOR);
    c.addTextDisplayComponents(texto(`## 🎫 Tu cartón · sala #${p.id}`));
    c.addTextDisplayComponents(texto(opciones.conImagen ? resumen : `${resumen}\n\n${cartonTexto(jugador.carton, marcadas)}`));
    return v2(c, true);
}

module.exports = {
    mensajeSala,
    mensajeCarton,
    vistaSala,
    vistaCarton,
    cartonTexto,
    nombreBola,
};
