// Símbolos de la tragaperras: emoji con el que se guardan en el historial y su valor, peso y nombre.
// Sin base de datos ni lógica: lo usan las reglas (systems/casino/tragaperras) y el dibujo de los carretes.
const SIMBOLOS = {
    "🍒": { valor: 2, peso: 30, nombre: "Cereza" }, // Común
    "🍋": { valor: 3, peso: 25, nombre: "Limón" }, // Común
    "🍊": { valor: 4, peso: 20, nombre: "Naranja" }, // Común
    "🍇": { valor: 5, peso: 15, nombre: "Uvas" }, // Poco común
    "🔔": { valor: 8, peso: 10, nombre: "Campana" }, // Raro
    "💎": { valor: 15, peso: 5, nombre: "Diamante" }, // Muy raro
    "⭐": { valor: 25, peso: 3, nombre: "Estrella" }, // Épico
    "7️⃣": { valor: 50, peso: 2, nombre: "Siete" }, // Legendario (JACKPOT!)
};

const ORDEN = Object.keys(SIMBOLOS);

module.exports = { SIMBOLOS, ORDEN };
