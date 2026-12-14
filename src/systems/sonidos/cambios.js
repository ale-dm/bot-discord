// 📣 Avisa de que ha cambiado lo que enseña el panel de sonidos (alta, nombre, borrado, categoría o roles) (#766).
const { EventEmitter } = require("events");

const cambios = new EventEmitter();
const avisar = (guildId) => cambios.emit("cambio", String(guildId));

module.exports = { cambios, avisar };
