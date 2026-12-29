// Pantalla de 💰 Economía por secciones que se abren (#1257): portada corta con el índice y una pantalla por
// sección. Las piezas comunes de secciones están en `perfil/secciones.js`; los datos llegan ya calculados.
const { ButtonStyle } = require("discord.js");
const { boton, texto } = require("./v2Comun");
const { fila, bloque, cabeceraSeccion, indiceSecciones } = require("./perfil/secciones");
const { fmtNumero } = require("../core/formato");
const privacidad = require("../systems/privacidadEconomia");
const { camposResumen, textoPrestamo, lineasPatrimonio, textoPrevision, lineasEvolucion, lineasCartera } = require("./economiaCampos");

const SECCIONES = {
    mover: { titulo: "💸 Mover y guardar", resumen: "Ingresar, sacar y transferir." },
    retos: { titulo: "🎯 Retos y ajustes", resumen: "Encargos, invitaciones y negocios." },
    seguridad: { titulo: "🛡️ Seguridad y ahorro", resumen: "Límite de pérdidas, seguro, depósito y ocultar." },
    evolucion: {
        titulo: "📈 Evolución y patrimonio",
        resumen: "Últimos 30 días (📜 Movimientos), patrimonio y próximo cobro.",
    },
    fuera: { titulo: "🧾 Fuera del gráfico", resumen: "Dinero negro, casino, objetos y cartera." },
};
const ABIERTAS = Object.keys(SECCIONES);
const AJENAS = new Set(["evolucion", "fuera"]);

function seccionAbierta(seccion, propio) {
    if (!seccion || !ABIERTAS.includes(seccion)) return null;
    return propio || AJENAS.has(seccion) ? seccion : null;
}

const idSeccion = (viewerId, targetId, seccion = null) =>
    seccion ? `perfil_ecosec_${viewerId}_${targetId}_${seccion}` : `perfil_ecosec_${viewerId}_${targetId}`;

const conSeccion = (id, seccion) => `${id}_sec_${seccion}`;

function filaPrestamo(prestamo, { propio, seccion }) {
    const resumen = textoPrestamo(prestamo);
    if (!resumen) return null;
    const customId = seccion ? conSeccion("dinero_prestamo_devolver", seccion) : "dinero_prestamo_devolver";
    const accesorio = propio ? boton(customId, `🧙 Devolver ${fmtNumero(prestamo.falta)} al Duende`, ButtonStyle.Success) : null;
    return fila({ titulo: "🧙 Préstamo del Duende", resumen, boton: accesorio });
}

function filasMover(d) {
    const sec = d.seccion;
    const accion = (id, label, style, disabled = false) => boton(conSeccion(id, sec), label, style, disabled);
    return [
        fila({
            titulo: "🏦 Ingresar",
            resumen: "Pasa efectivo al banco para guardarlo.",
            boton: accion("dinero_ingresar", "🏦 Ingresar", ButtonStyle.Primary, d.c.efectivo <= 0),
        }),
        fila({
            titulo: "💵 Sacar",
            resumen: "Saca dinero del banco a tu efectivo.",
            boton: accion("dinero_sacar", "💵 Sacar", ButtonStyle.Success, d.c.banco <= 0),
        }),
        fila({
            titulo: "💸 Transferir",
            resumen: "Envía dinero a otra persona.",
            boton: accion("dinero_transferir", "💸 Transferir", ButtonStyle.Secondary, d.c.efectivo <= 0),
        }),
    ];
}

function filasRetos(d) {
    return [
        fila({
            titulo: "📋 Encargos",
            resumen: "Tres retos nuevos cada lunes; la recompensa se cobra sola.",
            boton: boton(conSeccion("encargos_ver", d.seccion), "📋 Encargos", ButtonStyle.Primary),
        }),
        fila({
            titulo: "📨 Invitaciones",
            resumen: "Tus invitados, lo cobrado y el próximo hito.",
            boton: boton(
                conSeccion(`perfil_eco_invitaciones_${d.viewerId}_${d.targetId}`, d.seccion),
                "📨 Invitaciones",
                ButtonStyle.Secondary,
            ),
        }),
        fila({
            titulo: "🏪 Negocios",
            resumen: "Compra, mejora y vende negocios; limpia dinero negro.",
            boton: boton(conSeccion("dinero_negocios", d.seccion), "🏪 Negocios", ButtonStyle.Secondary),
        }),
    ];
}

function filaOcultar(d) {
    const oculta = privacidad.oculta(d.viewerId);
    const titulo = oculta ? "👁️ Enseñar mi economía y rankings" : "🙈 Ocultar mi economía y rankings";
    const resumen = oculta ? "Los demás volverán a ver tu dinero y en el ranking." : "Los demás no verán tu dinero ni en el ranking.";
    return fila({
        titulo,
        resumen,
        boton: boton(conSeccion(`dinero_privada_${oculta ? 0 : 1}`, d.seccion), titulo, ButtonStyle.Secondary),
    });
}

function filasSeguridad(d) {
    return [
        fila({
            titulo: "🛡️ Límite de pérdidas",
            resumen: "Tope de lo que puedes perder por día o por semana.",
            boton: boton(conSeccion("dinero_limite", d.seccion), "🛡️ Límite de pérdidas", ButtonStyle.Secondary),
        }),
        fila({
            titulo: "🛡️ Seguro antirrobo",
            resumen: "Protege tu dinero si te roban.",
            boton: boton(conSeccion("dinero_seguro", d.seccion), "🛡️ Seguro antirrobo", ButtonStyle.Secondary),
        }),
        fila({
            titulo: "📈 Depósito",
            resumen: "Guarda dinero del banco a plazo con interés.",
            boton: boton(conSeccion("dinero_deposito", d.seccion), "📈 Depósito", ButtonStyle.Secondary),
        }),
        filaOcultar(d),
    ];
}

function filasEvolucion(d) {
    const movimientos = boton(conSeccion(`dinero_mov_todo_0_${d.targetId}`, d.seccion), "📜 Movimientos", ButtonStyle.Secondary);
    const lineas = lineasEvolucion(d.e);
    const filaDias = lineas
        ? fila({ titulo: "📈 Últimos 30 días", resumen: lineas, boton: movimientos })
        : fila({
              titulo: "📜 Movimientos",
              resumen: d.propio ? "Historial de tus movimientos." : "Historial de sus movimientos.",
              boton: movimientos,
          });
    const elementos = [filaDias, bloque("🏦 Patrimonio", lineasPatrimonio(d.r))];
    const prevision = d.propio ? textoPrevision(d.p) : null;
    if (prevision) elementos.push(bloque("⏳ Próximo cobro de patrimonio", prevision));
    return elementos;
}

function filasFuera(d) {
    const elementos = [];
    if (d.c.negro > 0) {
        elementos.push(
            fila({
                titulo: "🥷 Dinero negro",
                resumen: `**${fmtNumero(d.c.negro)}** 🪙`,
                boton: boton("dinero_info", "ℹ️", ButtonStyle.Secondary),
            }),
        );
    }
    elementos.push(
        bloque("🎰 Casino", `Ganado **+${fmtNumero(d.ganado)}** 🪙 · perdido **-${fmtNumero(d.perdido)}** 🪙`),
        bloque("🎒 Objetos", `**${fmtNumero(d.objetos)}**`),
    );
    const lineas = lineasCartera(d.cartera);
    if (lineas.length) {
        if (d.sinDibujo) lineas.push(`Total ≈ **${fmtNumero(Math.floor(d.cartera.total))}** 🪙`);
        elementos.push(bloque("💹 Cartera cripto", lineas));
    }
    return elementos;
}

const CONSTRUCTORES = {
    mover: filasMover,
    retos: filasRetos,
    seguridad: filasSeguridad,
    evolucion: filasEvolucion,
    fuera: filasFuera,
};

function elementosPortada(d) {
    const ids = d.propio ? ABIERTAS : ABIERTAS.filter((id) => AJENAS.has(id));
    const entradas = ids.map((id) => ({
        ...SECCIONES[id],
        id,
        resumen: id === "fuera" && d.propio ? `ℹ️ ${SECCIONES[id].resumen}` : SECCIONES[id].resumen,
    }));
    return indiceSecciones({
        intro: d.propio ? "Elige qué parte de tu economía quieres ver." : "Elige qué parte de su economía quieres ver.",
        entradas,
        customIdDe: (entrada) => idSeccion(d.viewerId, d.targetId, entrada.id),
    });
}

function elementosSeccion(d) {
    const definicion = SECCIONES[d.seccion];
    const cabecera = cabeceraSeccion({
        titulo: definicion.titulo,
        customId: idSeccion(d.viewerId, d.targetId),
    });
    return [cabecera, ...CONSTRUCTORES[d.seccion](d)];
}

/** Piezas de la pantalla (sin las pestañas ni Más): cabecera, aviso, índice o sección y préstamo. */
function elementosEconomia(d) {
    const elementos = [];
    if (d.sinDibujo) elementos.push(texto(`## 💰 Economía · ${d.nombre}`));
    if (d.aviso) elementos.push(texto(d.aviso));
    if (d.sinDibujo) elementos.push(texto(camposResumen(d.c, d.patrimonioNeto)));
    elementos.push(...(d.seccion ? elementosSeccion(d) : elementosPortada(d)));
    const prestamo = filaPrestamo(d.prestamo, { propio: d.propio, seccion: d.seccion });
    if (prestamo) elementos.push(prestamo);
    return elementos;
}

module.exports = { SECCIONES, ABIERTAS, seccionAbierta, idSeccion, elementosEconomia };
