// 🔎 MyInstants en el propio panel de sonidos (los resultados son botones que suenan sin guardarse) y ⭐ Mis favoritos, en
// privado. El archivo de cada sonido viaja en el customId, así que los botones siguen valiendo tras un reinicio.
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
    MessageFlags,
} = require("discord.js");
const myinstants = require("../services/myinstants");
const directo = require("../systems/sonidos/directo");
const importar = require("../systems/sonidos/importar");
const ultimo = require("./sonidoUltimo");
const { trozos } = require("./filas");
const { vistaPrevia } = require("./sonidosImportar");
const { esAdmin } = require("../core/permisos");
const { efimero } = require("../discord/respuestas");

const TITULO = "🔎 MyInstants";
const PLAY = /^sonido_mi_(p|f)\|(.+)$/;

const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const filasDeSonidos = (lista, prefijo) =>
    trozos(lista.map((s) => boton(`${prefijo}|${s.archivo}`, `🔊 ${s.nombre}`.slice(0, 80)))).map((g) =>
        new ActionRowBuilder().addComponents(...g),
    );

/** El panel con resultados de MyInstants. `estado` es la vista del panel a la que vuelve ↩️. */
function pantallaResultados(estado, resultados, titulo) {
    const texto = resultados.length
        ? `**${titulo}**\nPulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐.`
        : `**${titulo}**\nNo hay ningún sonido. Prueba con 🔎 Buscar.`;
    const embed = new EmbedBuilder().setTitle(TITULO).setColor(0xe67e22).setDescription(texto);
    const controles = new ActionRowBuilder().addComponents(
        boton(`sonido_fila|normal|${estado}`, "↩️ Volver", ButtonStyle.Primary),
        boton(`sonido_mi_buscar|${estado}`, "🔎 Buscar"),
        boton(`sonido_mi_pop|${estado}`, "🔥 Populares"),
        boton("sonido_mi_guardar", "⭐ Guardar último"),
        boton("sonido_parar", "⏹️ Parar"),
    );
    return { content: "", embeds: [embed], components: [...filasDeSonidos(resultados.slice(0, 20), "sonido_mi_p"), controles] };
}

const modalBuscar = (estado) =>
    new ModalBuilder()
        .setCustomId(`sonido_modal_mi|${estado}`)
        .setTitle("🔎 Buscar en MyInstants")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Qué buscas")
                .setTextInputComponent(
                    new TextInputBuilder().setCustomId("consulta").setStyle(TextInputStyle.Short).setMaxLength(50).setRequired(true),
                ),
        );

/** El mensaje privado de ⭐ Mis favoritos. */
function pantallaFavoritos(userId, aviso = "") {
    const lista = directo.favoritos(userId);
    const content = lista.length
        ? `${aviso}⭐ **Tus favoritos**: pulsa uno y suena en tu canal.`
        : `${aviso}⭐ Todavía no tienes favoritos. Suelta uno desde 🔎 MyInstants y pulsa «⭐ Guardar último».`;
    const filas = filasDeSonidos(lista, "sonido_mi_f");
    if (lista.length) {
        const acciones = [boton("sonido_mi_menu|quitar", "🗑️ Quitar uno"), boton("sonido_mi_menu|panel", "📥 Llevar al panel")];
        filas.push(new ActionRowBuilder().addComponents(...acciones));
    }
    return { content, components: filas };
}

/** El menú para elegir a cuál se le hace algo (quitarlo o llevarlo al panel del servidor). */
function pantallaElegir(userId, accion) {
    const lista = directo.favoritos(userId);
    if (!lista.length) return pantallaFavoritos(userId);
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`sonido_mi_elegir|${accion}`)
        .setPlaceholder(accion === "quitar" ? "Cuál quito" : "Cuál llevo al panel")
        .addOptions(lista.map((f) => ({ label: f.nombre.slice(0, 100), value: f.archivo })));
    const volver = new ActionRowBuilder().addComponents(boton("sonido_mi_volverfavs", "↩️ Volver"));
    return { content: "⭐ Elige uno.", components: [new ActionRowBuilder().addComponents(menu), volver] };
}

const etiqueta = (interaction) => interaction.component?.label?.replace(/^🔊 /, "") || interaction.message?.embeds?.[0]?.title || "Sonido";

/** Pulsar un sonido de MyInstants (en el panel o en favoritos). */
async function pulsar(interaction, archivo, deps) {
    const motivo = directo.motivoNoPuede(interaction.guildId, interaction.member, { admin: esAdmin(interaction) });
    if (motivo) return interaction.reply(efimero(`🔒 ${motivo}`));
    await interaction.deferUpdate();
    const nombre = etiqueta(interaction);
    let dejaDeSonar = null;
    const canal = interaction.member?.voice?.channel ?? null;
    const r = await directo.soltar(
        interaction.guildId,
        canal,
        { archivo, nombre, userId: interaction.user.id },
        {
            ...deps,
            alEmpezar: () => {
                dejaDeSonar = ultimo.anunciar(interaction, { id: `mi:${archivo}`, nombre });
            },
        },
    );
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** 🔎 abrir, 🔥 populares y el formulario de buscar: cambian el propio panel. */
async function mostrar(interaction, estado, pedir, titulo) {
    await interaction.deferUpdate();
    const r = await pedir();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
    return interaction.editReply(pantallaResultados(estado, r.resultados, titulo));
}

/** Elegir en el menú de favoritos: quitarlo, o prepararlo para el panel del servidor con su vista previa. */
async function sobreFavorito(interaction, accion, deps) {
    const archivo = interaction.values[0];
    const favorito = directo.favoritos(interaction.user.id).find((f) => f.archivo === archivo);
    if (!favorito) return interaction.update(pantallaFavoritos(interaction.user.id));
    if (accion === "quitar") {
        directo.quitarFavorito(interaction.user.id, archivo);
        return interaction.update(pantallaFavoritos(interaction.user.id, `🗑️ Quitado **${favorito.nombre}**.\n`));
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const listo = await directo.preparar(archivo, deps);
    if (!listo.ok) return interaction.editReply(`❌ ${listo.motivo}`);
    const datos = require("fs").readFileSync(listo.ruta);
    return interaction.editReply(vistaPrevia(interaction, importar.acortar(favorito.nombre), datos));
}

function guardarUltimo(interaction) {
    const r = directo.guardarUltimo(interaction.user.id);
    return interaction.reply(efimero(r.ok ? `⭐ **${r.nombre}** guardado en tus favoritos (⚙️ Opciones → ⭐ Mis favoritos).` : r.motivo));
}

/** Los `sonido_mi_*` y el formulario `sonido_modal_mi|…`. `deps` es para los tests. */
function manejar(interaction, deps = {}) {
    const id = interaction.customId;
    const play = PLAY.exec(id);
    if (play) return pulsar(interaction, play[2], deps);
    const [accion, ...resto] = id.split("|");
    const argumento = resto.join("|");
    const populares = () => (deps.populares || myinstants.populares)();
    if (accion === "sonido_mi_abrir" || accion === "sonido_mi_pop")
        return mostrar(interaction, argumento, populares, "🔥 Populares en España");
    if (accion === "sonido_mi_buscar") return interaction.showModal(modalBuscar(argumento));
    if (accion === "sonido_modal_mi") {
        const consulta = interaction.fields.getTextInputValue("consulta");
        return mostrar(interaction, argumento, () => (deps.buscar || myinstants.buscar)(consulta), `Resultados de «${consulta}»`);
    }
    if (accion === "sonido_mi_guardar") return guardarUltimo(interaction);
    if (accion === "sonido_mi_favs") return interaction.reply({ ...pantallaFavoritos(interaction.user.id), flags: MessageFlags.Ephemeral });
    if (accion === "sonido_mi_volverfavs") return interaction.update(pantallaFavoritos(interaction.user.id));
    if (accion === "sonido_mi_menu") return interaction.update(pantallaElegir(interaction.user.id, argumento));
    if (accion === "sonido_mi_elegir") return sobreFavorito(interaction, argumento, deps);
}

module.exports = { TITULO, manejar, pantallaResultados, pantallaFavoritos };
