// ⚙️ Opciones de /sonidos, en privado (#829): un menú que se actualiza en su sitio, con lo personal en «Para ti», lo que
// cambia cómo suena y las formas de añadir. El panel público solo se toca al cambiar el orden o la categoría.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const entrada = require("../systems/sonidos/entrada");
const { ORDENES, TODAS } = require("./sonidos");
const { pantallaEntrada, pantallaEscuchar, vistaEscuchar } = require("./sonidosExtras");
const favoritos = require("./sonidosFavoritos");
const sonidoPaneles = require("./sonidoPaneles");
const { esAdmin, canalesVoz } = require("../core/permisos");
const control = require("../systems/sonidos/control");

const DEFECTO = { pagina: 0, categoria: "", orden: "nombre" };
const CADUCADO = "Este menú ha caducado, ábrelo de nuevo desde ⚙️ Opciones";
const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const caducado = (interaction) => interaction.reply({ content: CADUCADO, flags: MessageFlags.Ephemeral });
const fila = (...botones) => new ActionRowBuilder().addComponents(...botones);
const volver = () => fila(boton("sonido_menu_volver", "↩️ Volver", ButtonStyle.Primary));
const vistaValida = (vista = {}) => ({
    pagina: Math.max(0, Number(vista.pagina) || 0),
    categoria: vista.categoria || "",
    orden: Object.hasOwn(ORDENES, vista.orden) ? vista.orden : "nombre",
});
const canalDe = (interaction) => interaction.channelId ?? interaction.channel?.id;

/** El menú privado de Opciones. `vista` decide la etiqueta del orden y la categoría marcada. */
function pantallaOpciones(guildId, vista = {}, { aviso = "" } = {}) {
    const v = vistaValida(vista);
    const siguiente = ORDENES[v.orden].siguiente;
    const categorias = ajustes.categorias(guildId).slice(0, 23);
    const volumen = Math.round(sonidos.volumenGeneral(guildId) * 100);
    const estado = `Orden: **${ORDENES[v.orden].texto}** · Volumen: **${volumen} %**${v.categoria ? ` · Categoría: **${v.categoria}**` : ""}`;
    const filas = [
        fila(
            boton("sonido_menu_entrada", "🚪 Mi entrada", ButtonStyle.Primary),
            boton("sonido_menu_fav", "⭐ Mis favoritos"),
            boton("sonido_menu_oir", "👂 Escuchar en privado"),
            boton("sonido_menu_ranking", "🏆 Más usados"),
        ),
        fila(
            boton("sonido_menu_vol_bajar", "🔉 -10 %"),
            boton("sonido_menu_vol_subir", "🔊 +10 %"),
            boton("sonido_menu_orden", ORDENES[siguiente].boton),
        ),
    ];
    if (categorias.length) filas.push(fila(menuCategorias(v.categoria, categorias)));
    filas.push(
        fila(
            boton("sonido_menu_decir", "🗣️ Decir"),
            boton("sonido_menu_youtube", "📺 YouTube"),
            boton("sonido_menu_proponer", "📁 Proponer archivo"),
        ),
    );
    return { content: `${aviso}⚙️ **Opciones de sonidos**\n${estado}`, components: filas };
}

function menuCategorias(actual, categorias) {
    const valor = actual || TODAS;
    return new StringSelectMenuBuilder()
        .setCustomId("sonido_menu_categoria")
        .setPlaceholder("Categoría")
        .addOptions(
            [
                { label: "Todas", value: TODAS },
                ...categorias.map((c) => ({ label: c, value: c })),
                { label: ajustes.SIN_CATEGORIA, value: ajustes.SIN_CATEGORIA },
            ].map((o) => ({ ...o, default: o.value === valor })),
        );
}

/** El ranking, en el embed del mensaje privado (el content tiene un tope de 2000 caracteres). */
function pantallaRanking(guildId, userId) {
    const embed = new EmbedBuilder()
        .setTitle("🏆 Más usados")
        .setColor(0xf1c40f)
        .setDescription(ajustes.textoRankingCompleto(guildId, userId));
    return { content: "", embeds: [embed], components: [volver()] };
}

const abrir = (interaction, vista) => interaction.reply({ ...pantallaOpciones(interaction.guildId, vista), flags: MessageFlags.Ephemeral });
const pantallaEntradaMenu = (guildId, member, pagina = 0) =>
    pantallaEntrada(guildId, member, pagina, { prefijo: "sonido_menu_entrada", volver: true });
const pantallaOirMenu = (guildId, member, pagina = 0) =>
    pantallaEscuchar(guildId, member, pagina, { prefijo: "sonido_menu_oir", volver: true });
const pantallaFavMenu = (guildId, userId, opciones = {}) =>
    favoritos.pantallaFavoritos(guildId, userId, { prefijo: "sonido_menu_fav", volver: true, ...opciones });

async function vistaDelCanal(client, interaction) {
    const canalId = canalDe(interaction);
    return canalId ? sonidoPaneles.vistaDe(client, canalId) : null;
}

async function avisoDeRepintar(client, canalId) {
    return (await sonidoPaneles.esPanelMyInstants(client, canalId))
        ? "Alguien está buscando en MyInstants; prueba en un momento."
        : "No pude repintar el panel; inténtalo otra vez.";
}

async function manejarOrden(client, interaction) {
    const canalId = canalDe(interaction);
    const v = await vistaDelCanal(client, interaction);
    if (!v)
        return interaction.update(
            pantallaOpciones(interaction.guildId, DEFECTO, { aviso: "El panel de /sonidos de este canal ya no está. Vuelve a abrirlo.\n" }),
        );
    const nueva = { pagina: 0, categoria: v.categoria, orden: ORDENES[v.orden].siguiente };
    const ok = await sonidoPaneles.repintar(client, interaction.guildId, canalId, nueva);
    const aviso = ok ? "" : `${await avisoDeRepintar(client, canalId)}\n`;
    return interaction.update(pantallaOpciones(interaction.guildId, ok ? nueva : v, { aviso }));
}

async function manejarCategoria(client, interaction) {
    const canalId = canalDe(interaction);
    const v = await vistaDelCanal(client, interaction);
    if (!v)
        return interaction.update(
            pantallaOpciones(interaction.guildId, DEFECTO, { aviso: "El panel de /sonidos de este canal ya no está. Vuelve a abrirlo.\n" }),
        );
    const elegida = interaction.values?.[0] ?? TODAS;
    const nueva = { pagina: 0, categoria: elegida === TODAS ? "" : elegida, orden: v.orden };
    const ok = await sonidoPaneles.repintar(client, interaction.guildId, canalId, nueva);
    const aviso = ok ? "" : `${await avisoDeRepintar(client, canalId)}\n`;
    return interaction.update(pantallaOpciones(interaction.guildId, ok ? nueva : v, { aviso }));
}

async function manejarVolumen(client, interaction, delta) {
    const v = (await vistaDelCanal(client, interaction)) ?? DEFECTO;
    const { canalMiembro, canalBot } = canalesVoz(interaction);
    if (!control.puedeControlarVoz(esAdmin(interaction), canalMiembro, canalBot)) {
        return interaction.update(pantallaOpciones(interaction.guildId, v, { aviso: `${control.AVISO_VOLUMEN}\n` }));
    }
    sonidos.cambiarVolumenGeneral(interaction.guildId, delta);
    return interaction.update(pantallaOpciones(interaction.guildId, v));
}

function manejarEntrada(interaction) {
    const { customId: id, guildId, member } = interaction;
    if (id === "sonido_menu_entrada") return interaction.update(pantallaEntradaMenu(guildId, member));
    const pagina = /^sonido_menu_entrada_p_(\d+)$/.exec(id);
    if (pagina) return interaction.update(pantallaEntradaMenu(guildId, member, Number(pagina[1])));
    if (id === "sonido_menu_entrada_quitar") entrada.quitar(guildId, member.id);
    else if (id !== "sonido_menu_entrada_select") return undefined;
    else {
        const sonido = sonidos.obtener(guildId, interaction.values?.[0]);
        if (sonido && ajustes.puedeUsar(sonido.id, member).ok) entrada.elegir(guildId, member.id, sonido.id);
    }
    return interaction.update(pantallaEntradaMenu(guildId, member));
}

function manejarOir(interaction) {
    const { customId: id, guildId, member } = interaction;
    if (id === "sonido_menu_oir") return interaction.update(pantallaOirMenu(guildId, member));
    const pagina = /^sonido_menu_oir_p_(\d+)$/.exec(id);
    if (pagina) return interaction.update(pantallaOirMenu(guildId, member, Number(pagina[1])));
    if (id !== "sonido_menu_oir_select") return undefined;
    const sonido = sonidos.obtener(guildId, interaction.values?.[0]);
    if (!sonido || !ajustes.puedeUsar(sonido.id, member).ok) {
        return interaction.update({ content: "🔒 Ese sonido ya no existe o no lo puedes usar.", components: [volver()] });
    }
    const vista = vistaEscuchar(sonido, { volver: true });
    return interaction.update(vista ?? { content: "❌ No pude adjuntar ese sonido.", components: [volver()] });
}

/** Los botones y menús del mensaje privado. Si el id no es de aquí, avisa de que el menú ha caducado. */
async function manejar(client, interaction, deps = {}) {
    const id = interaction.customId;
    if (id === "sonido_menu_orden") return manejarOrden(client, interaction);
    if (id === "sonido_menu_categoria") return manejarCategoria(client, interaction);
    if (id === "sonido_menu_vol_bajar") return manejarVolumen(client, interaction, -sonidos.PASO_VOLUMEN);
    if (id === "sonido_menu_vol_subir") return manejarVolumen(client, interaction, sonidos.PASO_VOLUMEN);
    if (id === "sonido_menu_volver") {
        const vista = (await vistaDelCanal(client, interaction)) ?? DEFECTO;
        return interaction.update(pantallaOpciones(interaction.guildId, vista));
    }
    if (id === "sonido_menu_ranking") return interaction.update(pantallaRanking(interaction.guildId, interaction.user.id));
    if (id === "sonido_menu_entrada" || id.startsWith("sonido_menu_entrada_")) {
        return manejarEntrada(interaction) ?? caducado(interaction);
    }
    if (id === "sonido_menu_oir" || id.startsWith("sonido_menu_oir_")) return manejarOir(interaction) ?? caducado(interaction);
    if (id === "sonido_menu_fav") return interaction.update(pantallaFavMenu(interaction.guildId, interaction.user.id));
    if (id.startsWith("sonido_menu_fav_")) {
        return favoritos.manejarCon(interaction, { prefijo: "sonido_menu_fav", volver: true }, deps) ?? caducado(interaction);
    }
    return caducado(interaction);
}

module.exports = { abrir, manejar, pantallaOpciones, pantallaRanking };
