// 🖼️ Estilo de la tarjeta de 👤 Perfil según el rango de nivel (#692): qué rangos anteriores se pueden elegir,
// validación de la elección y resolución del estilo. El nivel se lee con `xp.nivelDe` (sin crear la fila de XP).
const xp = require("../../systems/xpSystem");
const perfilTarjeta = require("../../systems/perfilTarjeta");
const { ESTILO_SERIE, estiloRango } = require("../perfilDibujo/rangos");
const { limpiarTexto } = require("../perfilDibujo/texto");

const AUTOMATICA = "auto";

function tituloConNivel(titulos, nivel) {
    let actual = -1;
    for (let i = 0; i < titulos.length; i++) if (titulos[i].nivel <= nivel) actual = i;
    return actual;
}

/** Rangos del servidor ya alcanzados, anteriores al actual y con diseño propio (sin repetir estilo). */
function rangosAnteriores(guildId, nivel) {
    const titulos = xp.getTitles(guildId) || [];
    const actual = tituloConNivel(titulos, nivel);
    if (actual <= 0) return [];
    const vistos = new Set();
    const salida = [];
    for (let i = 0; i < actual; i++) {
        const titulo = titulos[i];
        const estilo = estiloRango(titulo.title);
        if (estilo.clave === ESTILO_SERIE.clave || vistos.has(estilo.clave)) continue;
        vistos.add(estilo.clave);
        salida.push({
            clave: estilo.clave,
            nombre: estilo.nombre,
            titulo: limpiarTexto(titulo.title) || estilo.nombre,
            nivel: Math.max(0, Math.floor(Number(titulo.nivel) || 0)),
            emoji: titulo.emoji || "",
            estilo,
        });
    }
    return salida;
}

function esAutomatica(clave) {
    return clave === AUTOMATICA || clave === null || clave === undefined || clave === "";
}

/** ¿Se puede elegir `clave` con el nivel actual? La automática siempre; un estilo, solo si es de un rango anterior. */
function validarClave(guildId, nivel, clave) {
    if (esAutomatica(clave)) return true;
    return rangosAnteriores(guildId, nivel).some((r) => r.clave === clave);
}

function estiloAnterior(guildId, nivel, clave) {
    if (esAutomatica(clave)) return null;
    return rangosAnteriores(guildId, nivel).find((r) => r.clave === clave)?.estilo || null;
}

function estadoTarjeta(guildId, userId) {
    const nivel = xp.nivelDe(guildId, userId);
    const titulos = xp.getTitles(guildId) || [];
    const actual = tituloConNivel(titulos, nivel);
    const tituloActual = actual >= 0 ? titulos[actual] : null;
    const rango = tituloActual?.title || "";
    const automatico = estiloRango(rango);
    const anteriores = rangosAnteriores(guildId, nivel);
    const guardada = perfilTarjeta.leer(guildId, userId);
    const elegida = (guardada && anteriores.find((r) => r.clave === guardada)?.estilo) || null;
    return {
        nivel,
        tituloActual,
        rango,
        automatico,
        anteriores,
        guardada,
        elegida,
        estilo: elegida || automatico,
    };
}

/** Estilo con el que se dibuja la tarjeta de alguien (su elección si sigue siendo válida; si no, la automática). */
function estiloDeTarjeta(guildId, userId, nivel, rango) {
    const guardada = perfilTarjeta.leer(guildId, userId);
    const elegida = guardada && estiloAnterior(guildId, nivel, guardada);
    return elegida || estiloRango(rango);
}

/** Estilo para la vista previa de una opción del menú; `null` si la clave ya no es válida. */
function estiloParaPrevia(guildId, nivel, rango, clave) {
    if (esAutomatica(clave)) return estiloRango(rango);
    return estiloAnterior(guildId, nivel, clave);
}

/** «ORO (rango anterior)» o «automática (PLATINO)» para el resumen de ⚙️ Mis ajustes. */
function resumenTarjeta(guildId, userId) {
    const estado = estadoTarjeta(guildId, userId);
    if (estado.elegida) return `${estado.elegida.nombre} (rango anterior)`;
    return `automática (${estado.automatico.nombre})`;
}

/** Explicación cuando no hay rangos anteriores que ofrecer en el menú. */
function textoSinAnteriores(estado) {
    if (!estado.tituloActual) {
        return "Todavía no has alcanzado ningún rango de nivel en este servidor, así que tu tarjeta usa el estilo de serie.";
    }
    if (estado.automatico.clave === ESTILO_SERIE.clave) {
        return "Tu rango actual no tiene el diseño de la serie, así que tu tarjeta usa el estilo de serie, y no tienes rangos anteriores con diseño que elegir.";
    }
    return `Todavía no tienes rangos anteriores con diseño: tu tarjeta usa el color y el patrón de tu rango actual (${estado.automatico.nombre}).`;
}

/** Datos que dibuja `perfilDibujo/tarjeta.js` a partir de `datosPerfil` (y la clave de estilo que toque). */
function datosDibujoTarjeta(datos, estiloClave = datos.estilo, avatar = undefined) {
    const salida = {
        nombre: datos.nombre,
        rango: datos.rango,
        estilo: estiloClave,
        nivel: datos.profile.nivel,
        xp: datos.profile.xp,
        xpNecesidad: datos.profile.xp_need,
        puesto: datos.profile.rank,
        vitrina: datos.vitrinaNombres,
        xpDias: datos.evolucion.sinDatos ? [] : datos.evolucion.valores,
        media: datos.evolucion.media,
        avatarUrl: datos.avatarUrl,
    };
    if (avatar !== undefined) salida.avatar = avatar;
    return salida;
}

module.exports = {
    AUTOMATICA,
    rangosAnteriores,
    validarClave,
    estiloAnterior,
    estiloDeTarjeta,
    estiloParaPrevia,
    estadoTarjeta,
    resumenTarjeta,
    textoSinAnteriores,
    datosDibujoTarjeta,
};
