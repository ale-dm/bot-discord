// Selectores de la ruleta del panel de casino: el tipo de apuesta, la docena, el número exacto y el importe, en texto
// ordenado y con el rojo de la ruleta. Solo construyen mensajes; la tirada la juega juegos/casino/ruleta.
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    StringSelectMenuBuilder,
    TextDisplayBuilder,
} = require("discord.js");
const { backBtn, filaMontos, filaSacar, getSaldo, textoEfectivo } = require("./casinoComun");
const { ultimosNumeros, CALLES } = require("../systems/casino/ruleta");
const { aV2 } = require("./v2");

const COLOR_RULETA = 0xc8232c;
const EMOJI_COLOR = { rojo: "🔴", negro: "⚫", verde: "🟢" };

function filaVolverRuleta(label) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("casino_ruleta").setLabel(label).setStyle(ButtonStyle.Secondary),
        backBtn(),
    );
}

const textoV2 = (contenido) => new TextDisplayBuilder().setContent(contenido);

/** «Últimos números: 🔴 7 · ⚫ 12 · 🟢 0 …» (el más reciente primero), o que aún no hay tiradas (#458). */
function lineaUltimosNumeros() {
    const numeros = ultimosNumeros(10);
    const lista = numeros.map((x) => `${EMOJI_COLOR[x.color]} ${x.n}`).join(" · ");
    if (!lista) return "🎡 **Últimos números:** aún no hay tiradas.";
    return `🎡 **Últimos números** (el más reciente primero): ${lista}`;
}

function contenedorRuleta(titulo, lineas) {
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_RULETA);
    contenedor.addTextDisplayComponents(textoV2(`## ${titulo}`));
    contenedor.addTextDisplayComponents(textoV2(lineas));
    return contenedor;
}

/** Ruleta, paso 1: tipo de apuesta. */
function buildPickRuleta(userId) {
    const tipos = [
        { label: "🔴 Rojo (×2)", value: "color_rojo" },
        { label: "⚫ Negro (×2)", value: "color_negro" },
        { label: "Par (×2)", value: "paridad_par" },
        { label: "Impar (×2)", value: "paridad_impar" },
        { label: "Bajo 1-18 (×2)", value: "mitad_bajo" },
        { label: "Alto 19-36 (×2)", value: "mitad_alto" },
        { label: "🎲 Docenas (×3)", value: "docenas" },
        { label: "🔢 Número exacto (×36)", value: "numero" },
        { label: "🛣️ Calle (×12)", value: "calle" },
    ];
    const mkBtn = (t) => new ButtonBuilder().setCustomId(`casino_pick_ruleta_${t.value}`).setLabel(t.label).setStyle(ButtonStyle.Secondary);
    const contenedor = contenedorRuleta(
        "🎡 Ruleta — Elige tipo de apuesta",
        `${textoEfectivo(getSaldo(userId))}\n${lineaUltimosNumeros()}\n\nSelecciona el tipo antes de elegir cantidad:`,
    );
    contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(tipos.slice(0, 4).map(mkBtn)));
    contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(tipos.slice(4).map(mkBtn)));
    contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(backBtn()));
    return aV2({ components: [contenedor] });
}

/** Ruleta, paso 1b: qué docena. */
function buildPickDocenas(userId) {
    const docenas = [
        { label: "1ª Docena  1-12  (×3)", value: "docena_1" },
        { label: "2ª Docena 13-24 (×3)", value: "docena_2" },
        { label: "3ª Docena 25-36 (×3)", value: "docena_3" },
    ];
    const docRow = new ActionRowBuilder().addComponents(
        ...docenas.map((d) =>
            new ButtonBuilder().setCustomId(`casino_pick_ruleta_${d.value}`).setLabel(d.label).setStyle(ButtonStyle.Secondary),
        ),
    );
    const contenedor = contenedorRuleta("🎡 Ruleta — Docenas", `${textoEfectivo(getSaldo(userId))}\n${lineaUltimosNumeros()}`);
    contenedor.addActionRowComponents(docRow);
    contenedor.addActionRowComponents(filaVolverRuleta("◄ Tipos"));
    return aV2({ components: [contenedor] });
}

// Número exacto en dos pasos (#310, grupo G6): el rango, y luego el número en un desplegable. El 0 va solo, y cada
// docena tiene 12 números, que sí caben en un desplegable (Discord admite 25).
const RANGOS_NUMERO = [
    { label: "0", inicio: 0, fin: 0 },
    { label: "1–12", inicio: 1, fin: 12 },
    { label: "13–24", inicio: 13, fin: 24 },
    { label: "25–36", inicio: 25, fin: 36 },
];

/** Ruleta, número exacto, paso 1: el rango del número (botones, uno por cada RANGOS_NUMERO). */
function buildPickRangoNumero(userId) {
    const rangos = new ActionRowBuilder().addComponents(
        RANGOS_NUMERO.map((r, grupo) =>
            new ButtonBuilder().setCustomId(`casino_pick_ruleta_rango_${grupo}`).setLabel(r.label).setStyle(ButtonStyle.Secondary),
        ),
    );
    const contenedor = contenedorRuleta(
        "🎡 Ruleta — Número exacto",
        `Elige el rango del número (cobra ×36).\n${textoEfectivo(getSaldo(userId))}\n${lineaUltimosNumeros()}`,
    );
    contenedor.addActionRowComponents(rangos);
    contenedor.addActionRowComponents(filaVolverRuleta("◄ Tipos"));
    return aV2({ components: [contenedor] });
}

/** Ruleta, número exacto, paso 2: el número del rango elegido. El 0 va directo al importe. */
function buildPickNumeroRuleta(userId, grupo) {
    const rango = RANGOS_NUMERO[grupo];
    if (!rango) return buildPickRangoNumero(userId);
    if (grupo === 0) return buildPickMontoRuleta(userId, "numero", 0);

    const numeros = [];
    for (let n = rango.inicio; n <= rango.fin; n++) numeros.push({ label: String(n), value: String(n) });
    const desplegable = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("casino_ruleta_numero_sel")
            .setPlaceholder(`Número del ${rango.label}`)
            .addOptions(numeros),
    );
    const volver = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("casino_pick_ruleta_numero").setLabel("◄ Rangos").setStyle(ButtonStyle.Secondary),
        backBtn(),
    );
    const contenedor = contenedorRuleta(
        "🎡 Ruleta — Número exacto",
        `Elige el número del ${rango.label} (cobra ×36).\n${textoEfectivo(getSaldo(userId))}\n${lineaUltimosNumeros()}`,
    );
    contenedor.addActionRowComponents(desplegable);
    contenedor.addActionRowComponents(volver);
    return aV2({ components: [contenedor] });
}

/** Ruleta, calle, paso 1: qué fila del tapete (desplegable de las 12 calles; el valor es su primer número). */
function buildPickCalle(userId) {
    const desplegable = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("casino_ruleta_calle_sel")
            .setPlaceholder("Elige la calle")
            .addOptions(CALLES.map((c) => ({ label: `${c}-${c + 1}-${c + 2}`, value: String(c) }))),
    );
    const contenedor = contenedorRuleta(
        "🎡 Ruleta — Calle",
        `Tres números seguidos de una fila del tapete (cobra ×12).\n${textoEfectivo(getSaldo(userId))}\n${lineaUltimosNumeros()}`,
    );
    contenedor.addActionRowComponents(desplegable);
    contenedor.addActionRowComponents(filaVolverRuleta("◄ Tipos"));
    return aV2({ components: [contenedor] });
}

function descripcionApuesta(tipo, valor) {
    if (tipo === "numero") return `Número: **${valor}** (×36)`;
    if (tipo === "calle") return `Calle: **${Number(valor)}-${Number(valor) + 1}-${Number(valor) + 2}** (×12)`;
    if (tipo === "color") return `Color: **${valor}** (×2)`;
    if (tipo === "paridad") return `Paridad: **${valor}** (×2)`;
    if (tipo === "mitad") return `Mitad: **${valor === "bajo" ? "Bajo 1-18" : "Alto 19-36"}** (×2)`;
    if (tipo === "docena") return `Docena: **${valor}ª** (×3)`;
    return `Tipo: **${tipo} ${valor}**`;
}

/** Ruleta, paso 2: importe (casino_play_ruleta_{importe}_{tipo}_{valor}). */
function buildPickMontoRuleta(userId, tipo, valor) {
    const saldo = getSaldo(userId);
    const contenedor = contenedorRuleta(
        "🎡 Elige tu apuesta",
        `${descripcionApuesta(tipo, valor)}\n${textoEfectivo(saldo)}\n${lineaUltimosNumeros()}`,
    );
    contenedor.addActionRowComponents(filaMontos(saldo, (m) => `casino_play_ruleta_${m}_${tipo}_${valor}`));
    contenedor.addActionRowComponents(
        filaSacar(
            userId,
            `casino_pick_ruleta_${tipo}_${valor}`,
            new ButtonBuilder().setCustomId("casino_ruleta").setLabel("◄ Cambiar tipo").setStyle(ButtonStyle.Secondary),
            backBtn(),
        ),
    );
    return aV2({ components: [contenedor] });
}

module.exports = {
    COLOR_RULETA,
    buildPickRuleta,
    buildPickCalle,
    buildPickDocenas,
    buildPickRangoNumero,
    buildPickNumeroRuleta,
    buildPickMontoRuleta,
};
