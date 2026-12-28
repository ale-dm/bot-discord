// Pestaña 💰 Economía de /perfil: 💵 efectivo (lo que gastas) y 🏦 banco (el sitio seguro), lo ganado y
// perdido en el casino, la cartera cripto y los objetos; en tu perfil, con Ingresar, Sacar, Transferir,
// Movimientos (historial con filtro por tipo) y el 🧙 préstamo del Duende si hay uno (con
// su botón para devolverlo: systems/prestamos). En el de otro se ve todo, pero sin acciones.
// También el botón "💵 Sacar del banco" que ponen el casino, la tienda y la cripto cuando no te llega el
// efectivo. Los datos, en systems/dinero; los botones dinero_* los atiende src/perfil/dinero.
// La imagen dibujada del reparto del patrimonio y la línea de movimientos llega en #1075.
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
const { POR_PAGINA, signo, resumenCasino, carteraDe, camposEconomia } = require("./economiaCampos");

function botonVolver(viewerId, targetId) {
    return new ButtonBuilder().setCustomId(`perfil_eco_${viewerId}_${targetId}`).setLabel("◀ Economía").setStyle(ButtonStyle.Secondary);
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

// Las filas de botones: acciones de dinero (solo en la propia cuenta), movimientos, 📨 Invitaciones y el préstamo; los
// negocios y el límite de pérdidas en su fila: la de acciones ya puede tener 5 botones.
function filaAccionesEconomia(c, movimientos) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("dinero_ingresar")
            .setLabel("🏦 Ingresar")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(c.efectivo <= 0),
        new ButtonBuilder()
            .setCustomId("dinero_sacar")
            .setLabel("💵 Sacar")
            .setStyle(ButtonStyle.Success)
            .setDisabled(c.banco <= 0),
        new ButtonBuilder()
            .setCustomId("dinero_transferir")
            .setLabel("💸 Transferir")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(c.efectivo <= 0),
        movimientos,
        // 📋 Encargos semanales (#523): tres retos por semana con recompensa.
        new ButtonBuilder().setCustomId("encargos_ver").setLabel("📋 Encargos").setStyle(ButtonStyle.Primary),
    );
}

/** 📨 Invitaciones (#1073) y, si hay préstamo, el botón para devolverlo: en la misma fila para no pasar de 5. */
function filaExtraEconomia(viewerId, targetId, prestamo) {
    const botones = [];
    if (prestamo) {
        botones.push(
            new ButtonBuilder()
                .setCustomId("dinero_prestamo_devolver")
                .setLabel(`🧙 Devolver ${fmtNumero(prestamo.falta)} al Duende`)
                .setStyle(ButtonStyle.Success),
        );
    }
    botones.push(
        new ButtonBuilder()
            .setCustomId(`perfil_eco_invitaciones_${viewerId}_${targetId}`)
            .setLabel("📨 Invitaciones")
            .setStyle(ButtonStyle.Secondary),
    );
    return new ActionRowBuilder().addComponents(...botones);
}

function filaNegociosEconomia(viewerId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("dinero_negocios").setLabel("🏪 Negocios").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("dinero_limite").setLabel("🛡️ Límite de pérdidas").setStyle(ButtonStyle.Secondary),
        // 🛡️ Seguro antirrobo (#526): comprar o renovar la protección contra /robar.
        new ButtonBuilder().setCustomId("dinero_seguro").setLabel("🛡️ Seguro antirrobo").setStyle(ButtonStyle.Secondary),
        // 📈 Depósito a plazo (#518): guardar dinero del banco con interés.
        new ButtonBuilder().setCustomId("dinero_deposito").setLabel("📈 Depósito").setStyle(ButtonStyle.Secondary),
        // 🙈 Ocultar mi economía a los demás (#377): el botón dice lo que hará.
        new ButtonBuilder()
            .setCustomId(`dinero_privada_${privacidad.oculta(viewerId) ? 0 : 1}`)
            .setLabel(privacidad.oculta(viewerId) ? "👁️ Enseñar mi economía y rankings" : "🙈 Ocultar mi economía y rankings")
            .setStyle(ButtonStyle.Secondary),
    );
}

function filasEconomia({ viewerId, targetId, propio, c, prestamo, guildId = null }) {
    const movimientos = new ButtonBuilder()
        .setCustomId(`dinero_mov_todo_0_${targetId}`)
        .setLabel("📜 Movimientos")
        .setStyle(ButtonStyle.Secondary);
    const acciones = propio ? filaAccionesEconomia(c, movimientos) : new ActionRowBuilder().addComponents(movimientos);
    const extra = propio ? [filaExtraEconomia(viewerId, targetId, prestamo), filaNegociosEconomia(viewerId)] : [];
    const filas = [acciones, ...extra, filaPestanasPerfil(viewerId, targetId, "eco")];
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
 * @returns {Promise<object>} payload
 */
async function buildEconomia({ viewerId, targetId = viewerId, nombre, guildId = null, guild = null, aviso = null, sinDibujo = false }) {
    const propio = viewerId === targetId;
    if (!privacidad.puedeVer(viewerId, targetId)) return pantallaOculta(viewerId, targetId, nombre);
    const c = dinero.cuenta(targetId);
    const { ganado, perdido } = resumenCasino(targetId);
    const cartera = await carteraDe(targetId, guildId);
    const objetos = repo.objetosEnInventario(targetId);
    const prestamo = require("../systems/prestamos").abierto(targetId);
    const negocios = Math.max(0, Math.floor(Number(patrimonio.valorNegocios(targetId)) || 0));
    const cripto = Math.max(0, Math.floor(Number(cartera.total) || 0));
    const totalNeto = c.efectivo + c.banco + negocios + cripto;

    const datos = camposEconomia({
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
        targetId,
    });
    const miembro = guild?.members?.cache?.get?.(String(targetId)) || null;
    const nombreImagen = miembro ? nombreDePerfil(miembro, targetId) : nombre;
    const sinImagen = () => buildEconomia({ viewerId, targetId, nombre, guildId, guild, aviso, sinDibujo: true });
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
        titulo: datos.titulo,
        bloques: datos.bloques,
        filas: filasEconomia({ viewerId, targetId, propio, c, prestamo, guildId }),
        ...(imagen ? { imagen } : {}),
    });
}

/** Los selectores de filtro por tipo de Movimientos, en filas de 25 opciones como mucho. */
function selectoresMovimientos(targetId, tipo) {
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
                    .setCustomId(`dinero_filtro_${targetId}${i ? "_2" : ""}`)
                    .setPlaceholder(i ? "Más tipos" : "Filtrar por tipo")
                    .addOptions(opciones.slice(i, i + 25)),
            ),
        );
    }
    return selectores;
}

/** Los botones de navegación de Movimientos: página anterior, siguiente, volver y exportar si es propio. */
function navMovimientos(viewerId, targetId, tipo, pagina, paginas) {
    const nav = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`dinero_mov_${tipo}_${pagina - 1}_${targetId}`)
            .setLabel("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina <= 0),
        new ButtonBuilder()
            .setCustomId(`dinero_mov_${tipo}_${pagina + 1}_${targetId}`)
            .setLabel("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina >= paginas - 1),
        botonVolver(viewerId, targetId),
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

/** Historial de movimientos de `targetId` con filtro por tipo (`todo` = sin filtro) y páginas. */
function buildMovimientos(viewerId, targetId, tipo = "todo", pagina = 0, { sinDibujo = false } = {}) {
    // Con la economía oculta no se enseñan movimientos ni se dibuja la línea de otra persona.
    if (!privacidad.puedeVer(viewerId, targetId)) {
        return pantalla({
            color: 0x95a5a6,
            titulo: "## 📜 Movimientos",
            bloques: [`<@${targetId}> ha ocultado su economía. 🙈`],
            filas: [botonVolver(viewerId, targetId), filaPestanasPerfil(viewerId, targetId, "eco")],
        });
    }
    const filtro = tipo === "todo" ? null : tipo;
    const { total, filas } = dinero.movimientos(targetId, { tipo: filtro, limite: POR_PAGINA, offset: pagina * POR_PAGINA });
    const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
    const lineas = filas.map((m) => {
        const cuando = new Date(m.fecha).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        const icono = (dinero.TIPOS[m.tipo] || "📦").split(" ")[0];
        return `${icono} \`${cuando}\` ${m.descripcion} · **${signo(m.cantidad)}**`;
    });
    const evolucion = patrimonioDiario.evolucion(targetId);
    const titulo = `Movimientos${filtro ? ` · ${dinero.TIPOS[filtro]}` : ""}${viewerId === targetId ? "" : ` de <@${targetId}>`}`;
    const imagen =
        !sinDibujo && evolucion
            ? metaMovimientos({
                  datos: { puntos: evolucion.puntos, neto: evolucion.neto, propio: viewerId === targetId },
                  extraTitulo: `📜 ${titulo}`,
                  sinImagen: () => buildMovimientos(viewerId, targetId, tipo, pagina, { sinDibujo: true }),
              })
            : null;
    return pantalla({
        color: 0x95a5a6,
        titulo: `## 📜 ${titulo}`,
        bloques: [bloqueEvolucionDinero(evolucion, viewerId === targetId), lineas.join("\n") || "No hay movimientos."].filter(Boolean),
        pie: `-# Página ${pagina + 1} de ${paginas} · ${total} movimientos`,
        filas: [...selectoresMovimientos(targetId, tipo), navMovimientos(viewerId, targetId, tipo, pagina, paginas)],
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

function buildElegirDestinatario(viewerId) {
    return pantalla({
        color: 0x3498db,
        titulo: "## 💸 Transferir",
        bloques: ["¿A quién? Se transfiere de tu 💵 efectivo al suyo."],
        filas: [
            new ActionRowBuilder().addComponents(
                new UserSelectMenuBuilder()
                    .setCustomId("dinero_transferir_a")
                    .setPlaceholder("Elige a quién")
                    .setMinValues(1)
                    .setMaxValues(1),
            ),
            new ActionRowBuilder().addComponents(botonVolver(viewerId, viewerId)),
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
