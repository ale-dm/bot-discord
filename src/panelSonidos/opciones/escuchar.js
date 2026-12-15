// 👂 Escuchar en privado en el panel nuevo (#861): selector paginado y audio adjunto en el mismo mensaje privado V2.
const fs = require("fs");
const path = require("path");
const { AttachmentBuilder, ButtonStyle, FileBuilder, StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const ajustes = require("../../systems/sonidos/ajustes");
const { MAX_OPCIONES, paginaDeId, paginaDeLista, filaPaginas } = require("../../paneles/menuPaginado");
const { COLOR_AZUL } = require("../constantes");
const { boton, fila, quitarMenciones, recortar, texto } = require("../v2");
const { caducado, limpio, nombreAdjunto, pantallaPrivada, usables } = require("./comun");

const IDS = {
    abrir: "snd_op_oir",
    select: "snd_op_oir_select",
    paginas: "snd_op_oir_p_",
};
const TEXTO = "👂 **Escuchar en privado**: elige un sonido y te llega aquí mismo; no suena en ningún canal ni cuenta como uso.";
const VACIO = "Todavía no hay sonidos para escuchar.";

const depsDe = (opciones = {}) => opciones.deps || opciones;
const sistemaDe = (deps) => deps.sonidos || sonidos;
const ajustesDe = (deps) => deps.ajustes || ajustes;
const volverIdDe = (opciones = {}) => opciones.volverId || "snd_op_volver";
const opcionesSelect = (items) => items.map((s) => ({ label: recortar(quitarMenciones(s.nombre), 100), value: String(s.id) }));

function nombreArchivo(sonido) {
    const ext = path.extname(sonido.archivo) || ".mp3";
    return nombreAdjunto(sonido.nombre, ext);
}

function bloqueSelector(guildId, miembro, pagina, deps, opciones = {}, sonidoId = null) {
    const lista = usables(guildId, miembro, deps);
    const volver = fila(boton(volverIdDe(opciones), "↩️ Volver", ButtonStyle.Primary));
    if (!lista.length) return { lista, hijos: [volver] };
    const pag = paginaDeLista(lista, pagina);
    const selector = new StringSelectMenuBuilder()
        .setCustomId(IDS.select)
        .setPlaceholder("Elige un sonido")
        .addOptions(opcionesSelect(pag.items).map((o) => ({ ...o, default: sonidoId !== null && o.value === String(sonidoId) })));
    const hijos = [fila(selector)];
    const paginas = filaPaginas(IDS.paginas, pag);
    if (paginas) hijos.push(paginas);
    hijos.push(volver);
    return { lista, hijos };
}

/** Pantalla privada V2 del selector de Escuchar; sin adjuntos y limpia los anteriores. */
function pantallaSelector(guildId, miembro, pagina = 0, opciones = {}) {
    const deps = depsDe(opciones);
    const { lista, hijos } = bloqueSelector(guildId, miembro, pagina, deps, opciones);
    const cabecera = lista.length ? TEXTO : `${TEXTO}\n\n${VACIO}`;
    return { ...pantallaPrivada(COLOR_AZUL, texto(cabecera), ...hijos), attachments: [] };
}

/** Pantalla privada V2 con el audio adjunto referenciado por un FileBuilder y el selector para cambiar. */
function pantallaAudio(guildId, miembro, sonido, datos, pagina = 0, opciones = {}) {
    const deps = depsDe(opciones);
    const archivo = nombreArchivo(sonido);
    const hijos = [
        texto(`👂 **${limpio(sonido.nombre)}**`),
        new FileBuilder().setURL(`attachment://${archivo}`),
        ...bloqueSelector(guildId, miembro, pagina, deps, opciones, sonido.id).hijos,
    ];
    return {
        ...pantallaPrivada(COLOR_AZUL, ...hijos),
        files: [new AttachmentBuilder(datos, { name: archivo })],
        attachments: [],
    };
}

function pantallaMensaje(mensaje, opciones = {}) {
    return {
        ...pantallaPrivada(COLOR_AZUL, texto(mensaje), fila(boton(volverIdDe(opciones), "↩️ Volver", ButtonStyle.Primary))),
        attachments: [],
    };
}

function paginaDeSonido(lista, sonidoId) {
    const idx = lista.findIndex((s) => s.id === sonidoId);
    return idx < 0 ? 0 : Math.floor(idx / MAX_OPCIONES);
}

function manejarSelect(interaction, opciones = {}) {
    const deps = depsDe(opciones);
    const valor = interaction.values?.[0];
    const sonido = valor ? sistemaDe(deps).obtener(interaction.guildId, valor) : null;
    const permitido =
        sonido && String(sonido.guildId) === String(interaction.guildId) && ajustesDe(deps).puedeUsar(sonido.id, interaction.member).ok;
    if (!permitido) return interaction.update(pantallaMensaje("🔒 Ese sonido ya no existe o no lo puedes usar.", opciones));
    let datos;
    try {
        datos = fs.readFileSync((sistemaDe(deps).rutaDe || sonidos.rutaDe)(sonido));
    } catch {
        return interaction.update(pantallaMensaje("❌ No pude adjuntar ese sonido.", opciones));
    }
    const lista = usables(interaction.guildId, interaction.member, deps);
    const pagina = paginaDeSonido(lista, sonido.id);
    return interaction.update(pantallaAudio(interaction.guildId, interaction.member, sonido, datos, pagina, opciones));
}

/** Atiende botones y el selector de Escuchar en privado. */
function manejar(interaction, opciones = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const id = String(interaction.customId ?? "");
    if (id === IDS.abrir) return interaction.update(pantallaSelector(interaction.guildId, interaction.member, 0, opciones));
    if (id === IDS.select) return manejarSelect(interaction, opciones);
    const pagina = paginaDeId(IDS.paginas, id);
    if (pagina !== null) return interaction.update(pantallaSelector(interaction.guildId, interaction.member, pagina, opciones));
    return caducado(interaction);
}

module.exports = { IDS, TEXTO, nombreArchivo, pantallaSelector, pantallaAudio, pantallaMensaje, manejar };
