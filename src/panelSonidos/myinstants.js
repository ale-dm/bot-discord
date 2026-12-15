// 🔎 MyInstants en el panel nuevo en Components V2 (#859): resultados, búsqueda, paginación, vuelta a los 3 minutos y aviso de descarga.
const { ButtonStyle, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const servicio = require("../services/myinstants");
const directo = require("../systems/sonidos/directo");
const sonando = require("../systems/sonidos/sonando");
const { esAdmin } = require("../core/permisos");
const { efimero } = require("../discord/respuestas");
const { createLogger } = require("../core/logger");
const registro = require("./registro");
const repintado = require("./repintado");
const { pantallaPanel } = require("./panel");
const { premiarSonido } = require("./premiar");
const { COLOR_NARANJA, PANEL_ANTIGUO } = require("./constantes");
const { FLAG_V2, SIN_MENCIONES, contenedor, texto, fila, boton, recortar, escapeMarkdown, quitarMenciones } = require("./v2");

const log = createLogger("Sonidos");
const TITULO = "🔎 MyInstants";
const VUELTA_MS = 3 * 60 * 1000;
const MAX_CONSULTA = 40;
const MAX_TITULO = 256;
const CABEN = 20;
const POR_PAGINA = CABEN - 1;
const timers = new Map(); // mensajeId -> temporizador de vuelta
const enCurso = new Set(); // guildId|archivo: una sola descarga a la vez

const hacenFalta = (pagina) => Math.max(CABEN, (Math.max(0, Math.trunc(Number(pagina) || 0)) + 1) * POR_PAGINA) + 1;
const sinMenciones = (valor) => quitarMenciones(String(valor ?? ""));
const nombreDe = (interaction) =>
    interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "alguien";

function tituloDe(consulta, quien) {
    const limpio = (valor, max) => recortar(escapeMarkdown(sinMenciones(valor).trim()).replace(/@/g, "@\u200b"), max);
    const busqueda = limpio(consulta || "populares", 100);
    const persona = limpio(quien || "alguien", 100);
    return recortar(`${TITULO} · «${busqueda}» · busca ${persona}`, MAX_TITULO);
}

function botonesResultados(resultados, pagina) {
    const paginado = resultados.length > CABEN;
    const paginas = paginado ? Math.ceil(resultados.length / POR_PAGINA) : 1;
    const p = paginado ? Math.min(Math.max(0, Math.trunc(Number(pagina) || 0)), paginas - 1) : 0;
    const visibles = paginado ? resultados.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA) : resultados;
    const botones = visibles.map((s) => boton(`snd_mi_p|${s.archivo}`, `🔊 ${sinMenciones(s.nombre)}`, ButtonStyle.Secondary));
    if (paginado) {
        const siguiente = resultados.length > (p + 1) * POR_PAGINA ? p + 1 : 0;
        botones.push(boton(`snd_mi_pag|${siguiente}`, `Página ${p + 1} ▸`, ButtonStyle.Primary));
    }
    const filas = [];
    for (let i = 0; i < botones.length; i += 5) filas.push(fila(...botones.slice(i, i + 5)));
    return filas;
}

/** La vista de resultados de MyInstants, con título, descripción, botones y controles. */
function pantallaResultados(resultados, { pagina = 0, consulta = "", quien = "alguien" } = {}) {
    const titulo = tituloDe(consulta, quien);
    const descripcion = resultados.length
        ? "Pulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐."
        : "No hay ningún sonido. Prueba con 🔎 Buscar.";
    const controles = fila(
        boton("snd_mi_volver", "↩️ Volver", ButtonStyle.Primary),
        boton("snd_mi_buscar", "🔎 Buscar"),
        boton("snd_mi_pop", "🔥 Populares"),
        boton("snd_mi_guardar", "⭐ Guardar último"),
        boton("snd_parar", "⏹️ Parar"),
    );
    const panel = contenedor(COLOR_NARANJA, texto(`${titulo}\n${descripcion}`), ...botonesResultados(resultados, pagina), controles);
    return { components: [panel], flags: FLAG_V2, allowedMentions: SIN_MENCIONES };
}

const modalBuscar = () =>
    new ModalBuilder()
        .setCustomId("snd_modal_mi")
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

const etiquetaDe = (interaction) =>
    String(interaction.component?.label ?? "")
        .replace(/^🔊 /, "")
        .trim() || "Sonido";
const panelDe = (interaction) => {
    const porMensaje = registro.porMensaje(interaction.message?.id);
    if (porMensaje && String(porMensaje.guildId) === String(interaction.guildId)) return porMensaje;
    if (interaction.channelId) {
        const porCanal = registro.delCanal(interaction.channelId);
        if (porCanal && String(porCanal.guildId) === String(interaction.guildId) && porCanal.modo === "myinstants") return porCanal;
    }
    return null;
};

function cancelarTimer(mensajeId) {
    const t = timers.get(String(mensajeId));
    if (t) clearTimeout(t);
    timers.delete(String(mensajeId));
}

async function volverAlVencer(client, mensajeId) {
    const reg = registro.porMensaje(mensajeId);
    if (!reg || String(reg.mensajeId) !== String(mensajeId) || reg.modo !== "myinstants") return false;
    const falta = Number(reg.vuelve_en) - Date.now();
    if (falta > 0) {
        // Node puede disparar el temporizador un poco antes: se reprograma por lo que falte.
        programarTimer(client, reg, falta);
        return false;
    }
    registro.guardarModo(reg.canalId, { modo: "normal" });
    try {
        await repintado.repintarCanal(client, reg.guildId, reg.canalId);
    } catch (e) {
        log.debug(`No pude volver del panel de MyInstants de ${reg.canalId}: ${e.message}`);
    }
    return true;
}

function programarTimer(client, reg, retraso = VUELTA_MS) {
    cancelarTimer(reg.mensajeId);
    if (!client) return;
    const mensajeId = String(reg.mensajeId);
    const ms = Math.max(0, Number(retraso) || 0);
    const temporizador = setTimeout(() => {
        if (timers.get(mensajeId) === temporizador) timers.delete(mensajeId);
        volverAlVencer(client, mensajeId).catch((e) => log.debug(`No pude volver del panel de MyInstants: ${e.message}`));
    }, ms);
    temporizador.unref?.();
    timers.set(mensajeId, temporizador);
}

/** Solo actualiza el plazo conservando la consulta y quién buscaba. */
function renovar(interaction, client) {
    const reg = panelDe(interaction);
    if (!reg || reg.modo !== "myinstants") return null;
    const venceEn = Date.now() + VUELTA_MS;
    registro.guardarModo(reg.canalId, { modo: "myinstants", consulta: reg.mi_consulta, quien: reg.mi_quien, venceEn });
    const actual = { ...reg, vuelve_en: venceEn };
    programarTimer(client ?? interaction.client, actual);
    return actual;
}

function guardarNueva(interaction, { consulta, quien }) {
    const previa = panelDe(interaction);
    const canalId = previa?.canalId ?? interaction.channelId ?? interaction.channel?.id;
    registro.guardarModo(canalId, {
        modo: "myinstants",
        consulta: String(consulta ?? ""),
        quien: quien ?? nombreDe(interaction),
        venceEn: Date.now() + VUELTA_MS,
    });
    return registro.delCanal(canalId);
}

async function mostrar(interaction, { consulta = "", pagina = 0, nueva = false }, deps = {}) {
    const client = deps.client ?? interaction.client;
    await interaction.deferUpdate();
    const r = consulta
        ? await (deps.buscar || servicio.buscar)(consulta, hacenFalta(pagina))
        : await (deps.populares || servicio.populares)(hacenFalta(pagina));
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
    const reg = nueva ? guardarNueva(interaction, { consulta, quien: nombreDe(interaction) }) : panelDe(interaction);
    if (!reg) return interaction.followUp(efimero(PANEL_ANTIGUO));
    programarTimer(client, reg);
    return interaction.editReply(pantallaResultados(r.resultados, { pagina, consulta: reg.mi_consulta, quien: reg.mi_quien }));
}

const abrir = (interaction, deps = {}) => mostrar(interaction, { consulta: "", pagina: 0, nueva: true }, deps);

/** El aviso privado «Descargando…». No se espera: la descarga empieza sin aguardar a que llegue. */
function avisarDescarga(interaction) {
    const aviso = { mensaje: null, listo: false, borrarAlLlegar: false };
    const guardar = (mensaje) => {
        aviso.listo = true;
        aviso.mensaje = mensaje || null;
        if (aviso.borrarAlLlegar && aviso.mensaje) Promise.resolve(interaction.deleteReply?.(aviso.mensaje)).catch(() => {});
    };
    try {
        aviso.promesa = Promise.resolve(interaction.followUp(efimero("⏳ Descargando…")))
            .then((mensaje) => guardar(mensaje))
            .catch(() => guardar(null));
    } catch {
        guardar(null);
    }
    return aviso;
}

/** Cierra el aviso al empezar a sonar, aunque el mensaje llegue tarde. */
function cerrarAviso(interaction, aviso) {
    if (!aviso) return;
    if (aviso.mensaje) {
        Promise.resolve(interaction.deleteReply?.(aviso.mensaje)).catch(() => {});
        return;
    }
    aviso.borrarAlLlegar = true;
}

/** Un fallo se dice siempre en privado: editando el aviso si lo hay o con un followUp nuevo si no llegó. */
function decirFallo(interaction, aviso, contenido) {
    if (aviso?.mensaje) {
        return Promise.resolve(interaction.editReply({ content: contenido, message: aviso.mensaje })).catch(() => {});
    }
    if (aviso && !aviso.listo) aviso.borrarAlLlegar = true;
    return Promise.resolve(interaction.followUp(efimero(contenido))).catch(() => {});
}

async function pulsar(interaction, archivo, deps = {}) {
    const motivo = directo.motivoNoPuede(interaction.guildId, interaction.member, { admin: esAdmin(interaction) });
    if (motivo) return interaction.reply(efimero(`🔒 ${motivo}`));
    const clave = `${interaction.guildId}|${archivo}`;
    if (enCurso.has(clave)) return interaction.reply(efimero("⏳ Ya se está descargando"));
    enCurso.add(clave);
    let aviso = null;
    try {
        await interaction.deferUpdate();
        if (!directo.enCache(archivo)) aviso = avisarDescarga(interaction);
        const nombre = etiquetaDe(interaction);
        let dejaDeSonar = null;
        const canal = interaction.member?.voice?.channel ?? null;
        const r = await directo.soltar(
            interaction.guildId,
            canal,
            { archivo, nombre, userId: interaction.user.id },
            {
                ...deps,
                alEmpezar: () => {
                    dejaDeSonar = (deps.sonando || sonando).anunciar({
                        guildId: interaction.guildId,
                        sonidoId: `mi:${archivo}`,
                        nombre,
                        quien: nombreDe(interaction),
                    });
                    cerrarAviso(interaction, aviso);
                    (deps.premiarSonido || premiarSonido)(interaction);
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

function volver(interaction) {
    const reg = panelDe(interaction);
    if (!reg) return interaction.reply(efimero(PANEL_ANTIGUO));
    cancelarTimer(reg.mensajeId);
    registro.guardarModo(reg.canalId, { modo: "normal" });
    return interaction.update(pantallaPanel(interaction.guildId, { pagina: reg.pagina, categoria: reg.categoria, orden: reg.orden }));
}

function guardarUltimo(interaction) {
    const r = directo.guardarUltimo(interaction.user.id);
    return interaction.reply(efimero(r.ok ? `⭐ **${r.nombre}** guardado en tus favoritos (⚙️ Opciones → ⭐ Mis favoritos).` : r.motivo));
}

/** Atiende un componente snd_mi_* o el modal snd_modal_mi. */
async function manejar(interaction, deps = {}) {
    const id = String(interaction.customId ?? "");
    const accion = id.split("|")[0];
    if (accion === "snd_mi_volver") return volver(interaction);
    const reg = panelDe(interaction);
    if (!reg || reg.modo !== "myinstants") return interaction.reply(efimero(PANEL_ANTIGUO));
    const client = deps.client ?? interaction.client;
    renovar(interaction, client);
    if (accion === "snd_mi_p") return pulsar(interaction, id.slice("snd_mi_p|".length), { ...deps, client });
    if (accion === "snd_mi_pag") {
        const pagina = Math.max(0, Math.trunc(Number(id.split("|")[1]) || 0));
        return mostrar(interaction, { consulta: reg.mi_consulta || "", pagina, nueva: false }, { ...deps, client });
    }
    if (accion === "snd_mi_buscar") return interaction.showModal(modalBuscar());
    if (accion === "snd_mi_pop") return mostrar(interaction, { consulta: "", pagina: 0, nueva: true }, { ...deps, client });
    if (accion === "snd_mi_guardar") return guardarUltimo(interaction);
    if (accion === "snd_modal_mi") {
        const consulta = String(interaction.fields.getTextInputValue("consulta") ?? "")
            .trim()
            .slice(0, MAX_CONSULTA);
        return mostrar(interaction, { consulta, pagina: 0, nueva: true }, { ...deps, client });
    }
    return interaction.reply(efimero(PANEL_ANTIGUO));
}

/** Al arrancar: los paneles que quedaron en MyInstants vuelven al modo normal y se repintan. */
async function restaurar(client) {
    let restaurados = 0;
    for (const reg of registro.todos()) {
        if (reg.modo !== "myinstants") continue;
        registro.guardarModo(reg.canalId, { modo: "normal" });
        await repintado.repintarCanal(client, reg.guildId, reg.canalId);
        restaurados++;
    }
    return restaurados;
}

/** Solo para tests. */
function _reiniciar() {
    for (const temporizador of timers.values()) clearTimeout(temporizador);
    timers.clear();
    enCurso.clear();
}

module.exports = { TITULO, VUELTA_MS, MAX_CONSULTA, pantallaResultados, modalBuscar, abrir, manejar, renovar, restaurar, _reiniciar };
