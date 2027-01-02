// 📊 Vistas V2 de Config Global → 📊 Estadísticas (#1359): cabecera dibujada, gráfica grande, resumen por secciones
// (Resumen y, en Comandos, más usados y sin usar) y selectores de métrica y periodo en filas. Conserva los ids, la
// caché y la auditoría de apertura de estadisticas.js.
const { AttachmentBuilder, ButtonStyle, MediaGalleryBuilder, MediaGalleryItemBuilder, StringSelectMenuBuilder } = require("discord.js");
const { createLogger } = require("../core/logger");
const { METRICAS, RANGOS } = require("../systems/estadisticas");
const { seccionesResumen } = require("../paneles/estadisticas");
const { recortarLineas, separador } = require("../paneles/v2Comun");
const { nombreDeImagen, leerImagenDeCache, guardarImagenEnCache } = require("../paneles/perfil/imagenBase");
const { COLOR_ADMIN, datosCabecera, pantallaAdmin, boton, filaBotones } = require("./pantallaAdmin");
const dibujo = require("./dibujo");

const log = createLogger("Estadísticas");
const PREFIJO = "paneladmin_stats_";
const ARCHIVO = "estadisticas.png";
const MAX_RESUMEN = 3000;
const CABECERA = {
    seccion: "sistema",
    titulo: "ESTADÍSTICAS",
    detalle: "Mensajes, XP, economía, apuestas, Plex y comandos",
};

const galeria = (nombre) => new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${nombre}`));

function filaMetricas(metrica, dias) {
    return filaBotones(
        new StringSelectMenuBuilder()
            .setCustomId(`${PREFIJO}metrica_${dias}`)
            .setPlaceholder("Métrica")
            .addOptions(
                Object.entries(METRICAS).map(([clave, x]) => ({
                    label: x.nombre,
                    emoji: x.emoji,
                    value: clave,
                    default: clave === metrica,
                })),
            ),
    );
}

function filaRangos(metrica, dias, caduca, ahora) {
    return filaBotones(
        ...RANGOS.map((d) =>
            boton(`${PREFIJO}ver_${metrica}_${d}`, `${d} días`, d === dias ? ButtonStyle.Primary : ButtonStyle.Secondary, d === dias),
        ),
        boton(`${PREFIJO}actualizar_${metrica}_${dias}`, "🔄 Actualizar", ButtonStyle.Secondary, ahora < caduca),
        boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
    );
}

/** El resumen por secciones como texto con títulos `###`, recortado para no pasar del presupuesto de V2. */
function textoSecciones(periodo, registrados) {
    return recortarLineas(
        seccionesResumen(periodo, registrados)
            .map((s) => `### ${s.titulo}\n${s.lineas.join("\n")}`)
            .join("\n\n"),
        MAX_RESUMEN,
    );
}

/** La cabecera dibujada de Estadísticas, cacheada por sus datos; null si falla el dibujo. */
async function cabeceraEstadisticas(gremio) {
    const datos = datosCabecera({ ...CABECERA, gremio });
    const nombre = nombreDeImagen("paneladmin-estadisticas", datos);
    const guardada = leerImagenDeCache(nombre);
    if (guardada) return { buffer: guardada, nombre };
    try {
        const buffer = await dibujo.renderizarCabecera(datos);
        if (!Buffer.isBuffer(buffer) || !buffer.length) return null;
        guardarImagenEnCache(nombre, buffer);
        return { buffer, nombre };
    } catch (e) {
        log.warn(`No se pudo dibujar la cabecera de estadísticas: ${e.message}`);
        return null;
    }
}

/** Pone la cabecera arriba y la gráfica debajo del título, si hay; la caja es la del contenedor V2. */
function ponerImagenes(caja, conGrafica, cabecera) {
    if (!caja || typeof caja.spliceComponents !== "function") return { conGrafica: false, conCabecera: false };
    const conCajaGrafica = Boolean(conGrafica);
    const conCabecera = Boolean(cabecera?.buffer);
    if (conCajaGrafica) caja.spliceComponents(1, 0, separador(), galeria(ARCHIVO), separador());
    if (conCabecera) caja.spliceComponents(0, 0, galeria(cabecera.nombre), separador());
    return { conGrafica: conCajaGrafica, conCabecera };
}

/**
 * Pantalla V2 de Estadísticas con la gráfica (si `png` es un Buffer no vacío) y la cabecera dibujada (si `cabecera`
 * viene resuelta). Sin alguna de las dos se ve igual el resumen en texto y los selectores.
 */
function buildVista({
    periodo,
    png,
    ts,
    caduca,
    metrica = periodo.metrica,
    dias = periodo.dias,
    registrados = [],
    gremio = "",
    cabecera = null,
    ahora = ts,
}) {
    const m = METRICAS[metrica];
    const payload = pantallaAdmin({
        seccion: CABECERA.seccion,
        titulo: `## 📊 ${m.emoji} ${m.nombre} · ${dias} días`,
        tituloDibujo: CABECERA.titulo,
        detalle: CABECERA.detalle,
        gremio,
        color: COLOR_ADMIN,
        sinDibujo: true,
        bloques: [textoSecciones(periodo, registrados)],
        pie: `-# Datos de <t:${Math.floor(ts / 1000)}:t>; se pueden actualizar <t:${Math.floor(caduca / 1000)}:R>.`,
        filas: [filaMetricas(metrica, dias), filaRangos(metrica, dias, caduca, ahora)],
    });
    const imagenes = ponerImagenes(payload.components?.[0], Buffer.isBuffer(png) && png.length > 0, cabecera);
    const files = [];
    if (imagenes.conGrafica) files.push(new AttachmentBuilder(Buffer.from(png), { name: ARCHIVO }));
    if (imagenes.conCabecera) files.push(new AttachmentBuilder(cabecera.buffer, { name: cabecera.nombre }));
    if (files.length) payload.files = files;
    return payload;
}

/**
 * La vista completa para una interacción: dibuja la cabecera si hay servidor (como el resto de pantallas del panel)
 * y cae al título con el nombre del servidor en el texto si falla.
 */
async function construirVista(interaction, opciones) {
    const gremio = interaction?.guild?.name || "";
    const cabecera = interaction?.guild ? await cabeceraEstadisticas(gremio) : null;
    return buildVista({ ...opciones, gremio: cabecera ? "" : gremio, cabecera });
}

module.exports = { PREFIJO, ARCHIVO, CABECERA, buildVista, construirVista, cabeceraEstadisticas };
