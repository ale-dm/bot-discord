// 🔊 Ajustes de voz de cada personalidad del Duende: velocidad, tono y volumen (porcentajes sobre lo normal; NULL = los
// globales del servidor). La voz en sí ya estaba en duende_personalidades.voz (#396). Ver systems/duende/vozAjustes.js.
const { addColumnIfMissing } = require("./index");

function up(db) {
    addColumnIfMissing(db, "duende_personalidades", "voz_velocidad", "INTEGER");
    addColumnIfMissing(db, "duende_personalidades", "voz_tono", "INTEGER");
    addColumnIfMissing(db, "duende_personalidades", "voz_volumen", "INTEGER");
}

module.exports = { up };
