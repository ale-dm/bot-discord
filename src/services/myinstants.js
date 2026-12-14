// 🔎 Sonidos de MyInstants (#752). No tiene API: se leen sus páginas, así que puede dejar de ir si cambian
// el diseño.
const BASE = "https://www.myinstants.com";
const MAX_RESULTADOS = 20;
const TIEMPO_MAX_MS = 15 * 1000;
const RESULTADO = /play\('\/media\/sounds\/([^'"\\/]+)'[\s\S]*?class="instant-link[^"]*">([^<]*)<\/a>/g;
const ENTIDADES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&#x27;": "'" };
// El nombre del archivo viaja en el customId del botón (hasta 100 caracteres).
const ARCHIVO = /^[\w.%()~-]{1,80}\.(mp3|ogg|wav)$/i;

const texto = (html) => html.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (e) => ENTIDADES[e]).trim();

/** La dirección del audio de un archivo de MyInstants, o null si el nombre no es de fiar. */
const urlDe = (archivo) => (ARCHIVO.test(String(archivo)) ? `${BASE}/media/sounds/${archivo}` : null);

/** Los resultados de una página, sin repetidos: [{ nombre, archivo, url }]. */
function leerResultados(html) {
    const vistos = new Map();
    for (const [, archivo, nombre] of String(html).matchAll(RESULTADO)) {
        const url = urlDe(archivo);
        if (url && !vistos.has(archivo)) vistos.set(archivo, { nombre: texto(nombre) || "Sin nombre", archivo, url });
        if (vistos.size === MAX_RESULTADOS) break;
    }
    return [...vistos.values()];
}

async function pedir(ruta, fetchFn) {
    try {
        const r = await fetchFn(`${BASE}${ruta}`, { signal: AbortSignal.timeout(TIEMPO_MAX_MS) });
        // MyInstants contesta 404 cuando no hay ningún resultado.
        if (r.status === 404) return { ok: true, resultados: [] };
        if (!r.ok) return { ok: false, motivo: `MyInstants no responde (${r.status}).` };
        return { ok: true, resultados: leerResultados(await r.text()) };
    } catch {
        return { ok: false, motivo: "No pude conectar con MyInstants." };
    }
}

const buscar = (consulta, fetchFn = fetch) => pedir(`/es/search/?name=${encodeURIComponent(String(consulta).trim())}`, fetchFn);
/** La portada para España. */
const populares = (fetchFn = fetch) => pedir("/es/index/es/", fetchFn);

module.exports = { buscar, populares, urlDe, leerResultados, MAX_RESULTADOS };
