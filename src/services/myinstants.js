// 🔎 Sonidos de MyInstants (#752). No tiene API: se leen sus páginas, así que puede dejar de ir si cambian
// el diseño.
const BASE = "https://www.myinstants.com";
const MAX_PAGINAS_WEB = 20;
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

/** Junta páginas de MyInstants (?page=N) hasta tener `cuantos` resultados o quedarse sin más. */
async function reunir(ruta, cuantos, fetchFn) {
    const vistos = new Map();
    for (let pagina = 1; vistos.size < cuantos && pagina <= MAX_PAGINAS_WEB; pagina++) {
        const r = await pedir(pagina === 1 ? ruta : `${ruta}${ruta.includes("?") ? "&" : "?"}page=${pagina}`, fetchFn);
        if (!r.ok) return r;
        const antes = vistos.size;
        for (const s of r.resultados) vistos.set(s.archivo, s);
        if (vistos.size === antes) break;
    }
    return { ok: true, resultados: [...vistos.values()] };
}

const buscar = (consulta, cuantos = 1, fetchFn = fetch) =>
    reunir(`/es/search/?name=${encodeURIComponent(String(consulta).trim())}`, cuantos, fetchFn);
/** La portada para España. */
const populares = (cuantos = 1, fetchFn = fetch) => reunir("/es/index/es/", cuantos, fetchFn);

module.exports = { buscar, populares, urlDe, leerResultados };
