// 🔁 Repetir la última lectura de /voz (#663): vuelve a encolar la misma frase con la misma voz y velocidad,
// como lectura de quien pulsa, sin duplicarla si ya está sonando o esperando en la cola.
const { efimero } = require("../../discord/respuestas");
const tts = require("../../systems/tts");
const vozUltima = require("../../systems/vozUltima");
const { avisoPosterior, encolarLectura } = require("./encolar");

const AVISO_SIN_LECTURA = "🔁 No hay ninguna lectura reciente de /voz que repetir.";
const AVISO_YA_EN_COLA = "🔁 Esa lectura ya está sonando o en la cola.";
const AVISO_REPITIENDO = "🔁 Repitiendo la última lectura...";

const claveVoz = (v) => JSON.stringify([v?.voz ?? null, v?.velocidad ?? null, v?.tono ?? null, v?.volumen ?? null]);
const claveSonido = (s) => (s?.id != null ? String(s.id) : null);
const esLaMisma = (lectura, ultima) =>
    lectura.texto === ultima.texto &&
    claveVoz(lectura.voz) === claveVoz(ultima.voz) &&
    (lectura.efecto ?? null) === (ultima.efecto ?? null) &&
    claveSonido(lectura.sonido) === claveSonido(ultima.sonido);

/** ¿Esa lectura ya está sonando o esperando en la cola? */
function yaEnCola(guildId, ultima, sistema) {
    return (sistema.listar(guildId) || []).some((lectura) => esLaMisma(lectura, ultima));
}

/** 🔁 Repetir: encola la última lectura de /voz como lectura de quien pulsa y avisa en privado. */
async function repetir(interaction, deps = {}) {
    const guildId = interaction.guildId;
    const sistema = deps.tts || tts;
    const ultima = (deps.vozUltima || vozUltima).obtener(guildId, deps.ahora);
    if (!ultima) return interaction.reply(efimero(AVISO_SIN_LECTURA));
    if (yaEnCola(guildId, ultima, sistema)) return interaction.reply(efimero(AVISO_YA_EN_COLA));
    let respondida = null;
    const avisar = avisoPosterior(interaction, () => respondida, "una lectura repetida");
    const r = encolarLectura(interaction, sistema, deps, {
        texto: ultima.texto,
        voz: ultima.voz,
        efecto: ultima.efecto,
        sonido: ultima.sonido,
        avisar,
    });
    if (!r.ok) return interaction.reply(efimero(r.motivo));
    const content = r.arranca ? AVISO_REPITIENDO : `🔁 Añadido a la cola (posición ${r.posicion})`;
    respondida = interaction.reply(efimero(content));
    await respondida;
}

module.exports = { AVISO_SIN_LECTURA, AVISO_YA_EN_COLA, AVISO_REPITIENDO, repetir };
