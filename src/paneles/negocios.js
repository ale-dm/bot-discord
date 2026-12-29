// Pestaña 🏪 Negocios de /perfil → 💰 Economía: comprar y vender negocios (con dinero del banco) y depositar dinero
// negro para limpiarlo. Los datos, en systems/negocios; los botones dinero_negocio* los atiende src/perfil/dinero.
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const dinero = require("../systems/dinero");
const negocios = require("../systems/negocios");
const { fmtNumero } = require("../core/formato");
const { boton, texto } = require("./v2Comun");
const { bloque, conOrigen } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { ABIERTAS } = require("./economiaSecciones");

const EXPLICACION =
    "Los negocios se compran con dinero del **banco**. Cada uno blanquea una cantidad al día y da un ingreso diario " +
    "en efectivo. El dinero negro que depositas se limpia en **24 h**, repartido a lo largo del día, y al terminar pasa " +
    "al efectivo pagando impuesto como cualquier ingreso.";

// Opciones del menú por cada negocio del catálogo: el que se tiene, se puede mejorar (hasta el nivel 3) o vender; el que no, comprar.
function opcionesCompraVenta(e) {
    return Object.entries(negocios.CATALOGO).flatMap(([tipo, c]) => {
        const suyo = e.negocios.find((n) => n.tipo === tipo);
        if (!suyo) {
            return [
                {
                    label: `Comprar ${c.emoji} ${c.nombre}`.slice(0, 100),
                    description: `${fmtNumero(c.precio)} 🪙 del banco · blanquea ${fmtNumero(c.blanqueoDia)}/día`.slice(0, 100),
                    value: `comprar_${tipo}`,
                },
            ];
        }
        const opciones = [];
        if (suyo.nivel < negocios.NIVEL_MAX) {
            const siguiente = negocios.valoresDeNivel(tipo, suyo.nivel + 1);
            opciones.push({
                label: `Mejorar ${c.emoji} ${c.nombre} al nivel ${suyo.nivel + 1}`.slice(0, 100),
                description:
                    `${fmtNumero(negocios.costeDeMejora(tipo, suyo.nivel + 1))} 🪙 del banco · blanquea ${fmtNumero(siguiente.blanqueoDia)}/día`.slice(
                        0,
                        100,
                    ),
                value: `mejorar_${tipo}`,
            });
        }
        opciones.push({
            label: `Vender ${c.emoji} ${c.nombre}`.slice(0, 100),
            description: `Recuperas ${fmtNumero(Math.floor((suyo.pagado * negocios.VENTA_PCT) / 100))} 🪙 en el banco`,
            value: `vender_${tipo}`,
        });
        return opciones;
    });
}

function lineasNegocios(e) {
    return e.negocios.length
        ? e.negocios.map(
              (n) =>
                  `${n.emoji} **${n.nombre}** (nivel ${n.nivel}) · +${fmtNumero(n.ingresoDia)} 🪙/día · blanquea ${fmtNumero(n.blanqueoDia)}/día`,
          )
        : ["Todavía no tienes ningún negocio."];
}

function bloqueDinero(userId, e) {
    return bloque("📊 Tu dinero", [
        `🥷 Dinero negro **${fmtNumero(dinero.negro(userId))}** 🪙 · 🏦 Banco **${fmtNumero(dinero.banco(userId))}** 🪙 · 🧼 En limpieza **${fmtNumero(e.enLimpieza)}** 🪙`,
        `📅 Capacidad de hoy: usada **${fmtNumero(e.usadoHoy)}** de **${fmtNumero(e.capacidad)}** 🪙 · quedan **${fmtNumero(e.disponibleHoy)}**`,
        "Se reinicia a las 00:00, hora de Madrid.",
    ]);
}

function buildNegocios(userId, aviso = null, { origen = null } = {}) {
    const e = negocios.estado(userId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const seccion = origenValido || "retos";
    const menu = new StringSelectMenuBuilder()
        .setCustomId(conOrigen("dinero_negocio_elegir", origenValido))
        .setPlaceholder("Comprar o vender un negocio")
        .addOptions(opcionesCompraVenta(e));
    const depositar = boton(
        conOrigen("dinero_negocio_depositar", origenValido),
        "🧼 Depositar dinero negro",
        ButtonStyle.Primary,
        !e.negocios.length || dinero.negro(userId) <= 0,
    );
    const volver = boton(`perfil_ecosec_${userId}_${userId}_${seccion}`, "◀ Economía", ButtonStyle.Secondary);
    const info = boton(`perfil_negociosinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary);
    const elementos = [bloque("🏪 Tus negocios", lineasNegocios(e)), bloqueDinero(userId, e), new ActionRowBuilder().addComponents(menu)];
    if (aviso) elementos.unshift(texto(aviso));
    return pantalla({
        color: 0x16a085,
        titulo: "## 🏪 Negocios",
        elementos,
        filas: [new ActionRowBuilder().addComponents(depositar, volver, info)],
        usuarioId: userId,
    });
}

module.exports = { EXPLICACION, buildNegocios };
