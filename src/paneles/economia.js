// Pestaña 💰 Economía de /perfil: portada corta con secciones que se abren (#1257), donut animado al entrar y
// cada acción en su fila. Los datos, en systems/dinero; los botones dinero_* los atiende src/perfil/dinero.
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    UserSelectMenuBuilder,
    ModalBuilder,
} = require("discord.js");
const repo = require("../repositorios/dinero");
const dinero = require("../systems/dinero");
const { filaPestanasPerfil, filaMasPerfil } = require("./pestanasPerfil");
const { fmtNumero } = require("../core/formato");
const { filasImporte } = require("./importes");
const patrimonio = require("../systems/patrimonio");
const patrimonioDiario = require("../systems/patrimonioDiario");
const privacidad = require("../systems/privacidadEconomia");
const { pantalla } = require("./perfil/pantallaV2");
const { nombreDePerfil } = require("./perfil/basicos");
const { metaEconomia } = require("./perfil/imagenEconomia");
const { metaMovimientos } = require("./perfil/imagenMovimientos");
const { conOrigen } = require("./perfil/secciones");
const { texto, recortar } = require("./v2Comun");
const { POR_PAGINA, signo, resumenCasino, carteraDe, datosPatrimonio } = require("./economiaCampos");
const { ABIERTAS, seccionAbierta, elementosEconomia } = require("./economiaSecciones");

/** Botón para volver a Economía (portada o a una sección concreta si se abrió desde ella). */
function botonVolver(viewerId, targetId, seccion = null) {
    const customId = seccion ? `perfil_ecosec_${viewerId}_${targetId}_${seccion}` : `perfil_eco_${viewerId}_${targetId}`;
    return new ButtonBuilder().setCustomId(customId).setLabel("◀ Economía").setStyle(ButtonStyle.Secondary);
}

/**
 * Botón "💵 Sacar del banco" para pantallas donde no te llega el efectivo. `volver` es el customId de la
 * pantalla a la que se vuelve después de sacar (se repinta con el efectivo nuevo): ver src/perfil/dinero.
 */
function botonSacar(volver) {
    return new ButtonBuilder().setCustomId(`dinero_sacar_${volver}`).setLabel("💵 Sacar del banco").setStyle(ButtonStyle.Success);
}

/** "💵 Efectivo: X · 🏦 Banco: Y" para las pantallas donde se gasta. */
function lineaDinero(userId) {
    const c = dinero.cuenta(userId);
    return `💵 Efectivo: **${fmtNumero(c.efectivo)}** 🪙 · 🏦 Banco: **${fmtNumero(c.banco)}** 🪙`;
}

/** Las pestañas y, en tu propia economía, el desplegable Más; las acciones van dentro de las secciones. */
function filasEconomia(viewerId, targetId, propio, guildId = null) {
    const filas = [filaPestanasPerfil(viewerId, targetId, "eco")];
    if (propio) filas.push(filaMasPerfil(viewerId, targetId, null, guildId));
    return filas;
}

/** Lo que ve otra persona si la economía está oculta (#377). */
function pantallaOculta(viewerId, targetId, nombre) {
    return pantalla({
        color: 0x95a5a6,
        titulo: `## 💰 Economía · ${nombre}`,
        bloques: [`<@${targetId}> ha ocultado su economía. 🙈`],
        filas: [filaPestanasPerfil(viewerId, targetId, "eco")],
    });
}

/**
 * La pestaña Economía. `viewerId` mira, `targetId` es de quien es; si son la misma persona, con acciones.
 * `seccion` abre directamente una sección (`mover`, `retos`, `seguridad`, `evolucion`, `fuera`); si no vale
 * o es de otra persona y no se puede ver, sale la portada.
 * @returns {Promise<object>} payload
 */
async function buildEconomia({
    viewerId,
    targetId = viewerId,
    nombre,
    guildId = null,
    guild = null,
    aviso = null,
    sinDibujo = false,
    seccion = null,
}) {
    const propio = String(viewerId) === String(targetId);
    if (!privacidad.puedeVer(viewerId, targetId)) return pantallaOculta(viewerId, targetId, nombre);
    const c = dinero.cuenta(targetId);
    const { ganado, perdido } = resumenCasino(targetId);
    const cartera = await carteraDe(targetId, guildId);
    const objetos = repo.objetosEnInventario(targetId);
    const prestamo = require("../systems/prestamos").abierto(targetId);
    const negocios = Math.max(0, Math.floor(Number(patrimonio.valorNegocios(targetId)) || 0));
    const cripto = Math.max(0, Math.floor(Number(cartera.total) || 0));
    const totalNeto = c.efectivo + c.banco + negocios + cripto;
    const activa = seccionAbierta(seccion, propio);
    const patrim = datosPatrimonio(targetId, propio);
    const elementos = elementosEconomia({
        viewerId,
        targetId,
        nombre,
        aviso,
        c,
        ganado,
        perdido,
        objetos,
        cartera,
        prestamo,
        patrimonioNeto: { ...c, negocios, cripto, total: totalNeto },
        propio,
        seccion: activa,
        sinDibujo,
        ...patrim,
    });
    const miembro = guild?.members?.cache?.get?.(String(targetId)) || null;
    const nombreImagen = miembro ? nombreDePerfil(miembro, targetId) : nombre;
    const sinImagen = () => buildEconomia({ viewerId, targetId, nombre, guildId, guild, aviso, sinDibujo: true, seccion: activa });
    const imagen = sinDibujo
        ? null
        : metaEconomia({
              datos: { efectivo: c.efectivo, banco: c.banco, negocios, cripto },
              targetId,
              nombre: nombreImagen,
              propio,
              sinImagen,
          });
    return pantalla({
        color: 0xf1c40f,
        elementos,
        filas: filasEconomia(viewerId, targetId, propio, guildId),
        ...(imagen ? { imagen } : {}),
    });
}

/** Los selectores de filtro por tipo de Movimientos, en filas de 25 opciones como mucho. */
function selectoresMovimientos(targetId, tipo, origen = null) {
    const opciones = [["todo", "📋 Todo"], ...Object.entries(dinero.TIPOS).filter(([clave]) => clave !== "otro")].map(([value, label]) => ({
        label,
        value,
        default: value === tipo,
    }));
    const selectores = [];
    for (let i = 0; i < opciones.length; i += 25) {
        selectores.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId(conOrigen(`dinero_filtro_${targetId}${i ? "_2" : ""}`, origen))
                    .setPlaceholder(i ? "Más tipos" : "Filtrar por tipo")
                    .addOptions(opciones.slice(i, i + 25)),
            ),
        );
    }
    return selectores;
}

/** Los botones de navegación de Movimientos: página anterior, siguiente, volver y exportar si es propio. */
function navMovimientos(viewerId, targetId, tipo, pagina, paginas, origen = null) {
    const nav = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(conOrigen(`dinero_mov_${tipo}_${pagina - 1}_${targetId}`, origen))
            .setLabel("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina <= 0),
        new ButtonBuilder()
            .setCustomId(conOrigen(`dinero_mov_${tipo}_${pagina + 1}_${targetId}`, origen))
            .setLabel("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina >= paginas - 1),
        botonVolver(viewerId, targetId, origen || "evolucion"),
    );
    if (viewerId === targetId) {
        nav.addComponents(
            new ButtonBuilder().setCustomId(`dinero_exportar_${tipo}`).setLabel("📤 Exportar").setStyle(ButtonStyle.Secondary),
        );
    }
    return nav;
}

/** El resumen de texto de la evolución del dinero en 30 días, con el aviso de pocos días si falta historial. */
function bloqueEvolucionDinero(evolucion, propio) {
    if (!evolucion) return null;
    const desde = evolucion.desde ? `${evolucion.desde.slice(8, 10)}/${evolucion.desde.slice(5, 7)}` : null;
    const aviso = evolucion.parcial
        ? `\n⚠️ Pocos días de datos: desde el ${desde} (${evolucion.dias} de ${patrimonioDiario.DIAS_MOSTRADOS} días).`
        : "";
    const titulo = `📈 **${propio ? "Tu dinero" : "Su dinero"} · últimos 30 días**`;
    return `${titulo}\nCambio neto (${evolucion.dias} ${evolucion.dias === 1 ? "día" : "días"}): **${signo(evolucion.neto)}** 🪙${aviso}`;
}

function lineaMovimiento(m) {
    const cuando = new Date(m.fecha).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    return recortar(`${cuando} · ${m.descripcion} · **${signo(m.cantidad)}**`, 180);
}

function elementosMovimientos({ evolucion, filas, viewerId, targetId, pagina, paginas, total, tipo, origen, conImagen }) {
    const elementos = [];
    if (!conImagen && evolucion) elementos.push(texto(bloqueEvolucionDinero(evolucion, viewerId === targetId)));
    elementos.push(texto(`-# Página ${pagina + 1} de ${paginas} · ${total} movimientos`));
    const lineas = filas.map(lineaMovimiento);
    elementos.push(lineas.length ? texto(lineas.map((linea) => `-# ${linea}`).join("\n")) : texto("No hay movimientos."));
    elementos.push(...selectoresMovimientos(targetId, tipo, origen));
    return elementos;
}

/** Historial de movimientos de `targetId` con filtro por tipo (`todo` = sin filtro) y páginas. */
function buildMovimientos(viewerId, targetId, tipo = "todo", pagina = 0, { sinDibujo = false, origen = null } = {}) {
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    // Con la economía oculta no se enseñan movimientos ni se dibuja la línea de otra persona.
    if (!privacidad.puedeVer(viewerId, targetId)) {
        return pantalla({
            color: 0x95a5a6,
            titulo: "## 📜 Movimientos",
            bloques: [`<@${targetId}> ha ocultado su economía. 🙈`],
            filas: [
                new ActionRowBuilder().addComponents(botonVolver(viewerId, targetId, origenValido || "evolucion")),
                filaPestanasPerfil(viewerId, targetId, "eco"),
            ],
        });
    }
    const filtro = tipo === "todo" ? null : tipo;
    const { total, filas } = dinero.movimientos(targetId, { tipo: filtro, limite: POR_PAGINA, offset: pagina * POR_PAGINA });
    const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
    const evolucion = patrimonioDiario.evolucion(targetId);
    const titulo = `Movimientos${filtro ? ` · ${dinero.TIPOS[filtro]}` : ""}${viewerId === targetId ? "" : ` de <@${targetId}>`}`;
    const imagen =
        !sinDibujo && evolucion
            ? metaMovimientos({
                  datos: { puntos: evolucion.puntos, neto: evolucion.neto, propio: viewerId === targetId },
                  extraTitulo: `📜 ${titulo}`,
                  sinImagen: () => buildMovimientos(viewerId, targetId, tipo, pagina, { sinDibujo: true, origen: origenValido }),
              })
            : null;
    const elementos = elementosMovimientos({
        evolucion,
        filas,
        viewerId,
        targetId,
        pagina,
        paginas,
        total,
        tipo,
        origen: origenValido,
        conImagen: Boolean(imagen),
    });
    return pantalla({
        color: 0x95a5a6,
        titulo: `## 📜 ${titulo}`,
        elementos,
        filas: [navMovimientos(viewerId, targetId, tipo, pagina, paginas, origenValido)],
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

/** Líneas del ranking de riqueza (efectivo + banco), para la pestaña Rankings; sin quien oculta su economía (#997). */
function lineasRicos(limite = 10, presentes = null) {
    const medallas = ["🥇", "🥈", "🥉"];
    return dinero
        .masRicos(limite, presentes, { incluirOcultos: false })
        .map(
            (r, i) =>
                `${medallas[i] || `**${i + 1}.**`} <@${r.userId}> — **${fmtNumero(r.total)}** 🪙 (💵 ${fmtNumero(r.efectivo)} · 🏦 ${fmtNumero(r.banco)})`,
        );
}

function buildElegirDestinatario(viewerId, seccion = null) {
    const customId = seccion ? `dinero_transferir_a_sec_${seccion}` : "dinero_transferir_a";
    return pantalla({
        color: 0x3498db,
        titulo: "## 💸 Transferir",
        bloques: ["¿A quién? Se transfiere de tu 💵 efectivo al suyo."],
        filas: [
            new ActionRowBuilder().addComponents(
                new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder("Elige a quién").setMinValues(1).setMaxValues(1),
            ),
            new ActionRowBuilder().addComponents(botonVolver(viewerId, viewerId, seccion)),
        ],
        usuarioId: viewerId,
    });
}

/** Formulario de una cantidad (ingresar, sacar o transferir). */
function modalCantidad(customId, titulo, disponible) {
    return new ModalBuilder()
        .setCustomId(customId)
        .setTitle(titulo)
        .addComponents(
            ...filasImporte({
                textoEtiqueta: `Otra cantidad (tienes ${fmtNumero(disponible)})`,
                placeholder: String(disponible),
                maxLength: 9,
                todo: disponible,
            }),
        );
}

module.exports = {
    resumenCasino,
    botonSacar,
    lineaDinero,

    buildEconomia,
    buildMovimientos,
    lineasRicos,
    buildElegirDestinatario,
    modalCantidad,
};
