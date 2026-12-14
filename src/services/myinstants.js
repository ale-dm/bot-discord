// 🔎 Buscar sonidos en MyInstants (#752). No tiene API: se lee su página de resultados, así que puede dejar de ir si cambian
// el diseño.
const BASE = "https://www.myinstants.com";
const MAX_RESULTADOS = 10;
const TIEMPO_MAX_MS = 15 * 1000;
const RESULTADO = /play\('(\/media\/sounds\/[^'"\\]+)'[\s\S]*?class="instant-link[^"]*">([^<]*)<\/a>/g;
const ENTIDADES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&#x27;": "'" };

const texto = (html) => html.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (e) => ENTIDADES[e]).trim();

/** Los resultados de una página: [{ nombre, url }]. */
function leerResultados(html) {
    return [...String(html).matchAll(RESULTADO)]
        .slice(0, MAX_RESULTADOS)
        .map(([, ruta, nombre]) => ({ nombre: texto(nombre) || "Sin nombre", url: new URL(ruta, BASE).toString() }));
}

async function buscar(consulta, fetchFn = fetch) {
    const url = `${BASE}/es/search/?name=${encodeURIComponent(String(consulta).trim())}`;
    try {
        const r = await fetchFn(url, { signal: AbortSignal.timeout(TIEMPO_MAX_MS) });
        // MyInstants contesta 404 cuando no hay ningún resultado.
        if (r.status === 404) return { ok: true, resultados: [] };
        if (!r.ok) return { ok: false, motivo: `MyInstants no responde (${r.status}).` };
        return { ok: true, resultados: leerResultados(await r.text()) };
    } catch {
        return { ok: false, motivo: "No pude conectar con MyInstants." };
    }
}

module.exports = { buscar, leerResultados, MAX_RESULTADOS };
