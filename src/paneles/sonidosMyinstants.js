// 🔎 MyInstants en el propio panel de sonidos: los resultados son botones que suenan sin guardarse. El archivo de cada
// sonido viaja en el customId, así que los botones siguen valiendo tras un reinicio (también los de ⭐ Mis favoritos).
// El panel vuelve solo al normal a los 3 minutos sin pulsaciones (#830) y quien busca manda mientras dura.
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
    escapeMarkdown,
} = require("discord.js");
const myinstants = require("../services/myinstants");
const directo = require("../systems/sonidos/directo");
const registro = require("../systems/sonidos/panelesVivos");
const { pantallaSonidos, leerVista } = require("./sonidos");
const { createLogger } = require("../core/logger");
const ultimo = require("./sonidoUltimo");
const { premiarSonido } = require("./sonidoXp");
const { trozos } = require("./filas");
const { esAdmin } = require("../core/permisos");
const { efimero } = require("../discord/respuestas");

const log = createLogger("Sonidos");
const TITULO = "🔎 MyInstants";
const VUELTA_MS = 3 * 60 * 1000;
const MAX_TITULO = 256;
const esPanel = (titulo) => String(titulo ?? "").startsWith(TITULO);
const PLAY = /^sonido_mi_(p|f)\|(.+)$/;
// Hasta 20 caben de una vez; con más, el último hueco es el botón que pasa de página (y al final vuelve a la primera).
const CABEN = 20;
const POR_PAGINA = CABEN - 1;
// Con 40 letras, el customId del botón de página (página, vista del panel y búsqueda) cabe en los 100 de Discord.
const MAX_CONSULTA = 40;
const DESAPARECIDO = new Set([10003, 10008]);
const modos = new Map(); // mensajeId -> { client, guildId, canalId, mensajeId, vista, temporizador }
const enCurso = new Set(); // guildId|archivo: una sola descarga aunque pulsen varias personas
/** Cuántos resultados hay que pedir para pintar esa página y saber si hay otra. */
const hacenFalta = (pagina) => Math.max(CABEN, (pagina + 1) * POR_PAGINA) + 1;

const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const botonesDeSonidos = (lista, prefijo) => lista.map((s) => boton(`${prefijo}|${s.archivo}`, `🔊 ${s.nombre}`.slice(0, 80)));
const enFilas = (botones) => trozos(botones).map((g) => new ActionRowBuilder().addComponents(...g));

/** Recorta y escapa un texto para el título del embed, sin dejar menciones. */
const recortar = (texto, max) => {
    const limpio = String(texto ?? "").trim();
    return limpio.length > max ? `${limpio.slice(0, max - 1)}…` : limpio;
};
const paraTitulo = (texto, max) => recortar(escapeMarkdown(texto).replace(/@/g, "@\u200b"), max);
const tituloDe = (consulta, quien) => {
    const busqueda = paraTitulo(consulta || "populares", 100);
    const persona = paraTitulo(quien || "alguien", 100);
    return recortar(`${TITULO} · «${busqueda}» · busca ${persona}`, MAX_TITULO);
};
const nombreDe = (interaction) =>
    interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "alguien";
const estadoDe = (texto = "") => {
    const [p, categoria = "", orden = "nombre"] = String(texto).split("|");
    return { pagina: Number(p) || 0, categoria, orden };
};

/** El panel con resultados de MyInstants. `estado` es la vista del panel a la que vuelve ↩️. */
function pantallaResultados(estado, resultados, titulo, { pagina = 0, consulta = "", quien = "alguien" } = {}) {
    const paginado = resultados.length > CABEN;
    const n = paginado ? Math.min(Math.max(pagina, 0), Math.ceil(resultados.length / POR_PAGINA) - 1) : 0;
    const visibles = paginado ? resultados.slice(n * POR_PAGINA, (n + 1) * POR_PAGINA) : resultados;
    const botones = botonesDeSonidos(visibles, "sonido_mi_p");
    if (paginado) {
        const siguiente = resultados.length > (n + 1) * POR_PAGINA ? n + 1 : 0;
        botones.push(boton(`sonido_mi_pag|${siguiente}|${estado}|${consulta}`, `Página ${n + 1} ▸`, ButtonStyle.Primary));
    }
    const texto = resultados.length
        ? `**${titulo}**\nPulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐.`
        : `**${titulo}**\nNo hay ningún sonido. Prueba con 🔎 Buscar.`;
    const embed = new EmbedBuilder().setTitle(tituloDe(consulta, quien)).setColor(0xe67e22).setDescription(texto);
    const controles = new ActionRowBuilder().addComponents(
        boton(`sonido_mi_volver|${estado}`, "↩️ Volver", ButtonStyle.Primary),
        boton(`sonido_mi_buscar|${estado}`, "🔎 Buscar"),
        boton(`sonido_mi_pop|${estado}`, "🔥 Populares"),
        boton("sonido_mi_guardar", "⭐ Guardar último"),
        boton("sonido_parar", "⏹️ Parar"),
    );
    return { content: "", embeds: [embed], components: [...enFilas(botones), controles], allowedMentions: { parse: [] } };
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

const etiqueta = (interaction) => interaction.component?.label?.replace(/^🔊 /, "") || "Sonido";

function cancelar(mensajeId) {
    const modo = modos.get(mensajeId);
    if (modo?.temporizador) clearTimeout(modo.temporizador);
    modos.delete(mensajeId);
}

/** Arma (o reinicia) la vuelta automática del panel que está enseñando MyInstants. */
function reiniciar(client, interaction, forzar = false) {
    const mensaje = interaction.message;
    if (!mensaje?.id) return null;
    if (!forzar && !esPanel(mensaje.embeds?.[0]?.title)) return null;
    cancelar(mensaje.id);
    const modo = {
        client: client ?? interaction.client,
        guildId: interaction.guildId,
        canalId: interaction.channelId ?? interaction.channel?.id,
        mensajeId: mensaje.id,
        vista: leerVista(mensaje.components),
    };
    modo.temporizador = setTimeout(() => volverPorTiempo(modo), VUELTA_MS);
    modo.temporizador.unref?.();
    modos.set(mensaje.id, modo);
    return modo;
}

async function volverPorTiempo(modo) {
    modos.delete(modo.mensajeId);
    const fila = registro.delCanal(modo.canalId);
    if (!fila || String(fila.mensajeId) !== String(modo.mensajeId) || !modo.client) return;
    try {
        const canal = await modo.client.channels.fetch(modo.canalId);
        const mensaje = await canal.messages.fetch(modo.mensajeId);
        if (!esPanel(mensaje.embeds?.[0]?.title)) return;
        await mensaje.edit(pantallaSonidos(modo.guildId, modo.vista.pagina, modo.vista));
    } catch (e) {
        if (DESAPARECIDO.has(e.code)) registro.olvidar(modo.canalId);
        else log.debug(`No pude volver del panel de MyInstants de ${modo.canalId}: ${e.message}`);
    }
}

/** ↩️ Volver: cancela la vuelta automática y pinta el panel normal en el mismo mensaje. */
function volver(interaction, estado) {
    cancelar(interaction.message?.id);
    const vista = estadoDe(estado);
    return interaction.update(pantallaSonidos(interaction.guildId, vista.pagina, vista));
}

/** Cierra el aviso privado de descarga: lo borra o lo cambia por un texto. */
function cerrarAviso(interaction, aviso, texto) {
    if (!aviso) return;
    Promise.resolve(aviso)
        .then((mensaje) => {
            // Sin mensaje de aviso (su followUp falló) no hay nada que editar ni borrar: un fallo se dice con uno nuevo.
            if (!mensaje) return texto ? interaction.followUp?.(efimero(texto)) : null;
            return texto ? interaction.editReply?.({ content: texto, message: mensaje }) : interaction.deleteReply?.(mensaje);
        })
        .catch(() => {});
}

/** El aviso privado «Descargando…». No se espera: la descarga empieza sin aguardar a que el aviso llegue (#864). */
function avisarDescarga(interaction) {
    return Promise.resolve(interaction.followUp({ ...efimero("⏳ Descargando…"), fetchReply: true })).catch(() => null);
}

/** Dice un fallo en privado: editando el aviso si lo hubo y, si no, con un mensaje nuevo. */
function decirFallo(interaction, aviso, texto) {
    if (aviso) return cerrarAviso(interaction, aviso, texto);
    return Promise.resolve(interaction.followUp(efimero(texto))).catch(() => {});
}

/** Pulsar un sonido de MyInstants (en el panel o en favoritos). */
async function pulsar(interaction, archivo, deps) {
    const motivo = directo.motivoNoPuede(interaction.guildId, interaction.member, { admin: esAdmin(interaction) });
    if (motivo) return interaction.reply(efimero(`🔒 ${motivo}`));
    const clave = `${interaction.guildId}|${archivo}`;
    if (enCurso.has(clave)) return interaction.reply(efimero("⏳ Ya se está descargando"));
    enCurso.add(clave);
    let aviso = null;
    try {
        await interaction.deferUpdate();
        // En caché suena sin avisar ni esperar nada más; solo si hay que descargar se avisa, sin esperar al aviso.
        if (!directo.enCache(archivo)) aviso = avisarDescarga(interaction);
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
                    cerrarAviso(interaction, aviso);
                    premiarSonido(interaction);
                },
            },
        );
        dejaDeSonar?.();
        if (!r.ok) decirFallo(interaction, aviso, `❌ ${r.motivo}`);
    } catch (e) {
        log.warn(`No pude soltar ${archivo} en ${interaction.guildId}: ${e.message}`);
        decirFallo(interaction, aviso, "❌ No pude descargar ese sonido.");
    } finally {
        enCurso.delete(clave);
    }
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
    return interaction.editReply(pantallaResultados(estado, r.resultados, titulo, { pagina, consulta, quien: nombreDe(interaction) }));
}

/** Página siguiente: `sonido_mi_pag|página|p|categoría|orden|búsqueda` (la búsqueda va al final porque puede llevar «|»). */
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
    const [accion, ...resto] = id.split("|");
    const argumento = resto.join("|");
    const client = deps.client ?? interaction.client;
    if (accion === "sonido_mi_volver") return volver(interaction, argumento);
    if (play) {
        reiniciar(client, interaction);
        return pulsar(interaction, play[2], deps);
    }
    if (accion === "sonido_mi_abrir" || accion === "sonido_mi_pop") {
        reiniciar(client, interaction, accion === "sonido_mi_abrir");
        return mostrar(interaction, argumento, {}, deps);
    }
    if (accion === "sonido_mi_pag") {
        reiniciar(client, interaction);
        return cambiarPagina(interaction, resto, deps);
    }
    if (accion === "sonido_mi_buscar") {
        reiniciar(client, interaction);
        return interaction.showModal(modalBuscar(argumento));
    }
    if (accion === "sonido_modal_mi") {
        reiniciar(client, interaction);
        const consulta = interaction.fields.getTextInputValue("consulta").trim();
        return mostrar(interaction, argumento, { consulta }, deps);
    }
    if (accion === "sonido_mi_guardar") {
        reiniciar(client, interaction);
        return guardarUltimo(interaction);
    }
}

/** Solo para tests: cancela temporizadores y limpia el estado en memoria. */
function _reiniciar() {
    for (const modo of modos.values()) clearTimeout(modo.temporizador);
    modos.clear();
    enCurso.clear();
}

module.exports = { TITULO, VUELTA_MS, manejar, pantallaResultados, reiniciar, cancelar, _reiniciar };
