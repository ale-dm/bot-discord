// ⚙️ Menú privado de Opciones del panel nuevo (#860): estado, volumen, orden, categoría, tuyo y añadir.
const { LabelBuilder, ModalBuilder, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const ajustes = require("../../systems/sonidos/ajustes");
const control = require("../../systems/sonidos/control");
const efectos = require("../../systems/sonidos/efectos");
const presencia = require("../../systems/presencia");
const conectarVoz = require("../../systems/conectarVoz");
const guildSettings = require("../../systems/guildSettings");
const mantenimiento = require("../../systems/mantenimiento");
const { avisarDeSalida } = require("../../paneles/conectar");
const { efimero } = require("../../discord/respuestas");
const { esAdmin, canalesVoz } = require("../../core/permisos");
const { COLOR_AZUL, ORDENES, TODAS, VISTA_POR_DEFECTO } = require("../constantes");
const registro = require("../registro");
const lista = require("../lista");
const repintado = require("../repintado");
const { FLAG_V2, boton, fila, quitarMenciones, recortar, separador, texto } = require("../v2");
const { PANEL_YA_NO, MYINSTANTS_OCUPADO, limpio, pantallaPrivada, caducado } = require("./comun");
const ranking = require("./ranking");
const formularios = require("./formularios");
const importar = require("./importar");
const efecto = require("./efecto");

const BLOQUES = 10;
const PORCENTAJES = [25, 50, 75, 100, 125, 150, 200];
const OTRO_VOLUMEN = "otro";
const VOLUMEN_MIN = 25;
const VOLUMEN_MAX = 200;
const AVISO_VALOR = `❌ Escribe un número entero entre ${VOLUMEN_MIN} y ${VOLUMEN_MAX} (por ejemplo 150 o 150 %).`;
const AVISO_ENTRANDO = "🔌 Ya estoy entrando a un canal. Prueba en un momento.";
const AVISO_YA_ESTOY = "🔌 Ya estoy en tu canal de voz.";
const canalDe = (interaction) => interaction.channelId ?? interaction.channel?.id;
const conectando = new Set(); // guildId con una entrada al canal en curso (para cortar la doble pulsación)

function barraVolumen(porcentaje) {
    const llenos = Math.max(1, Math.min(BLOQUES, Math.round(porcentaje / 20)));
    return `${"▓".repeat(llenos)}${"░".repeat(BLOQUES - llenos)}`;
}

function textoEstado(guildId, vista, aviso, deps) {
    const canal = (deps.presencia || presencia).actual(guildId)?.canalNombre;
    const pct = Math.round((deps.sonidos || sonidos).volumenGeneral(guildId) * 100);
    const categoria = vista.categoria ? limpio(vista.categoria) : "Todas";
    const lineas = [
        "📊 **Estado**",
        `Canal: **${canal ? limpio(canal) : "no está conectado"}**`,
        `Volumen: 🔊 ${barraVolumen(pct)} ${pct} %`,
        `Orden: **${ORDENES[vista.orden].texto}** · Categoría: **${categoria}**`,
        "ℹ️ El volumen lo oye todo el servidor.",
    ];
    if (aviso) lineas.push(`⚠️ ${limpio(aviso)}`);
    return lineas.join("\n");
}

function opcionCategoria(etiqueta, valor, actual) {
    return { label: recortar(quitarMenciones(String(etiqueta ?? "")), 100), value: valor, default: valor === actual };
}

function selectorVolumen(guildId, deps) {
    const pct = Math.round((deps.sonidos || sonidos).volumenGeneral(guildId) * 100);
    const opciones = PORCENTAJES.map((p) => ({ label: `${p} %`, value: String(p), default: p === pct }));
    opciones.push({ label: "Otro valor…", value: OTRO_VOLUMEN });
    const selector = new StringSelectMenuBuilder()
        .setCustomId("snd_op_vol_sel")
        .setPlaceholder("Volumen general")
        .addOptions(...opciones);
    return fila(selector);
}

function modalVolumen() {
    return new ModalBuilder()
        .setCustomId("snd_modal_vol")
        .setTitle("🔊 Volumen general")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel(`Volumen (${VOLUMEN_MIN} a ${VOLUMEN_MAX} %)`)
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("valor")
                        .setStyle(TextInputStyle.Short)
                        .setPlaceholder("150 o 150 %")
                        .setMaxLength(8)
                        .setRequired(true),
                ),
        );
}

/** Porcentaje escrito a mano: acepta «150» o «150 %» y lo deja entre 25 y 200. */
function parsearPorcentaje(valor) {
    const m = /^\s*(\d+)\s*%?\s*$/.exec(String(valor ?? ""));
    if (!m) return { ok: false, motivo: AVISO_VALOR };
    const pct = Number(m[1]);
    if (pct < VOLUMEN_MIN || pct > VOLUMEN_MAX) return { ok: false, motivo: AVISO_VALOR };
    return { ok: true, pct };
}

function selectorCategoria(guildId, categoria, deps) {
    const existentes = (deps.ajustes || ajustes).categorias(guildId);
    if (!existentes.length) return null;
    const actual = categoria === "" ? TODAS : categoria;
    const opciones = [
        opcionCategoria("Todas", TODAS, actual),
        ...existentes.slice(0, 23).map((c) => opcionCategoria(c, c, actual)),
        opcionCategoria(ajustes.SIN_CATEGORIA, ajustes.SIN_CATEGORIA, actual),
    ];
    const selector = new StringSelectMenuBuilder()
        .setCustomId("snd_op_cat")
        .setPlaceholder("Categoría")
        .addOptions(...opciones);
    return fila(selector);
}

/** El texto del botón 🎚️ Efecto, con el efecto activo a la vista si lo hay. */
function etiquetaEfecto(guildId, userId, deps) {
    const activo = userId ? (deps.efectos || efectos).actual(guildId, userId) : null;
    return activo ? `🎚️ Efecto: ${efectos.etiqueta(activo)}` : "🎚️ Efecto";
}

/** ¿Toca enseñar «🤖 Que venga el bot»?: quien abre está en voz, el bot no está en su canal y no hay guardia. */
function mostrarBotonBot(guildId, { canalVozId = null, canalBotId = null } = {}, deps) {
    if (!canalVozId) return false;
    const p = (deps.presencia || presencia).actual(guildId);
    if (p?.guardia) return false;
    const bot = p?.canalId ?? canalBotId ?? null;
    return String(bot ?? "") !== String(canalVozId);
}

/** Pantalla del menú: cinco secciones separadas, con el estado arriba y el aviso si llega. */
function pantallaMenu(
    guildId,
    { vista = VISTA_POR_DEFECTO, aviso = "", userId = null, canalVozId = null, canalBotId = null } = {},
    deps = {},
) {
    const v = (deps.lista || lista).normalizarVista(guildId, vista);
    const estado = textoEstado(guildId, v, aviso, deps);
    const selector = selectorCategoria(guildId, v.categoria, deps);
    const botonesSonido = [
        boton("snd_op_vol_bajar", "🔉 -10 %"),
        boton("snd_op_vol_subir", "🔊 +10 %"),
        boton("snd_op_efecto", etiquetaEfecto(guildId, userId, deps)),
    ];
    if (mostrarBotonBot(guildId, { canalVozId, canalBotId }, deps)) botonesSonido.push(boton("snd_op_bot", "🤖 Que venga el bot"));
    const hijos = [
        texto(estado),
        separador(),
        texto("🔊 **Sonido**"),
        fila(...botonesSonido),
        selectorVolumen(guildId, deps),
        separador(),
        texto("📋 **Panel** (lo ven todos)\nCambiar el orden o la categoría repinta el panel de todo el canal."),
        fila(boton("snd_op_orden", ORDENES[v.orden].boton)),
    ];
    if (selector) hijos.push(selector);
    hijos.push(
        separador(),
        texto("👤 **Tuyo**"),
        fila(
            boton("snd_op_entrada", "🚪 Mi entrada"),
            boton("snd_op_salida", "🚪 Mi salida"),
            boton("snd_op_fav", "⭐ Favoritos"),
            boton("snd_op_buscar", "🔍 Buscar sonido"),
            boton("snd_op_hist", "🕘 Historial"),
        ),
        fila(boton("snd_op_oir", "👂 Escuchar"), boton("snd_op_top", "🏆 Más usados")),
        separador(),
        texto("➕ **Añadir**"),
        fila(boton("snd_op_decir", "🗣️ Decir"), boton("snd_op_youtube", "📺 YouTube"), boton("snd_op_proponer", "📁 Proponer archivo")),
    );
    return pantallaPrivada(COLOR_AZUL, ...hijos);
}

function estadoDelPanel(interaction, deps = {}) {
    const reg = deps.registro || registro;
    const canalId = canalDe(interaction);
    const regFila = canalId ? reg.delCanal(canalId) : null;
    const vista = (deps.lista || lista).normalizarVista(
        interaction.guildId,
        regFila ? { pagina: regFila.pagina, categoria: regFila.categoria, orden: regFila.orden } : VISTA_POR_DEFECTO,
    );
    if (!regFila) return { fila: null, vista, aviso: PANEL_YA_NO };
    if (regFila.modo !== "normal") return { fila: regFila, vista, aviso: MYINSTANTS_OCUPADO };
    return { fila: regFila, vista, aviso: "" };
}

function puedeControlar(interaction, deps = {}) {
    const { canalMiembro, canalBot } = canalesVoz(interaction);
    return (deps.control || control).puedeControlarVoz(esAdmin(interaction), canalMiembro, canalBot);
}

function avisoDe(interaction, deps, extra = "") {
    if (extra) return extra;
    return puedeControlar(interaction, deps) ? "" : (deps.control || control).AVISO_VOLUMEN;
}

const datosMenu = (interaction, vista, aviso) => ({
    vista,
    aviso,
    userId: interaction.user?.id ?? null,
    canalVozId: interaction.member?.voice?.channel?.id ?? interaction.member?.voice?.channelId ?? null,
    canalBotId: interaction.guild?.members?.me?.voice?.channelId ?? null,
});
const actualizarMenu = (interaction, vista, aviso, deps) =>
    interaction.update(pantallaMenu(interaction.guildId, datosMenu(interaction, vista, aviso), deps));
const editarMenu = (interaction, vista, aviso, deps) =>
    interaction.editReply({
        ...pantallaMenu(interaction.guildId, datosMenu(interaction, vista, aviso), deps),
        flags: FLAG_V2,
        attachments: [],
    });

async function repintarPanel(interaction, client, deps) {
    const canalId = canalDe(interaction);
    const regFila = canalId ? (deps.registro || registro).delCanal(canalId) : null;
    if (regFila && regFila.modo === "normal") await (deps.repintado || repintado).repintarCanal(client, interaction.guildId, canalId);
}

function fijarVolumen(guildId, pct, deps) {
    const sistema = deps.sonidos || sonidos;
    return sistema.cambiarVolumenGeneral(guildId, pct / 100 - sistema.volumenGeneral(guildId));
}

/** Abre ⚙️ Opciones en privado como respuesta V2. */
function abrir(interaction, deps = {}) {
    const { vista } = estadoDelPanel(interaction, deps);
    const aviso = puedeControlar(interaction, deps) ? "" : (deps.control || control).AVISO_VOLUMEN;
    return interaction.reply(pantallaMenu(interaction.guildId, datosMenu(interaction, vista, aviso), deps));
}

async function manejarOrden(interaction, client, deps = {}) {
    const { vista, aviso } = estadoDelPanel(interaction, deps);
    if (aviso) return actualizarMenu(interaction, vista, avisoDe(interaction, deps, aviso), deps);
    const orden = ORDENES[vista.orden].siguiente;
    const nueva = (deps.lista || lista).normalizarVista(interaction.guildId, { pagina: 0, categoria: vista.categoria, orden });
    const canalId = canalDe(interaction);
    (deps.registro || registro).guardarVista(canalId, nueva);
    const ok = await (deps.repintado || repintado).repintarCanal(client, interaction.guildId, canalId);
    return actualizarMenu(interaction, nueva, ok === false ? PANEL_YA_NO : avisoDe(interaction, deps), deps);
}

async function manejarCategoria(interaction, client, deps = {}) {
    const { vista, aviso } = estadoDelPanel(interaction, deps);
    if (aviso) return actualizarMenu(interaction, vista, avisoDe(interaction, deps, aviso), deps);
    const elegida = interaction.values?.[0];
    const categoria = !elegida || elegida === TODAS ? "" : String(elegida);
    const nueva = (deps.lista || lista).normalizarVista(interaction.guildId, { pagina: 0, categoria, orden: vista.orden });
    const canalId = canalDe(interaction);
    (deps.registro || registro).guardarVista(canalId, nueva);
    const ok = await (deps.repintado || repintado).repintarCanal(client, interaction.guildId, canalId);
    return actualizarMenu(interaction, nueva, ok === false ? PANEL_YA_NO : avisoDe(interaction, deps), deps);
}

async function manejarVolumen(interaction, client, delta, deps = {}) {
    const { vista } = estadoDelPanel(interaction, deps);
    const ctrl = deps.control || control;
    if (!puedeControlar(interaction, deps)) return actualizarMenu(interaction, vista, ctrl.AVISO_VOLUMEN, deps);
    (deps.sonidos || sonidos).cambiarVolumenGeneral(interaction.guildId, delta);
    await repintarPanel(interaction, client, deps);
    return actualizarMenu(interaction, vista, "", deps);
}

async function manejarVolumenElegido(interaction, client, deps = {}) {
    const { vista } = estadoDelPanel(interaction, deps);
    const ctrl = deps.control || control;
    if (!puedeControlar(interaction, deps)) return actualizarMenu(interaction, vista, ctrl.AVISO_VOLUMEN, deps);
    const elegido = String(interaction.values?.[0] ?? "");
    if (elegido === OTRO_VOLUMEN) return interaction.showModal(modalVolumen());
    const pct = Number(elegido);
    if (!PORCENTAJES.includes(pct)) return actualizarMenu(interaction, vista, AVISO_VALOR, deps);
    fijarVolumen(interaction.guildId, pct, deps);
    await repintarPanel(interaction, client, deps);
    return actualizarMenu(interaction, vista, "", deps);
}

/** Envía el modal de «Otro valor…»: valida el número y aplica el volumen exacto. */
async function enviarVolumen(interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const { vista } = estadoDelPanel(interaction, deps);
    const ctrl = deps.control || control;
    await interaction.deferUpdate();
    if (!puedeControlar(interaction, deps)) return editarMenu(interaction, vista, ctrl.AVISO_VOLUMEN, deps);
    const r = parsearPorcentaje(interaction.fields.getTextInputValue("valor"));
    if (!r.ok) return editarMenu(interaction, vista, r.motivo, deps);
    fijarVolumen(interaction.guildId, r.pct, deps);
    await repintarPanel(interaction, deps.client ?? interaction.client, deps);
    return editarMenu(interaction, vista, "", deps);
}

function manejarVolver(interaction, deps = {}) {
    const { vista, aviso } = estadoDelPanel(interaction, deps);
    const payload = {
        ...pantallaMenu(interaction.guildId, datosMenu(interaction, vista, avisoDe(interaction, deps, aviso)), deps),
        attachments: [],
    };
    return interaction.update(payload);
}

function bloqueoDe(interaction, deps) {
    const espera = (deps.mantenimiento || mantenimiento).mensajeSiBloquea(interaction);
    if (espera) return espera;
    const acl = (deps.guildSettings || guildSettings).isCommandAllowed(interaction, "conectar");
    return acl.ok ? null : acl.message || "⛔ Acción no permitida aquí.";
}

/** 🤖 Que venga el bot (#653): mismas reglas que /conectar; repinta el menú con el estado nuevo. */
async function manejarBot(interaction, deps = {}) {
    const guildId = interaction.guildId;
    const pres = deps.presencia || presencia;
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const canal = interaction.member?.voice?.channel ?? null;
    if (!canal) return interaction.reply(efimero(conectarVoz.NO_CANAL_BOTON));
    const actual = pres.actual(guildId);
    const sistema = deps.conectarVoz || conectarVoz;
    const revisado = sistema.revisarEntrada(canal, { guildId, userId: interaction.user?.id, presencia: pres });
    if (!revisado.ok) return interaction.reply(efimero(revisado.aviso));
    const canalBot = actual?.canalId ?? interaction.guild?.members?.me?.voice?.channelId ?? null;
    if (canalBot && String(canalBot) === String(canal.id)) return interaction.reply(efimero(AVISO_YA_ESTOY));
    if (conectando.has(guildId)) return interaction.reply(efimero(AVISO_ENTRANDO));
    conectando.add(guildId);
    try {
        await interaction.deferUpdate();
        const r = await sistema.entrar(canal, {
            minutos: sistema.MINUTOS || conectarVoz.MINUTOS,
            alAvisar: avisarDeSalida(interaction.channel),
            deps: deps.voz,
        });
        const { vista, aviso } = estadoDelPanel(interaction, deps);
        if (!r.ok) return editarMenu(interaction, vista, r.motivo || r.aviso || "No pude entrar al canal.", deps);
        return editarMenu(interaction, vista, aviso, deps);
    } finally {
        conectando.delete(guildId);
    }
}

/** Atiende botones y el selector snd_op_* del menú privado. */
async function manejar(client, interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const id = String(interaction.customId ?? "");
    if (id === "snd_op_bot") return manejarBot(interaction, deps);
    if (id === "snd_op_orden") return manejarOrden(interaction, client, deps);
    if (id === "snd_op_cat") return manejarCategoria(interaction, client, deps);
    if (id === "snd_op_vol_sel") return manejarVolumenElegido(interaction, client, deps);
    if (id === "snd_op_efecto" || id === "snd_op_efecto_sel") return efecto.manejar(interaction, deps);
    if (id === "snd_op_vol_bajar") return manejarVolumen(interaction, client, -sonidos.PASO_VOLUMEN, deps);
    if (id === "snd_op_vol_subir") return manejarVolumen(interaction, client, sonidos.PASO_VOLUMEN, deps);
    if (id === "snd_op_top") return interaction.update(ranking.pantallaRanking(interaction.guildId, interaction.user.id, deps));
    if (id === "snd_op_decir") return interaction.showModal(formularios.modalDecir(interaction.guildId, interaction.user.id, deps));
    if (id === "snd_op_youtube") return interaction.showModal(importar.modalYoutube());
    if (id === "snd_op_proponer") return interaction.showModal(formularios.modalProponer());
    if (id === "snd_op_volver") return manejarVolver(interaction, deps);
    return caducado(interaction);
}

module.exports = { barraVolumen, pantallaMenu, abrir, manejar, modalVolumen, parsearPorcentaje, enviarVolumen };
