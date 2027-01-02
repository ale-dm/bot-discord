// 🎬 Panel admin → Plex → 🎌 Bibliotecas de anime (#1363/#1369): prompt V2 con el selector de bibliotecas. Se separa
// de botones.js para no pasar de 400 líneas.
const { ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const plexFichas = require("../../systems/plexFichas");
const { responderPantallaAdmin } = require("../pantallaAdmin");
const { COLOR_ERROR, gremioDe, promptPlex, buildResultadoPlex } = require("./vistaComun");

const VOLVER_TROFEOS = { volverId: "paneladmin_plex_trofeos", volverEtiqueta: "◀ Trofeos" };

async function accionAnime(interaction, id, guildId) {
    let libs;
    try {
        libs = (await plexFichas.bibliotecas(guildId)).filter((l) => l.tipo === "movie" || l.tipo === "show");
    } catch (e) {
        await responderPantallaAdmin(
            interaction,
            () =>
                buildResultadoPlex({
                    titulo: "❌ No se pudo consultar Tautulli",
                    detalle: e.message,
                    color: COLOR_ERROR,
                    gremio: gremioDe(interaction),
                    ...VOLVER_TROFEOS,
                }),
            { edicion: true },
        );
        return true;
    }
    const cfg = plexFichas.configAnime(guildId);
    const opciones = [
        {
            label: "🤖 Automático",
            description: "Las que tienen «anime» en el nombre y el género Anime",
            value: "auto",
            default: cfg.auto,
        },
        ...libs.slice(0, 24).map((l) => ({
            label: l.nombre.slice(0, 100) || l.id,
            description: `${l.tipo === "movie" ? "Películas" : "Series"} · ${l.items.toLocaleString("es")}`,
            value: l.id,
            default: !cfg.auto && cfg.ids.has(l.id),
        })),
    ];
    const menu = new StringSelectMenuBuilder()
        .setCustomId("paneladmin_plex_anime_select")
        .setPlaceholder("Bibliotecas que son anime")
        .setMinValues(1)
        .setMaxValues(opciones.length)
        .addOptions(opciones);
    await interaction.reply(
        promptPlex({
            texto:
                "¿Qué bibliotecas son de anime (series y películas)? Con 🤖 Automático, las que tienen «anime» en el nombre." +
                (libs.length > 24
                    ? `\n⚠️ Solo caben 24 de tus ${libs.length} bibliotecas en el menú; las demás no se pueden marcar desde aquí.`
                    : ""),
            control: new ActionRowBuilder().addComponents(menu),
            ...VOLVER_TROFEOS,
            gremio: gremioDe(interaction),
        }),
    );
    return true;
}

module.exports = { accionAnime };
