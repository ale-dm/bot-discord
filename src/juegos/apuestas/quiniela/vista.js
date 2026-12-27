// Lo que se ve de la quiniela (#1011) en Components V2: la quiniela de una competición (o el aviso de que no hay, con
// el botón de crearla para admins), sus partidos como bloques claros y los botones de apostar. Lo usan el comando
// (quiniela.js) y el botón Refrescar (quiniela/botones.js), así que no dependen uno del otro (#474).
const { ButtonStyle, MessageFlags } = require("discord.js");
const servicio = require("./servicio");
const { DEPORTES } = require("../../../services/oddsApi");
const { minimoAciertosQuiniela } = require("../../../systems/apuestas/liquidacion");
const { cierreDeLaJornada } = require("../../../systems/apuestas/quinielaReglas");
const { lineaQuiniela } = require("../../../paneles/misJugadas");
const { filaPestanas } = require("../../../paneles/pestanasJuegos");
const { esAdmin } = require("../../../core/permisos");
const { COLOR_QUINIELA, boton, contenedor, edicionV2, fila, recortar, separador, texto, v2 } = require("../../../paneles/v2Comun");

const TEXTO_PIE = "-# 1 = Local, X = Empate, 2 = Visitante";

// La quiniela sin partido abierto: aviso (y botón de crearla, si es admin) con sus pestañas.
function vistaSinQuiniela(interaction, deporte, deporteSeleccionado, isAdmin) {
    const c = contenedor(0x95a5a6);
    c.addTextDisplayComponents(texto(`## 🧾 Quiniela ${deporte.name}`));
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(
        texto(
            "No hay quiniela activa para este deporte.\n\n" +
                (isAdmin
                    ? "Como admin, puedes crear una jornada con los próximos 10 partidos."
                    : "Pide a un admin que cree la quiniela de la jornada."),
        ),
    );
    c.addSeparatorComponents(separador());
    if (isAdmin) {
        c.addActionRowComponents(fila(boton(`quiniela_crear_${deporteSeleccionado}`, "🛠️ Crear quiniela", ButtonStyle.Primary)));
    }
    c.addActionRowComponents(filaPestanas(interaction.user.id, "apuestas"));
    return v2(c);
}

function textoInfo(partidos, bote, tuya) {
    const cerrada = Boolean(cierreDeLaJornada(partidos));
    return (
        (tuya ? "" : "Rellena la quiniela partido a partido con botones **1 / X / 2**.\n\n") +
        `💰 Bote actual: **${bote}** monedas\n` +
        `🏆 El 90 % se reparte entre quien más acierte, con **${minimoAciertosQuiniela(partidos.length)}** aciertos ` +
        "como mínimo (si nadie llega, se devuelve lo apostado)." +
        (cerrada ? "\n\n🔒 La quiniela ya está cerrada." : "")
    );
}

function textoPartido(p, index, tuya) {
    const base = `**${p.orden}. ${recortar(p.home_team, 50)} vs ${recortar(p.away_team, 50)}**`;
    if (!tuya) return base;
    const linea = tuya.detalle.lineas[index];
    if (!linea) return base;
    const marca = linea.acierto === null ? "⏳" : linea.acierto ? "✅" : "❌";
    return `${base}\n-# tu pronóstico: ${linea.pick} ${marca}`;
}

function filaBotonesQuiniela(interaction, quiniela, tuya, deporteSeleccionado, cerrada) {
    return fila(
        tuya
            ? boton(`misapuestas_activas_${interaction.user.id}`, "📋 Mis jugadas", ButtonStyle.Primary)
            : boton(`quiniela_apostar_${quiniela.id}`, "🎟️ Apostar quiniela", ButtonStyle.Success, cerrada),
        boton(`quiniela_refrescar_${deporteSeleccionado}`, "🔄 Refrescar"),
        boton(`apuestas_pagina_${deporteSeleccionado}_1`, "⚽ Partidos"),
    );
}

// La quiniela abierta: sus partidos, el bote, tu quiniela si ya has apostado y los botones de apostar.
function vistaQuiniela(interaction, { quiniela, partidos, bote, tuya }, deporte, deporteSeleccionado) {
    const cerrada = Boolean(cierreDeLaJornada(partidos));
    const c = contenedor(COLOR_QUINIELA);
    c.addTextDisplayComponents(texto(`## 🧾 ${quiniela.jornada} — ${deporte.name}`));
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(texto(textoInfo(partidos, bote, tuya)));
    c.addSeparatorComponents(separador());
    partidos.forEach((p, index) => {
        if (index > 0) c.addSeparatorComponents(separador());
        c.addTextDisplayComponents(texto(textoPartido(p, index, tuya)));
    });
    if (tuya) {
        c.addSeparatorComponents(separador());
        c.addTextDisplayComponents(texto(`**🎟️ Tu quiniela (${tuya.cantidad} 🪙)**\n${lineaQuiniela(tuya.detalle)}`));
    }
    c.addTextDisplayComponents(texto(TEXTO_PIE));
    c.addActionRowComponents(filaBotonesQuiniela(interaction, quiniela, tuya, deporteSeleccionado, cerrada));
    c.addActionRowComponents(filaPestanas(interaction.user.id, "apuestas"));
    return v2(c);
}

/** Muestra la quiniela de una competición (la de `deporteForzado` si viene del botón Refrescar, que sustituye el mensaje). */
async function mostrar(interaction, deporteForzado = null) {
    const deporteSeleccionado = deporteForzado || interaction.options?.getString?.("deporte") || "laliga";
    const responder = (payload) =>
        deporteForzado && interaction.isButton?.() ? interaction.update(edicionV2(payload)) : interaction.reply(payload);
    const deporte = DEPORTES[deporteSeleccionado];

    if (!deporte) {
        await interaction.reply({ content: "❌ Deporte no válido.", flags: MessageFlags.Ephemeral });
        return;
    }

    const datos = servicio.datosDeVista(deporteSeleccionado, interaction.user.id);
    if (!datos) {
        await responder(vistaSinQuiniela(interaction, deporte, deporteSeleccionado, esAdmin(interaction)));
        return;
    }
    await responder(vistaQuiniela(interaction, datos, deporte, deporteSeleccionado));
}

module.exports = { mostrar, vistaQuiniela, vistaSinQuiniela };
