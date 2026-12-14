// 🔎 MyInstants en el propio panel de sonidos: los resultados son botones que suenan sin guardarse. El archivo de cada
// sonido viaja en el customId, así que los botones siguen valiendo tras un reinicio (también los de ⭐ Mis favoritos).
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
} = require("discord.js");
const myinstants = require("../services/myinstants");
const directo = require("../systems/sonidos/directo");
const ultimo = require("./sonidoUltimo");
const { premiarSonido } = require("./sonidoXp");
const { trozos } = require("./filas");
const { esAdmin } = require("../core/permisos");
const { efimero } = require("../discord/respuestas");

const TITULO = "🔎 MyInstants";
const PLAY = /^sonido_mi_(p|f)\|(.+)$/;
// Hasta 20 caben sin flechas; con más, se enseñan de 15 en 15 y la cuarta fila es para ◀ ▶.
const SIN_FLECHAS = 20;
const POR_PAGINA = 15;
// Con 40 letras, el customId de ◀ ▶ (página, vista del panel y búsqueda) cabe en los 100 de Discord.
const MAX_CONSULTA = 40;
/** Cuántos resultados hay que pedir para pintar esa página y saber si hay otra. */
const hacenFalta = (pagina) => Math.max(SIN_FLECHAS, (pagina + 1) * POR_PAGINA) + 1;

const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const filasDeSonidos = (lista, prefijo) =>
    trozos(lista.map((s) => boton(`${prefijo}|${s.archivo}`, `🔊 ${s.nombre}`.slice(0, 80)))).map((g) =>
        new ActionRowBuilder().addComponents(...g),
    );

/** El panel con resultados de MyInstants. `estado` es la vista del panel a la que vuelve ↩️. */
function pantallaResultados(estado, resultados, titulo, { pagina = 0, consulta = "" } = {}) {
    const paginado = resultados.length > SIN_FLECHAS;
    const n = paginado ? Math.min(Math.max(pagina, 0), Math.ceil(resultados.length / POR_PAGINA) - 1) : 0;
    const visibles = paginado ? resultados.slice(n * POR_PAGINA, (n + 1) * POR_PAGINA) : resultados;
    const flechas = [];
    if (paginado) {
        const flecha = (destino, texto, apagada) => boton(`sonido_mi_pag|${destino}|${estado}|${consulta}`, texto).setDisabled(apagada);
        flechas.push(
            new ActionRowBuilder().addComponents(
                flecha(n - 1, "◀ Anterior", n === 0),
                flecha(n + 1, "Siguiente ▶", resultados.length <= (n + 1) * POR_PAGINA),
            ),
        );
    }
    const texto = resultados.length
        ? `**${titulo}**${paginado ? ` · página ${n + 1}` : ""}\nPulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐.`
        : `**${titulo}**\nNo hay ningún sonido. Prueba con 🔎 Buscar.`;
    const embed = new EmbedBuilder().setTitle(TITULO).setColor(0xe67e22).setDescription(texto);
    const controles = new ActionRowBuilder().addComponents(
        boton(`sonido_fila|normal|${estado}`, "↩️ Volver", ButtonStyle.Primary),
        boton(`sonido_mi_buscar|${estado}`, "🔎 Buscar"),
        boton(`sonido_mi_pop|${estado}`, "🔥 Populares"),
        boton("sonido_mi_guardar", "⭐ Guardar último"),
        boton("sonido_parar", "⏹️ Parar"),
    );
    return { content: "", embeds: [embed], components: [...filasDeSonidos(visibles, "sonido_mi_p"), ...flechas, controles] };
}

const modalBuscar = (estado) =>
    new ModalBuilder()
        .setCustomId(`sonido_modal_mi|${estado}`)
        .setTitle("🔎 Buscar en MyInstants")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Qué buscas")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("consulta")
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(MAX_CONSULTA)
                        .setRequired(true),
                ),
        );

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
                premiarSonido(interaction);
            },
        },
    );
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** Pinta una página de los populares o, con `consulta`, de una búsqueda: cambia el propio panel. */
async function mostrar(interaction, estado, { consulta = "", pagina = 0 }, deps) {
    await interaction.deferUpdate();
    const cuantos = hacenFalta(pagina);
    const r = consulta
        ? await (deps.buscar || myinstants.buscar)(consulta, cuantos)
        : await (deps.populares || myinstants.populares)(cuantos);
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
    const titulo = consulta ? `Resultados de «${consulta}»` : "🔥 Populares en España";
    return interaction.editReply(pantallaResultados(estado, r.resultados, titulo, { pagina, consulta }));
}

/** ◀ ▶: `sonido_mi_pag|página|p|categoría|orden|búsqueda` (la búsqueda va al final porque puede llevar «|»). */
function cambiarPagina(interaction, [pagina, p, categoria, orden, ...consulta], deps) {
    const estado = `${p}|${categoria}|${orden}`;
    return mostrar(interaction, estado, { pagina: Number(pagina) || 0, consulta: consulta.join("|") }, deps);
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
    if (accion === "sonido_mi_abrir" || accion === "sonido_mi_pop") return mostrar(interaction, argumento, {}, deps);
    if (accion === "sonido_mi_pag") return cambiarPagina(interaction, resto, deps);
    if (accion === "sonido_mi_buscar") return interaction.showModal(modalBuscar(argumento));
    if (accion === "sonido_modal_mi") {
        const consulta = interaction.fields.getTextInputValue("consulta").trim();
        return mostrar(interaction, argumento, { consulta }, deps);
    }
    if (accion === "sonido_mi_guardar") return guardarUltimo(interaction);
}

module.exports = { TITULO, manejar, pantallaResultados };
