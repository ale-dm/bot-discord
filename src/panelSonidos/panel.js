// 🔊 El panel público nuevo en Components V2 (#858): función pura que devuelve el payload del panel.
const { ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const sonando = require("../systems/sonidos/sonando");
const efectos = require("../systems/sonidos/efectos");
const presencia = require("../systems/presencia");
const lista = require("./lista");
const { COLOR_AZUL, COLOR_VERDE, NUEVO_MS, TODAS, PANEL_ANTIGUO, ORDENES, ordenValido } = require("./constantes");
const { FLAG_V2, SIN_MENCIONES, contenedor, texto, separador, fila, boton, recortar, escapeMarkdown, quitarMenciones } = require("./v2");

const limpio = (valor) => escapeMarkdown(quitarMenciones(String(valor ?? "")));
const sinMenciones = (valor) => quitarMenciones(String(valor ?? ""));

/** Icono de un sonido: 🔒 si tiene roles, 🆕 si es de las últimas 36 h y 🔊 si no. */
const icono = (sonido, restringidos) => (restringidos.has(sonido.id) ? "🔒" : Date.now() - sonido.creado_en < NUEVO_MS ? "🆕" : "🔊");

function cabecera(guildId) {
    const canal = presencia.actual(guildId)?.canalNombre;
    const linea = canal ? `Canal: **${limpio(canal)}**` : "Canal: **sin conectar**";
    const volumen = Math.round(sonidos.volumenGeneral(guildId) * 100);
    return `🔊 Sonidos\n${linea} · Volumen: **${volumen} %**`;
}

function lineaSonido(dato) {
    const efecto = dato.efecto ? ` · 🎚️ ${limpio(efectos.etiqueta(dato.efecto))}` : "";
    return `**${limpio(dato.nombre)}** · ${limpio(dato.quien)}${efecto}`;
}

function textoEstado(guildId) {
    const activos = sonando.ahora(guildId);
    if (activos.length) {
        const visibles = activos.slice(0, 3).map((s) => lineaSonido(s));
        if (activos.length > 3) visibles.push(`y ${activos.length - 3} más`);
        return `**Sonando ahora**\n${visibles.join("\n")}`;
    }
    const ultimo = sonando.ultimo(guildId);
    return ultimo ? `**Último**\n${lineaSonido(ultimo)}` : null;
}

function opcionCategoria(valor, etiqueta, actual) {
    return { label: recortar(sinMenciones(etiqueta), 100), value: valor, default: valor === actual };
}

function selectorCategoria(guildId, categoria) {
    const existentes = ajustes.categorias(guildId);
    if (!existentes.length) return null;
    const actual = categoria === "" ? TODAS : categoria;
    const opciones = [
        opcionCategoria(TODAS, "Todas", actual),
        ...existentes.slice(0, 23).map((c) => opcionCategoria(c, c, actual)),
        opcionCategoria(ajustes.SIN_CATEGORIA, ajustes.SIN_CATEGORIA, actual),
    ];
    const selector = new StringSelectMenuBuilder()
        .setCustomId("snd_cat")
        .setPlaceholder("Categoría")
        .addOptions(...opciones);
    return fila(selector);
}

function filasSonidos(guildId, items) {
    if (!items.length) return [];
    const restringidos = ajustes.conRestriccion(guildId);
    const activos = sonando.marcados(guildId);
    const botones = items.map((sonido) =>
        boton(
            `snd_play_${sonido.id}`,
            `${icono(sonido, restringidos)} ${sinMenciones(sonido.nombre)}`,
            activos.has(sonido.id) ? ButtonStyle.Primary : ButtonStyle.Secondary,
        ),
    );
    const filas = [];
    for (let i = 0; i < botones.length; i += 5) filas.push(fila(...botones.slice(i, i + 5)));
    return filas;
}

function textoVacio(categoria) {
    if (categoria) return `No hay sonidos en la categoría «${limpio(categoria)}».`;
    return "Todavía no hay sonidos. Un admin puede añadirlos desde /paneladmin → 🔊 Sonidos.";
}

function pie(datos) {
    const categoria = datos.vista.categoria ? ` · categoría «${limpio(datos.vista.categoria)}»` : "";
    return `Página ${datos.vista.pagina + 1}/${datos.paginas} · ${datos.total} sonidos · ${datos.ordenTexto}${categoria}`;
}

function filaFija(datos) {
    const { vista, paginas } = datos;
    const botones = [];
    if (paginas > 1) botones.push(boton(`snd_pag_${(vista.pagina + 1) % paginas}`, `${vista.pagina + 1}/${paginas} ▸`));
    botones.push(
        boton("snd_azar", "🎲 Aleatorio", ButtonStyle.Success),
        boton("snd_parar", "⏹️ Parar"),
        boton("snd_mi_abrir", "🔎 MyInstants"),
        boton("snd_op", "⚙️ Opciones", ButtonStyle.Primary),
    );
    return fila(...botones);
}

/** El payload del panel público. `vista` = { pagina, categoria, orden }. */
function pantallaPanel(guildId, vista = {}) {
    const datos = lista.preparar(guildId, vista);
    const estado = textoEstado(guildId);
    const color = sonando.ahora(guildId).length ? COLOR_VERDE : COLOR_AZUL;
    const selector = selectorCategoria(guildId, datos.vista.categoria);
    const filas = filasSonidos(guildId, datos.items);
    const hijos = [texto(cabecera(guildId))];
    if (estado) hijos.push(texto(estado));
    hijos.push(separador());
    if (selector) hijos.push(selector);
    if (filas.length) hijos.push(...filas);
    else hijos.push(texto(textoVacio(datos.vista.categoria)));
    hijos.push(separador(), texto(pie(datos)), filaFija(datos));
    return {
        components: [contenedor(color, ...hijos)],
        flags: FLAG_V2,
        allowedMentions: SIN_MENCIONES,
    };
}

module.exports = { pantallaPanel, PANEL_ANTIGUO, ORDENES, ordenValido };
