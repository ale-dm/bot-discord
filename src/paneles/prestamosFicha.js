// 🤝 Ficha de un préstamo entre jugadores y DM de propuesta (#1325): cabecera dibujada con los dos avatares o el
// sobre, cantidades y vencimiento a la vista, «Pagar todo» con su importe y respuesta sin imagen si el dibujo falla.
const { ActionRowBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, escapeMarkdown } = require("discord.js");
const prestamos = require("../systems/prestamosJugadores");
const { fmtNumero, ts, recortar: recorte } = require("../core/formato");
const { quitarMenciones } = require("../panelSonidos/v2");
const { boton, texto, fila } = require("./v2Comun");
const { pantalla } = require("./perfil/pantallaV2");
const tiendaDibujo = require("./tiendaDibujo");
const { conLimite, cargarAvatar, obtenerMiembro, urlAvatar } = require("./perfil/imagenBase");
const { nombreDePerfil } = require("./perfil/basicos");
const { COLOR_PRESTAMOS, ESTADO, estadoPlano, nombreDeUsuario, metaCabeceraPropuesta } = require("./prestamosComun");

const sinMenciones = (valor) =>
    quitarMenciones(String(valor ?? ""))
        .replace(/\s+/g, " ")
        .trim();
const limpiarNombre = (valor, respaldo = "") => escapeMarkdown(sinMenciones(valor)).trim() || respaldo;
const nombreDibujo = (valor, respaldo = "") => sinMenciones(valor) || respaldo;

/** Apodo y avatar de una persona para la ficha, sin bloquear más de lo debido: si falla o tarda sale la inicial. */
async function resolverPersona(interaction, userId) {
    const id = String(userId);
    let member = null;
    if (interaction?.guild) {
        try {
            member = await conLimite(obtenerMiembro(interaction.guild, id), 1000, "miembro");
        } catch {
            member = null;
        }
    }
    if (!member && String(interaction?.user?.id) === id && interaction?.member) member = interaction.member;
    let user = member?.user || null;
    if (!user && String(interaction?.user?.id) === id) user = interaction.user;
    if (!user) user = interaction?.client?.users?.cache?.get?.(id) || null;
    const nombre = member ? nombreDePerfil(member, id) : user ? nombreDeUsuario(user, id) : id;
    const avatarUrl =
        urlAvatar(member) || (typeof user?.displayAvatarURL === "function" ? user.displayAvatarURL({ size: 128, extension: "png" }) : null);
    const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
    return { nombre, avatarUrl, avatar };
}

/** Meta de la ficha dibujada de un préstamo, con su respaldo sin dibujo si falla. */
function metaFichaPrestamo({ prestamo, viewerId, sinImagen }) {
    const p = prestamo;
    return {
        tipo: "imagen",
        etiqueta: "ficha del préstamo",
        prefijo: "prestamo-ficha",
        descripcion: `Ficha del préstamo #${p.id}`,
        permitirSinGuild: true,
        async preparar(interaction) {
            const [a, b] = await Promise.all([resolverPersona(interaction, p.prestamista), resolverPersona(interaction, p.prestatario)]);
            const soyDeudor = String(p.prestatario) === String(viewerId);
            const nombreA = nombreDibujo(a.nombre, String(p.prestamista));
            const nombreB = nombreDibujo(b.nombre, String(p.prestatario));
            const detalle = soyDeudor ? `De ${nombreA} a ti` : `De ti a ${nombreB}`;
            const datos = {
                id: p.id,
                estado: p.estado,
                estadoClave: p.estado,
                cantidad: p.cantidad,
                interes_pct: p.interes_pct,
                total: p.total,
                pagado: p.pagado,
                falta: p.falta,
                plazo_dias: p.plazo_dias,
                creado_en: p.creado_en,
                vence_en: p.vence_en,
                cerrado_en: p.cerrado_en,
                viewerId: String(viewerId),
                titulo: `PRÉSTAMO #${p.id}`,
                detalle,
                estadoTexto: estadoPlano(p.estado),
                nombreA,
                nombreB,
                avatarUrlA: a.avatarUrl || "",
                avatarUrlB: b.avatarUrl || "",
                avatarA: Boolean(a.avatar),
                avatarB: Boolean(b.avatar),
            };
            return {
                datos,
                dibujo: {
                    titulo: datos.titulo,
                    detalle,
                    estado: datos.estadoTexto,
                    estadoClave: p.estado,
                    nombreA,
                    nombreB,
                    avatarA: a.avatar,
                    avatarB: b.avatar,
                },
                cachear: !(a.avatarUrl && !a.avatar) && !(b.avatarUrl && !b.avatar),
            };
        },
        png: (dibujoDatos) => tiendaDibujo.renderizarPrestamo(dibujoDatos),
        sinImagen,
    };
}

/** La línea del pie de la ficha: vencimiento o caducidad (o el plazo si es un préstamo antiguo sin fecha). */
function notaFecha(p) {
    if (p.estado === "propuesto") {
        if (p.creado_en) {
            const caduca = Number(p.creado_en) + prestamos.CADUCA_PROPUESTA_MS;
            return `Plazo: **${p.plazo_dias}** días desde que se acepte. La propuesta caduca ${ts(caduca, "f")} (${ts(caduca)}).`;
        }
        return `Plazo: **${p.plazo_dias}** días desde que se acepte.`;
    }
    if (["activo", "deuda"].includes(p.estado) && p.vence_en) {
        return `Vence ${ts(p.vence_en, "f")} (${ts(p.vence_en)}). Al vencer se cobra solo del banco y luego del efectivo; lo que no llegue queda como deuda.`;
    }
    if (p.cerrado_en) return `Cerrado ${ts(p.cerrado_en, "f")} (${ts(p.cerrado_en)}).`;
    if (p.vence_en) return `Vencía ${ts(p.vence_en, "f")} (${ts(p.vence_en)}).`;
    return `Plazo: **${p.plazo_dias}** días desde que se acepte.`;
}

/** El cuerpo de la ficha: cantidades, lo pagado y lo que falta, y el vencimiento a la vista. */
function cuerpoFicha(p) {
    return [
        "### 💰 Cantidades",
        `**Prestado:** ${fmtNumero(p.cantidad)} 🪙 al **${p.interes_pct} %** → devolver **${fmtNumero(p.total)}** 🪙`,
        `**Pagado:** ${fmtNumero(p.pagado)} 🪙 · **Falta:** **${fmtNumero(p.falta)}** 🪙`,
        "",
        `-# ${notaFecha(p)}`,
    ].join("\n");
}

/** Los botones de lo que puede hacer `userId` con este préstamo. */
function acciones(p, userId) {
    const soyDeudor = p.prestatario === String(userId);
    if (p.estado === "propuesto") {
        return soyDeudor
            ? [
                  boton(`prest_aceptar_${p.id}`, "✅ Aceptar", ButtonStyle.Success),
                  boton(`prest_rechazar_${p.id}`, "❌ Rechazar", ButtonStyle.Danger),
              ]
            : [boton(`prest_cancelar_${p.id}`, "✖️ Cancelar propuesta", ButtonStyle.Danger)];
    }
    if (soyDeudor && ["activo", "deuda"].includes(p.estado)) {
        return [
            boton(`prest_pagartodo_${p.id}`, `💸 Pagar todo (${fmtNumero(p.falta)})`, ButtonStyle.Success),
            boton(`prest_pagarparte_${p.id}`, "💰 Pagar una parte"),
        ];
    }
    return [];
}

/** Las filas de botones de la ficha: las acciones y «Volver» a la lista de entre jugadores. */
function filasFicha(p, userId) {
    const botones = acciones(p, userId);
    const volver = boton("prest_inicio", "⬅️ Volver");
    const soyDeudor = p.prestatario === String(userId);
    if (p.estado === "propuesto" && soyDeudor) return [fila(...botones), fila(volver)];
    if (p.estado === "propuesto") return [fila(...botones), fila(volver)];
    if (soyDeudor && ["activo", "deuda"].includes(p.estado)) return [fila(botones[0]), fila(botones[1], volver)];
    return [fila(volver)];
}

/** La ficha de un préstamo ya comprobado y con acceso para `userId`. */
function pantallaPrestamoDe(userId, p, aviso = "", { sinDibujo = false } = {}) {
    const titulo = `## 🤝 Préstamo #${p.id}\n-# De <@${p.prestamista}> a <@${p.prestatario}> · ${ESTADO[p.estado] || p.estado}`;
    const avisoTexto = aviso ? recorte(String(aviso), 1200) : "";
    const imagen = sinDibujo
        ? null
        : metaFichaPrestamo({
              prestamo: p,
              viewerId: userId,
              sinImagen: () => pantallaPrestamoDe(userId, p, aviso, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_PRESTAMOS,
        titulo,
        bloques: avisoTexto ? [avisoTexto] : [],
        elementos: [texto(cuerpoFicha(p))],
        filas: filasFicha(p, userId),
        ...(imagen ? { imagen } : {}),
    });
}

/** El DM que recibe quien puede aceptar la propuesta, con su cabecera dibujada del sobre. */
function dmPropuesta(p, { nombrePrestamista = null, sinDibujo = false } = {}) {
    const nombre = nombrePrestamista || String(p.prestamista);
    const nombreTexto = limpiarNombre(nombre, String(p.prestamista));
    const cuerpo = [
        "### 🤝 Te ofrecen un préstamo",
        "",
        `${nombreTexto} te presta **${fmtNumero(p.cantidad)}** 🪙 a tu banco.`,
        `Devolverás **${fmtNumero(p.total)}** 🪙 (**${p.interes_pct} %** de interés) en **${p.plazo_dias}** días.`,
        "",
        "-# Al vencer, el bot te lo cobra solo del banco y del efectivo; lo que no llegue queda como deuda. La propuesta caduca en 24 horas.",
    ].join("\n");
    const botones = acciones(p, p.prestatario);
    const imagen = sinDibujo
        ? null
        : metaCabeceraPropuesta({
              nombrePrestamista: nombreDibujo(nombre, String(p.prestamista)),
              sinImagen: () => dmPropuesta(p, { nombrePrestamista, sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_PRESTAMOS,
        elementos: [texto(cuerpo)],
        filas: botones.length ? [fila(...botones)] : [],
        ...(imagen ? { imagen } : {}),
    });
}

/** El formulario de pagar una parte. */
function modalPagar(p) {
    return new ModalBuilder()
        .setCustomId(`prest_modal_pagar_${p.id}`)
        .setTitle(`💰 Pagar el préstamo #${p.id}`)
        .addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId("cantidad")
                    .setLabel(`Cuánto pagas ahora (falta ${fmtNumero(p.falta)})`)
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(9)
                    .setRequired(true),
            ),
        );
}

module.exports = {
    metaFichaPrestamo,
    pantallaPrestamoDe,
    dmPropuesta,
    modalPagar,
};
