// 🚪 Mi entrada en el panel nuevo (#861): pantalla reutilizable para el sonido de entrada (y el de salida de #854).
const { ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const ajustes = require("../../systems/sonidos/ajustes");
const entrada = require("../../systems/sonidos/entrada");
const { paginaDeId, paginaDeLista, filaPaginas } = require("../../paneles/menuPaginado");
const { COLOR_AZUL } = require("../constantes");
const { boton, fila, quitarMenciones, recortar, texto } = require("../v2");
const { caducado, limpio, pantallaPrivada, usables } = require("./comun");

const IDS = {
    abrir: "snd_op_entrada",
    select: "snd_op_entrada_select",
    quitar: "snd_op_entrada_quitar",
    paginas: "snd_op_entrada_p_",
};

const TEXTOS = {
    titulo: "🚪 **Tu sonido de entrada**",
    ayuda: "Suena cuando entras al canal de voz en el que ya está el bot (con /conectar o de guardia).",
    vacio: "Todavía no hay sonidos para elegir.",
};

function configDe(opciones = {}) {
    const deps = opciones.deps || opciones;
    return {
        ids: { ...IDS, ...(opciones.ids || {}) },
        textos: { ...TEXTOS, ...(opciones.textos || {}) },
        sistema: opciones.sistema || deps.entrada || entrada,
        sonidos: deps.sonidos || sonidos,
        ajustes: deps.ajustes || ajustes,
        volverId: opciones.volverId || "snd_op_volver",
    };
}

/** Pantalla privada V2 de Mi entrada, con el elegido, selector paginado, Quitar si hay y Volver. */
function pantallaEntrada(guildId, miembro, pagina = 0, opciones = {}) {
    const cfg = configDe(opciones);
    const actual = cfg.sistema.actual(guildId, miembro.id);
    const lista = usables(guildId, miembro, { sonidos: cfg.sonidos, ajustes: cfg.ajustes });
    const cabecera = `${cfg.textos.titulo}: ${actual ? `**${limpio(actual.nombre)}**` : "ninguno"}.\n${cfg.textos.ayuda}`;
    const hijos = [texto(lista.length ? cabecera : `${cabecera}\n\n${cfg.textos.vacio}`)];
    if (lista.length) {
        const pag = paginaDeLista(lista, pagina);
        const selector = new StringSelectMenuBuilder()
            .setCustomId(cfg.ids.select)
            .setPlaceholder("Elige tu sonido")
            .addOptions(
                pag.items.map((s) => ({
                    label: recortar(quitarMenciones(s.nombre), 100),
                    value: String(s.id),
                    default: s.id === actual?.id,
                })),
            );
        hijos.push(fila(selector));
        const paginas = filaPaginas(cfg.ids.paginas, pag);
        if (paginas) hijos.push(paginas);
        if (actual) hijos.push(fila(boton(cfg.ids.quitar, "Quitar", ButtonStyle.Danger)));
    }
    hijos.push(fila(boton(cfg.volverId, "↩️ Volver", ButtonStyle.Primary)));
    return pantallaPrivada(COLOR_AZUL, ...hijos);
}

function elegir(interaction, cfg) {
    const valor = interaction.values?.[0];
    const sonido = valor ? cfg.sonidos.obtener(interaction.guildId, valor) : null;
    if (sonido && String(sonido.guildId) === String(interaction.guildId) && cfg.ajustes.puedeUsar(sonido.id, interaction.member).ok) {
        cfg.sistema.elegir(interaction.guildId, interaction.member.id, sonido.id);
    }
    return interaction.update(pantallaEntrada(interaction.guildId, interaction.member, 0, cfg));
}

/** Atiende botones y selectores de Mi entrada; `opciones` permite reutilizarla con otro sistema e ids (#854). */
function manejar(interaction, opciones = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const cfg = configDe(opciones);
    const id = String(interaction.customId ?? "");
    if (id === cfg.ids.abrir) return interaction.update(pantallaEntrada(interaction.guildId, interaction.member, 0, cfg));
    if (id === cfg.ids.select) return elegir(interaction, cfg);
    if (id === cfg.ids.quitar) {
        cfg.sistema.quitar(interaction.guildId, interaction.member.id);
        return interaction.update(pantallaEntrada(interaction.guildId, interaction.member, 0, cfg));
    }
    const pagina = paginaDeId(cfg.ids.paginas, id);
    if (pagina !== null) {
        return interaction.update(pantallaEntrada(interaction.guildId, interaction.member, pagina, cfg));
    }
    return caducado(interaction);
}

module.exports = { IDS, TEXTOS, pantallaEntrada, manejar };
