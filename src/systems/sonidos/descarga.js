// ⬇️ Descarga del archivo de un sonido subido o propuesto.
const MAX_BYTES = 1024 * 1024;

// Tiempo máximo para descargar un adjunto (#469): antes de que caduque el token de la interacción (15 min).
const TIEMPO_DESCARGA_MS = 15 * 1000;

/**
 * Descarga el archivo subido, con tiempo límite y mirando el tamaño anunciado antes de leer el cuerpo.
 * Devuelve { ok, datos } o { ok: false, motivo }.
 */
async function descargar(archivo) {
    const senal = AbortSignal.timeout(archivo.tiempoMs || TIEMPO_DESCARGA_MS);
    try {
        const descarga = await (archivo.fetchFn || fetch)(archivo.url, { signal: senal });
        if (!descarga.ok) return { ok: false, motivo: `No pude descargar el archivo (${descarga.status}).` };
        if (Number(descarga.headers?.get?.("content-length") || 0) > MAX_BYTES) return { ok: false, motivo: "El archivo pasa de 1 MB." };
        const datos = Buffer.from(await descarga.arrayBuffer());
        if (datos.length > MAX_BYTES) return { ok: false, motivo: "El archivo pasa de 1 MB." };
        return { ok: true, datos };
    } catch (e) {
        if (e.name === "TimeoutError" || e.name === "AbortError") {
            return { ok: false, motivo: "No pude descargar el archivo (tiempo agotado)." };
        }
        return { ok: false, motivo: "No pude descargar el archivo." };
    }
}

module.exports = { MAX_BYTES, descargar };
