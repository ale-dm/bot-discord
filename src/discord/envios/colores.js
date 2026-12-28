// 🎨 El color de nombre propio (#800): roles sin ningún permiso, uno por color, que se comparten. Van justo debajo del rol más
// alto del bot para que manden sobre los colores de los demás roles.
const { createLogger } = require("../../core/logger");

const log = createLogger("Colores");
const PREFIJO = "🎨 ";

const COLORES = {
    Rojo: 0xe74c3c,
    Naranja: 0xe67e22,
    Amarillo: 0xf1c40f,
    Lima: 0x9be34a,
    Verde: 0x2ecc71,
    Turquesa: 0x1abc9c,
    Celeste: 0x5dade2,
    Azul: 0x3b6fe0,
    Morado: 0x9b59b6,
    Rosa: 0xff6fb5,
    Blanco: 0xfefefe,
    Negro: 0x101010,
};

const deColor = (rol) => rol.name.startsWith(PREFIJO);

async function rolDeColor(guild, nombre) {
    const existente = guild.roles.cache.find((r) => r.name === `${PREFIJO}${nombre}`);
    if (existente) return existente;
    const rol = await guild.roles.create({ name: `${PREFIJO}${nombre}`, color: COLORES[nombre], permissions: [], reason: "Color propio" });
    try {
        await rol.setPosition(guild.members.me.roles.highest.position - 1);
    } catch (e) {
        log.warn(`No pude subir el rol ${rol.name} en ${guild.id}: ${e.message}`);
    }
    return rol;
}

/** Quita los colores que tenga (menos `salvo`) y borra los que se queden sin nadie. */
async function quitarColor(member, salvo = null) {
    const suyos = [...member.roles.cache.values()].filter((r) => deColor(r) && r.id !== salvo);
    for (const rol of suyos) {
        await member.roles.remove(rol, "Color propio");
        if (!rol.members.filter((m) => m.id !== member.id).size) await rol.delete("Color sin usar").catch(() => {});
    }
    return suyos.length > 0;
}

/** Deja a la persona solo con ese color. */
async function ponerColor(member, nombre) {
    const rol = await rolDeColor(member.guild, nombre);
    await member.roles.add(rol, "Color propio");
    await quitarColor(member, rol.id);
    return rol;
}

/** El hex del color de nombre elegido por `member` (rol «🎨 Rojo»), o null si no tiene. */
function colorHexDe(member) {
    const roles = member?.roles?.cache;
    const lista = roles && typeof roles.values === "function" ? [...roles.values()] : [];
    for (const rol of lista) {
        if (!rol?.name || !rol.name.startsWith(PREFIJO)) continue;
        const nombre = rol.name.slice(PREFIJO.length);
        if (Object.prototype.hasOwnProperty.call(COLORES, nombre)) {
            return `#${COLORES[nombre].toString(16).padStart(6, "0")}`;
        }
    }
    return null;
}

module.exports = { COLORES, PREFIJO, ponerColor, quitarColor, colorHexDe };
