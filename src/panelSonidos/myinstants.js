// 🔎 MyInstants en el panel nuevo en Components V2 (#859): resultados, búsqueda, paginación y vuelta a los 3 minutos.
const { ButtonStyle, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const servicio = require("../services/myinstants");
const directo = require("../systems/sonidos/directo");
const sonando = require("../systems/sonidos/sonando");
const efectos = require("../systems/sonidos/efectos");
const { registrarEspera } = require("../systems/sonidos/latencia");
const { esAdmin } = require("../core/permisos");
const { efimero } = require("../discord/respuestas");
const { createLogger } = require("../core/logger");
const registro = require("./registro");
const repintado = require("./repintado");
const { pantallaPanel } = require("./panel");
const { premiarSonido } = require("./premiar");
const { COLOR_NARANJA, PANEL_ANTIGUO } = require("./constantes");
const { FLAG_V2, SIN_MENCIONES, contenedor, texto, separador, fila, boton, recortar, escapeMarkdown, quitarMenciones } = require("./v2");
const { paginaDeLista } = require("../paneles/menuPaginado");

const log = createLogger("Sonidos");
const TITULO = "🔎 MyInstants";
const VUELTA_MS = 3 * 60 * 1000;
const MAX_CONSULTA = 40;
const MAX_TITULO = 256;
const CABEN = 20;
const POR_PAGINA = CABEN - 1;
const timers = new Map(); // mensajeId -> temporizador de vuelta
const enCurso = new Map(); // guildId|archivo -> dueño (Symbol): una sola descarga a la vez
const vistas = new Map(); // mensajeId -> { resultados, pagina, consulta, quien } para repintar sin llamar a la API

const hacenFalta = (pagina) => Math.max(CABEN, (Math.max(0, Math.trunc(Number(pagina) || 0)) + 1) * POR_PAGINA) + 1;
const sinMenciones = (valor) => quitarMenciones(String(valor ?? ""));
const textoLimpio = (valor) => escapeMarkdown(sinMenciones(valor));

function textoEstado(activos) {
    if (!activos?.length) return null;
    const lineas = activos.slice(0, 3).map((s) => {
        const efecto = s.efecto ? ` · 🎚️ ${textoLimpio(efectos.etiqueta(s.efecto))}` : "";
        return `**${textoLimpio(s.nombre)}** · ${textoLimpio(s.quien)}${efecto}`;
    });
    if (activos.length > 3) lineas.push(`y ${activos.length - 3} más`);
    return `**Sonando ahora**\n${lineas.join("\n")}`;
}
const nombreDe = (interaction) =>
    interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "alguien";

function tituloDe(consulta, quien) {
    const limpio = (valor, max) => recortar(escapeMarkdown(sinMenciones(valor).trim()).replace(/@/g, "@\u200b"), max);
    const busqueda = limpio(consulta || "populares", 100);
    const persona = limpio(quien || "alguien", 100);
    return recortar(`${TITULO} · «${busqueda}» · busca ${persona}`, MAX_TITULO);
}

function botonesResultados(resultados, pagina, marcados = new Set()) {
    const paginado = resultados.length > CABEN;
    const pag = paginado
        ? paginaDeLista(resultados, Math.trunc(Number(pagina) || 0), { tamano: POR_PAGINA })
        : { pagina: 0, paginas: 1, items: resultados };
    const p = pag.pagina;
    const visibles = pag.items;
    const botones = visibles.map((s) =>
        boton(
            `snd_mi_p|${s.archivo}`,
            `🔊 ${sinMenciones(s.nombre)}`,
            marcados.has(`mi:${s.archivo}`) ? ButtonStyle.Primary : ButtonStyle.Secondary,
        ),
    );
    if (paginado) {
        const siguiente = resultados.length > (p + 1) * POR_PAGINA ? p + 1 : 0;
        botones.push(boton(`snd_mi_pag|${siguiente}`, `Página ${p + 1} ▸`, ButtonStyle.Primary));
    }
    const filas = [];
    for (let i = 0; i < botones.length; i += 5) filas.push(fila(...botones.slice(i, i + 5)));
    return filas;
}

/** La vista de resultados de MyInstants, con título, descripción, botones y controles. */
function pantallaResultados(resultados, { pagina = 0, consulta = "", quien = "alguien", marcados = new Set(), activos = [] } = {}) {
    const titulo = tituloDe(consulta, quien);
    const descripcion = resultados.length
        ? "Pulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐."
        : "No hay ningún sonido. Prueba con 🔎 Buscar.";
    const estado = textoEstado(activos);
    const cabecera = estado ? `${titulo}\n${estado}\n${descripcion}` : `${titulo}\n${descripcion}`;
    const controles = fila(
        boton("snd_mi_volver", "↩️ Volver", ButtonStyle.Primary),
        boton("snd_mi_buscar", "🔎 Buscar"),
        boton("snd_mi_pop", "🔥 Populares"),
        boton("snd_mi_guardar", "⭐ Guardar último"),
        boton("snd_parar", "⏹️ Parar"),
    );
    const resultadosFilas = botonesResultados(resultados, pagina, marcados);
    const hijos = [texto(cabecera), separador(), ...resultadosFilas];
    if (resultadosFilas.length) hijos.push(separador());
    hijos.push(controles);
    const panel = contenedor(COLOR_NARANJA, ...hijos);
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

function guardarVista(mensajeId, vista) {
    if (mensajeId) vistas.set(String(mensajeId), vista);
}

function olvidarVista(mensajeId) {
    if (mensajeId) vistas.delete(String(mensajeId));
}

function pintarVista(guildId, vista, fuente = sonando) {
    const marcados = typeof fuente.marcados === "function" ? fuente.marcados(guildId) : new Set();
    const activos = typeof fuente.ahora === "function" ? fuente.ahora(guildId) : [];
    return pantallaResultados(vista.resultados, {
        pagina: vista.pagina,
        consulta: vista.consulta,
        quien: vista.quien,
        marcados,
        activos,
    });
}

/** Payload de MyInstants leído de la vista guardada en el momento de pintar, o null si no la hay. */
function pintarMyInstants(guildId, mensajeId) {
    const vista = vistas.get(String(mensajeId));
    return vista ? pintarVista(guildId, vista) : null;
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
    olvidarVista(mensajeId);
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
    const vista = { resultados: r.resultados, pagina, consulta: reg.mi_consulta, quien: reg.mi_quien };
    guardarVista(reg.mensajeId, vista);
    const payload = pintarVista(interaction.guildId, vista, deps.sonando || sonando);
    return interaction.editReply(payload);
}

const abrir = (interaction, deps = {}) => mostrar(interaction, { consulta: "", pagina: 0, nueva: true }, deps);

function decirFallo(interaction, contenido) {
    try {
        return Promise.resolve(interaction.followUp(efimero(contenido))).catch(() => {});
    } catch {
        return Promise.resolve();
    }
}

async function pulsar(interaction, archivo, deps = {}, opciones = {}) {
    const motivo = directo.motivoNoPuede(interaction.guildId, interaction.member, { admin: esAdmin(interaction) });
    if (motivo) return interaction.reply(efimero(`🔒 ${motivo}`));
    const clave = `${interaction.guildId}|${archivo}`;
    if (enCurso.has(clave)) return interaction.deferUpdate();
    const dueno = Symbol(clave);
    enCurso.set(clave, dueno);
    const liberar = () => {
        if (enCurso.get(clave) === dueno) enCurso.delete(clave);
    };
    try {
        await interaction.deferUpdate();
        const nombre = opciones.nombre ?? etiquetaDe(interaction);
        let dejaDeSonar = null;
        const canal = interaction.member?.voice?.channel ?? null;
        const r = await directo.soltar(
            interaction.guildId,
            canal,
            { archivo, nombre, userId: interaction.user.id },
            {
                ...deps,
                alEmpezar: (info) => {
                    registrarEspera(interaction, info);
                    liberar();
                    dejaDeSonar = (deps.sonando || sonando).anunciar({
                        guildId: interaction.guildId,
                        sonidoId: `mi:${archivo}`,
                        nombre,
                        quien: nombreDe(interaction),
                        ...(info?.efecto && { efecto: info.efecto }),
                    });
                    (deps.premiarSonido || premiarSonido)(interaction);
                },
            },
        );
        dejaDeSonar?.();
        if (!r.ok) {
            liberar();
            decirFallo(interaction, `❌ ${r.motivo}`);
        }
    } catch (e) {
        log.warn(`No pude soltar ${archivo} en ${interaction.guildId}: ${e.message}`);
        liberar();
        decirFallo(interaction, "❌ No pude descargar ese sonido.");
    } finally {
        liberar();
    }
}

function volver(interaction) {
    const reg = panelDe(interaction);
    if (!reg) return interaction.reply(efimero(PANEL_ANTIGUO));
    cancelarTimer(reg.mensajeId);
    olvidarVista(reg.mensajeId);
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
        olvidarVista(reg.mensajeId);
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
    vistas.clear();
}

repintado.registrarMyInstants({ pintar: pintarMyInstants, olvidar: olvidarVista });

module.exports = {
    TITULO,
    VUELTA_MS,
    MAX_CONSULTA,
    pantallaResultados,
    modalBuscar,
    abrir,
    manejar,
    pulsar,
    renovar,
    restaurar,
    _reiniciar,
};
