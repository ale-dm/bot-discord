// 🔁 Repetir la última lectura de /voz (#663): vuelve a encolar la misma frase con la misma voz y velocidad,
// como lectura de quien pulsa, sin duplicarla si ya está sonando o esperando en la cola.
const { createLogger } = require("../../core/logger");
const { efimero } = require("../../discord/respuestas");
const tts = require("../../systems/tts");
const vozUltima = require("../../systems/vozUltima");
const { quienDe } = require("./comun");

const log = createLogger("Voz");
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
    const avisar = (content) =>
        Promise.resolve(respondida)
            .then(() => interaction.followUp(efimero(content)))
            .catch((e) => log.warn(`No pude avisar de una lectura repetida en ${guildId}: ${e.message}`));
    const r = sistema.encolar(
        guildId,
        {
            texto: ultima.texto,
            voz: ultima.voz,
            ...(ultima.efecto && { efecto: ultima.efecto }),
            ...(ultima.sonido && { sonido: ultima.sonido, miembro: interaction.member }),
            usuarioId: interaction.user?.id,
            autor: quienDe(interaction),
            canal: interaction.member?.voice?.channel ?? null,
            origen: "tts",
            avisar,
        },
        deps.ttsDeps || {},
    );
    if (!r.ok) return interaction.reply(efimero(r.motivo));
    const content = r.arranca ? AVISO_REPITIENDO : `🔁 Añadido a la cola (posición ${r.posicion})`;
    respondida = interaction.reply(efimero(content));
    await respondida;
}

module.exports = { AVISO_SIN_LECTURA, AVISO_YA_EN_COLA, AVISO_REPITIENDO, repetir };
