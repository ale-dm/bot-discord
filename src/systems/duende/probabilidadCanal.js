// 🎯 Probabilidad de respuesta por canal (#670): un ajuste por servidor en guildSettings
// (`duende.canales_probabilidad`), guardado como CSV `canalId:porcentaje`. Sin ajuste para un canal, vale la
// probabilidad global de .env; un valor estropeado se ignora sin romper nada.
const guildSettings = require("../guildSettings");

const CLAVE = "duende.canales_probabilidad";
const RE_ID_CANAL = /^\d{17,20}$/;

const esIdCanal = (id) => RE_ID_CANAL.test(String(id ?? "").trim());

/** El texto guardado como lista ordenada de `{ canalId, porcentaje }`; lo que no sea válido se descarta. */
function entradasDeCsv(texto) {
    if (typeof texto !== "string" || !texto.trim()) return [];
    const mapa = new Map();
    for (const trozo of texto.split(",")) {
        const partes = trozo.trim().split(":");
        if (partes.length !== 2) continue;
        const canalId = partes[0].trim();
        const pctTexto = partes[1].trim().replace(",", ".");
        if (!esIdCanal(canalId) || !/^\d{1,3}(?:\.\d+)?$/.test(pctTexto)) continue;
        const porcentaje = Number(pctTexto);
        if (!Number.isFinite(porcentaje) || porcentaje < 0 || porcentaje > 100) continue;
        mapa.set(canalId, porcentaje);
    }
    return [...mapa.entries()].map(([canalId, porcentaje]) => ({ canalId, porcentaje })).sort((a, b) => a.canalId.localeCompare(b.canalId));
}

/** Normaliza una lista de ajustes a CSV; ignora entradas inválidas y ordena por canal. */
function serializar(entradas) {
    const mapa = new Map();
    for (const e of entradas || []) {
        const canalId = String(e?.canalId ?? "").trim();
        const porcentaje = Number(e?.porcentaje);
        if (!esIdCanal(canalId) || !Number.isFinite(porcentaje) || porcentaje < 0 || porcentaje > 100) continue;
        mapa.set(canalId, porcentaje);
    }
    return [...mapa.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([canalId, porcentaje]) => `${canalId}:${porcentaje}`)
        .join(",");
}

/** Porcentaje guardado para un canal (0-100), o null si no tiene ajuste propio o el valor es inválido. */
function porcentajeEnCsv(texto, canalId) {
    if (!canalId) return null;
    const buscado = String(canalId).trim();
    const entrada = entradasDeCsv(texto).find((e) => e.canalId === buscado);
    return entrada ? entrada.porcentaje : null;
}

/** Los canales con ajuste del servidor, ordenados. */
function listar(guildId) {
    if (!guildId) return [];
    return entradasDeCsv(guildSettings.getSettings(guildId).duende.canales_probabilidad);
}

/** Porcentaje del canal en el servidor, o null para usar la probabilidad global. */
function porcentajeDeCanal(guildId, canalId) {
    if (!guildId || !canalId) return null;
    return porcentajeEnCsv(guildSettings.getSettings(guildId).duende.canales_probabilidad, canalId);
}

/** El CSV con el ajuste de un canal puesto o sustituido. */
function textoConAjuste(texto, canalId, porcentaje) {
    const entradas = entradasDeCsv(texto).filter((e) => e.canalId !== String(canalId));
    entradas.push({ canalId: String(canalId), porcentaje: Number(porcentaje) });
    return serializar(entradas);
}

/** El CSV sin el ajuste de un canal (vuelve a la probabilidad global). */
function textoSinAjuste(texto, canalId) {
    return serializar(entradasDeCsv(texto).filter((e) => e.canalId !== String(canalId)));
}

module.exports = {
    CLAVE,
    esIdCanal,
    entradasDeCsv,
    serializar,
    porcentajeEnCsv,
    porcentajeDeCanal,
    listar,
    textoConAjuste,
    textoSinAjuste,
};
