// 📸 Muestras de las pantallas de /perfil en Components V2 (#1071), sacadas de los payloads reales que devuelve el
// código con datos inventados (BD en memoria, sin Discord). Genera un PNG que se puede abrir y un HTML autocontenido
// por pantalla/estado. Lo llama `scripts/muestra-perfil.js <carpeta-temporal-fuera-del-repo>`.
const fs = require("fs");
const path = require("path");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe } = require("../src/paneles/perfil/imagenBase");

const ANCHO = 780;
const PAD = 28;
const COLORES_BOTON = { 1: "#5865f2", 2: "#4e5058", 3: "#248046", 4: "#da373c", 5: "#4e5058" };

const esc = (v) =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
const dato = (c) => (c && typeof c.toJSON === "function" ? c.toJSON() : c);
const json = (payload) => JSON.parse(JSON.stringify(payload || {}, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hex = (n) => `#${(Number(n) || 0x5865f2).toString(16).padStart(6, "0").slice(-6)}`;

function archivosDe(payload) {
    const mapa = new Map();
    for (const f of payload?.files || []) {
        if (f?.name && Buffer.isBuffer(f.attachment)) mapa.set(f.name, f.attachment);
    }
    return mapa;
}

function dimensionesPng(buf) {
    if (buf && buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50) {
        return { ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20) };
    }
    return { ancho: 700, alto: 120 };
}

function imagenDeUrl(url, archivos) {
    if (!url || !url.startsWith("attachment://")) return null;
    const nombre = decodeURIComponent(url.slice("attachment://".length).split(/[?#]/)[0]);
    return archivos.get(nombre) || null;
}

function recolectar(componentes, salida = { elementos: [], miniaturas: [] }) {
    for (const crudo of componentes || []) {
        const c = dato(crudo);
        if (!c || typeof c !== "object") continue;
        if (c.type === 17) recolectar(c.components, salida);
        else if (c.type === 10) salida.elementos.push({ tipo: "textoCrudo", contenido: c.content || "" });
        else if (c.type === 14) salida.elementos.push({ tipo: "separador" });
        else if (c.type === 9) {
            const textos = (c.components || []).filter((x) => x?.type === 10).map((x) => x.content || "");
            if (c.accessory?.type === 2) salida.elementos.push({ tipo: "seccion", textos, boton: c.accessory });
            else {
                if (c.accessory?.type === 11 && c.accessory.media?.url) salida.miniaturas.push(c.accessory.media.url);
                if (textos.length) salida.elementos.push({ tipo: "textoCrudo", contenido: textos.join("\n") });
            }
        } else if (c.type === 1) salida.elementos.push({ tipo: "fila", componentes: c.components || [] });
        else if (c.type === 12) {
            const url = c.items?.[0]?.media?.url;
            if (url) salida.elementos.push({ tipo: "galeria", url });
        }
    }
    return salida;
}

const sinEmoji = (valor) =>
    String(valor ?? "")
        .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, (c) => (c === "🆕" ? c : ""))
        .replace(/\s+/g, " ")
        .trim();

function limpiarLinea(linea) {
    return sinEmoji(
        linea
            .replace(/^#### /, "")
            .replace(/^### /, "")
            .replace(/^## /, "")
            .replace(/^-# /, "")
            .replace(/\*\*/g, "")
            .replace(/`/g, "")
            .replace(/<t:(\d+):[a-zA-Z]>/g, (_, s) => new Date(Number(s) * 1000).toLocaleString("es-ES")),
    );
}

function partir(texto, max) {
    const salida = [];
    for (const linea of String(texto || "").split("\n")) {
        if (linea.length <= max) {
            salida.push(linea);
            continue;
        }
        let resto = linea;
        while (resto.length > max) {
            let corte = resto.lastIndexOf(" ", max);
            if (corte < max * 0.4) corte = max;
            salida.push(resto.slice(0, corte).trimEnd());
            resto = resto.slice(corte).trimStart();
        }
        if (resto) salida.push(resto);
    }
    return salida;
}

function lineasDe(contenido, maxNormal = 84, maxPie = 105) {
    const salida = [];
    for (const linea of String(contenido || "").split("\n")) {
        if (!linea.trim()) {
            salida.push({ tipo: "hueco", alto: 9 });
            continue;
        }
        const crudo = /^## /.test(linea);
        const sub = /^### /.test(linea);
        const pie = /^-# /.test(linea);
        const limpio = limpiarLinea(linea);
        for (const trozo of partir(limpio, pie ? maxPie : maxNormal)) {
            salida.push({
                tipo: "texto",
                texto: trozo,
                tamano: crudo ? 22 : sub ? 17 : pie ? 11.5 : 14,
                color: pie ? "#949ba4" : "#dbdee1",
            });
        }
    }
    return salida;
}

function anchoBoton(label) {
    return Math.max(46, Math.min(360, String(label || "").length * 7.2 + 26));
}

function altoLineas(lineas) {
    return lineas.reduce((suma, l) => suma + (l.tipo === "hueco" ? l.alto : Math.round(l.tamano * 1.42)), 0);
}

function elementosDe(payload) {
    const j = json(payload);
    const contenedor = (j.components || []).find((c) => c.type === 17) || {};
    const recolectado = recolectar([contenedor]);
    const archivos = archivosDe(payload);
    const elementos = [];
    if (recolectado.miniaturas.length) elementos.push({ tipo: "miniatura", url: recolectado.miniaturas[0] });
    for (const crudo of recolectado.elementos) {
        if (crudo.tipo === "separador") {
            elementos.push({ tipo: "separador" });
        } else if (crudo.tipo === "galeria") {
            const buffer = imagenDeUrl(crudo.url, archivos);
            if (buffer) {
                const { ancho, alto } = dimensionesPng(buffer);
                elementos.push({ tipo: "imagen", buffer, alto: Math.round(((ANCHO - PAD * 2) * alto) / ancho) });
            } else {
                elementos.push({ tipo: "miniatura", url: crudo.url });
            }
        } else if (crudo.tipo === "textoCrudo") {
            elementos.push(...lineasDe(crudo.contenido));
        } else if (crudo.tipo === "seccion") {
            const ancho = anchoBoton(crudo.boton?.label);
            const maxNormal = Math.max(18, Math.floor((ANCHO - PAD * 2 - 16 - ancho - 14) / 7.2));
            const maxPie = Math.max(maxNormal, Math.floor(maxNormal * 1.25));
            elementos.push({
                tipo: "seccion",
                lineas: lineasDe(crudo.textos.join("\n"), maxNormal, maxPie),
                boton: crudo.boton,
                anchoBoton: ancho,
            });
        } else if (crudo.tipo === "fila") {
            const componentes = crudo.componentes || [];
            if (!componentes.length) continue;
            if (componentes.every((c) => c.type === 2)) elementos.push({ tipo: "botones", botones: componentes });
            else elementos.push({ tipo: "selects", controles: componentes });
        }
    }
    return { color: contenedor.accent_color, elementos };
}

/** Si un desplegable tiene pocas opciones, se enseñan también en la muestra (para ver qué ofrece). */
const opcionesVisibles = (c) => (Array.isArray(c.options) && c.options.length <= 5 ? c.options : []);

function altoOpciones(c) {
    return opcionesVisibles(c).reduce((s, o) => s + 20 + (o.description ? 13 : 0), 0);
}

function altoElementos(elementos) {
    let y = PAD;
    for (const el of elementos) {
        if (el.tipo === "separador") y += 18;
        else if (el.tipo === "hueco") y += el.alto;
        else if (el.tipo === "texto") y += Math.round(el.tamano * 1.42);
        else if (el.tipo === "imagen") y += el.alto + 12;
        else if (el.tipo === "miniatura") y += 62;
        else if (el.tipo === "seccion") y += Math.max(42, altoLineas(el.lineas)) + 10;
        else if (el.tipo === "botones") {
            const filas = Math.max(1, Math.ceil(el.botones.reduce((s, b) => s + anchoBoton(b.label) + 8, 0) / (ANCHO - PAD * 2)));
            y += filas * 42 + 6;
        } else {
            const extra = el.controles.reduce((max, c) => Math.max(max, altoOpciones(c)), 0);
            y += 48 + extra;
        }
    }
    return y + PAD - 8;
}

function pintarBotonSvg(piezas, b, x, y, ancho, fuente) {
    const fondo = COLORES_BOTON[b.style] || "#4e5058";
    piezas.push(
        `<rect x="${x}" y="${y}" width="${ancho}" height="34" rx="6" fill="${fondo}"${b.disabled ? ' opacity="0.5"' : ""}/>`,
        `<text x="${x + ancho / 2}" y="${y + 22}" text-anchor="middle" font-family="${fuente}" font-size="13" fill="#ffffff" font-weight="700">${esc(sinEmoji(b.label).slice(0, 40))}</text>`,
    );
}

function svgDe(payload) {
    const { color, elementos } = elementosDe(payload);
    const alto = altoElementos(elementos);
    const borde = hex(color);
    const piezas = [
        `<rect width="${ANCHO}" height="${alto}" fill="#313338"/>`,
        `<rect x="10" y="10" width="${ANCHO - 20}" height="${alto - 20}" rx="10" fill="#2b2d31" stroke="#1e1f22"/>`,
        `<rect x="10" y="10" width="5" height="${alto - 20}" rx="2.5" fill="${borde}"/>`,
    ];
    let y = PAD;
    let miniaturaPintada = false;
    const fuente = "Outfit, sans-serif";
    for (const el of elementos) {
        if (el.tipo === "separador") {
            piezas.push(`<line x1="${PAD + 8}" y1="${y + 8}" x2="${ANCHO - PAD - 8}" y2="${y + 8}" stroke="#3f4147" stroke-width="1"/>`);
            y += 18;
        } else if (el.tipo === "hueco") y += el.alto;
        else if (el.tipo === "texto") {
            piezas.push(
                `<text x="${PAD + 8}" y="${y + el.tamano}" font-family="${fuente}" font-size="${el.tamano}" fill="${el.color}" font-weight="${el.tamano > 15 ? 700 : 400}">${esc(el.texto)}</text>`,
            );
            y += Math.round(el.tamano * 1.42);
        } else if (el.tipo === "imagen") {
            const ancho = ANCHO - PAD * 2;
            piezas.push(
                `<image x="${PAD}" y="${y}" width="${ancho}" height="${el.alto}" preserveAspectRatio="xMidYMid meet" ` +
                    `href="data:image/png;base64,${el.buffer.toString("base64")}"/>`,
            );
            y += el.alto + 12;
        } else if (el.tipo === "miniatura") {
            if (!miniaturaPintada) {
                piezas.push(
                    `<circle cx="${ANCHO - PAD - 28}" cy="${PAD + 26}" r="28" fill="#4e5058" stroke="#e3bd68" stroke-width="2"/>`,
                    `<text x="${ANCHO - PAD - 28}" y="${PAD + 33}" text-anchor="middle" font-family="${fuente}" font-size="22" fill="#f4ecd8" font-weight="700">👤</text>`,
                );
                miniaturaPintada = true;
            }
            y += 18;
        } else if (el.tipo === "seccion") {
            const altoTexto = altoLineas(el.lineas);
            const altoBloque = Math.max(42, altoTexto);
            let yTexto = y;
            for (const linea of el.lineas) {
                if (linea.tipo === "hueco") {
                    yTexto += linea.alto;
                    continue;
                }
                piezas.push(
                    `<text x="${PAD + 8}" y="${yTexto + linea.tamano}" font-family="${fuente}" font-size="${linea.tamano}" fill="${linea.color}" font-weight="${linea.tamano > 15 ? 700 : 400}">${esc(linea.texto)}</text>`,
                );
                yTexto += Math.round(linea.tamano * 1.42);
            }
            if (el.boton) {
                const ancho = el.anchoBoton || anchoBoton(el.boton.label);
                const x = ANCHO - PAD - ancho;
                const by = y + Math.max(0, Math.round((altoBloque - 34) / 2));
                pintarBotonSvg(piezas, el.boton, x, by, ancho, fuente);
            }
            y += altoBloque + 10;
        } else if (el.tipo === "botones") {
            let x = PAD + 8;
            let fila = 0;
            for (const b of el.botones) {
                const ancho = anchoBoton(b.label);
                if (x + ancho > ANCHO - PAD && x > PAD + 8) {
                    x = PAD + 8;
                    fila++;
                }
                pintarBotonSvg(piezas, b, x, y + fila * 42, ancho, fuente);
                x += ancho + 8;
            }
            y += (fila + 1) * 42 + 6;
        } else {
            for (const c of el.controles) {
                const opciones = c.options ? c.options.map((o) => o.label) : [];
                const etiqueta = sinEmoji(c.placeholder || (c.type === 5 ? "Elige una persona" : "Menú"));
                piezas.push(
                    `<rect x="${PAD + 8}" y="${y}" width="${ANCHO - PAD * 2 - 16}" height="36" rx="6" fill="#1e1f22" stroke="#3f4147"/>`,
                    `<text x="${PAD + 20}" y="${y + 23}" font-family="${fuente}" font-size="13" fill="#b5bac1">${esc(etiqueta)}${opciones.length ? `  (${opciones.length} opciones)` : ""}</text>`,
                );
                y += 42;
                for (const opcion of opcionesVisibles(c)) {
                    piezas.push(
                        `<text x="${PAD + 26}" y="${y + 12}" font-family="${fuente}" font-size="12.5" fill="#dbdee1">${esc(sinEmoji(opcion.label))}</text>`,
                    );
                    y += 20;
                    if (opcion.description) {
                        piezas.push(
                            `<text x="${PAD + 36}" y="${y + 9}" font-family="${fuente}" font-size="11.5" fill="#949ba4">${esc(opcion.description.slice(0, 110))}</text>`,
                        );
                        y += 13;
                    }
                }
            }
            y += 6;
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${alto}" viewBox="0 0 ${ANCHO} ${alto}">${piezas.join("")}</svg>`;
}

function botonHtml(b) {
    return `<span class="boton" style="background:${COLORES_BOTON[b.style] || "#4e5058"};opacity:${b.disabled ? 0.45 : 1}">${esc(b.label || "")}</span>`;
}

function htmlDe(payload, nombre) {
    const { color, elementos } = elementosDe(payload);
    const lineas = [];
    for (const el of elementos) {
        if (el.tipo === "separador") lineas.push('<hr class="separador">');
        else if (el.tipo === "texto") lineas.push(`<div style="font-size:${el.tamano}px;color:${el.color}">${esc(el.texto)}</div>`);
        else if (el.tipo === "hueco") lineas.push('<div style="height:8px"></div>');
        else if (el.tipo === "imagen")
            lineas.push(
                `<img src="data:image/png;base64,${el.buffer.toString("base64")}" style="width:100%;border-radius:8px;display:block;margin:4px 0 8px">`,
            );
        else if (el.tipo === "miniatura") lineas.push("<div style='font-size:12px;color:#949ba4'>[miniatura/avatar]</div>");
        else if (el.tipo === "seccion") {
            const texto = el.lineas
                .map((l) =>
                    l.tipo === "hueco"
                        ? '<div style="height:8px"></div>'
                        : `<div style="font-size:${l.tamano}px;color:${l.color}">${esc(l.texto)}</div>`,
                )
                .join("");
            lineas.push(`<div class="fila"><div class="texto">${texto}</div>${el.boton ? botonHtml(el.boton) : ""}</div>`);
        } else if (el.tipo === "botones") {
            lineas.push(`<div class="botones-fila">${el.botones.map((b) => botonHtml(b)).join("")}</div>`);
        } else {
            const cs = el.controles
                .map((c) => {
                    const ops = opcionesVisibles(c)
                        .map(
                            (o) =>
                                `<div style="color:#dbdee1;padding:2px 0">▸ ${esc(o.label)}` +
                                (o.description
                                    ? `<div style="color:#949ba4;font-size:11.5px;margin-left:14px">${esc(o.description)}</div>`
                                    : "") +
                                `</div>`,
                        )
                        .join("");
                    return `<div style="background:#1e1f22;border:1px solid #3f4147;border-radius:6px;padding:8px 10px;margin-top:4px;color:#b5bac1;font-size:13px">${esc(c.placeholder || "Menú")}${c.options ? ` (${c.options.length} opciones)` : ""}${ops}</div>`;
                })
                .join("");
            lineas.push(`<div>${cs}</div>`);
        }
    }
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(nombre)}</title><style>
body{background:#313338;font-family:system-ui,sans-serif;margin:0;padding:24px}
.msg{max-width:620px;background:#2b2d31;border-left:4px solid ${hex(color)};border-radius:8px;padding:18px 20px;color:#dbdee1;line-height:1.4}
h2{font-size:13px;color:#949ba4;font-weight:400;margin:0 0 10px}
.fila{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}
.texto{flex:1;min-width:0}
.boton{display:inline-block;font-size:13px;font-weight:500;line-height:1;border-radius:8px;padding:8px 10px;white-space:nowrap;flex-shrink:0;color:#fff}
.separador{border:0;border-top:1px solid #3f4147;margin:12px 0;width:100%}
.botones-fila{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
</style></head><body><div class="msg"><h2>${esc(nombre)}</h2>${lineas.join("")}</div></body></html>`;
}

function esModal(payload) {
    return Boolean(payload && payload.custom_id && payload.title && !payload.components?.some((c) => c.type === 17));
}

function camposModal(payload) {
    const j = json(payload);
    return {
        titulo: j.title || "",
        campos: (j.components || [])
            .flatMap((r) => r.components || [])
            .filter((c) => c.type === 4)
            .map((c) => ({ label: c.label || c.custom_id, value: c.value || "", placeholder: c.placeholder || "" })),
    };
}

function htmlModal(payload, nombre) {
    const { titulo, campos } = camposModal(payload);
    const inputs = campos
        .map(
            (c) =>
                `<label style="display:flex;flex-direction:column;gap:5px;color:#b5bac1;font-size:13px;margin-bottom:14px">` +
                `<span>${esc(c.label)}</span><input disabled value="${esc(c.value || c.placeholder || "")}" ` +
                `placeholder="${esc(c.placeholder)}" style="background:#1e1f22;border:1px solid #111214;border-radius:4px;padding:9px;color:#f2f3f5">` +
                `</label>`,
        )
        .join("");
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(nombre)}</title><style>
body{background:#313338;font-family:system-ui,sans-serif;margin:0;padding:24px;color:#dbdee1}
h2{font-size:13px;color:#949ba4;font-weight:400;margin:0 0 12px}
.modal{max-width:480px;background:#313338;border:1px solid #1e1f22;border-radius:8px;padding:20px;box-shadow:0 8px 24px #0008}
.titulo{font-weight:700;font-size:18px;color:#f2f3f5;margin-bottom:16px}
.pie{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}
.b{background:#4e5058;color:#fff;border-radius:4px;padding:7px 14px;font-size:13px}
.b.primary{background:#5865f2}
</style></head><body><h2>${esc(nombre)}</h2><div class="modal"><div class="titulo">${esc(titulo)}</div>${inputs}<div class="pie"><span class="b">Cancelar</span><span class="b primary">Enviar</span></div></div></body></html>`;
}

function svgModal(payload) {
    const { titulo, campos } = camposModal(payload);
    const alto = 74 + 74 + campos.length * 62 + 56;
    const piezas = [
        `<rect width="520" height="${alto}" fill="#313338"/>`,
        `<rect x="14" y="14" width="492" height="${alto - 28}" rx="8" fill="#313338" stroke="#1e1f22"/>`,
        `<text x="32" y="48" font-family="Outfit, sans-serif" font-size="18" font-weight="700" fill="#f2f3f5">${esc(sinEmoji(titulo))}</text>`,
    ];
    let y = 72;
    for (const c of campos) {
        piezas.push(
            `<text x="32" y="${y + 12}" font-family="Outfit, sans-serif" font-size="13" fill="#b5bac1">${esc(sinEmoji(c.label))}</text>`,
            `<rect x="32" y="${y + 20}" width="452" height="32" rx="4" fill="#1e1f22" stroke="#111214"/>`,
            `<text x="42" y="${y + 41}" font-family="Outfit, sans-serif" font-size="13" fill="#dbdee1">${esc(c.value || c.placeholder || "")}</text>`,
        );
        y += 62;
    }
    piezas.push(
        `<rect x="330" y="${alto - 58}" width="76" height="28" rx="4" fill="#4e5058"/>`,
        `<text x="368" y="${alto - 39}" text-anchor="middle" font-family="Outfit, sans-serif" font-size="12" fill="#fff">Cancelar</text>`,
        `<rect x="414" y="${alto - 58}" width="70" height="28" rx="4" fill="#5865f2"/>`,
        `<text x="449" y="${alto - 39}" text-anchor="middle" font-family="Outfit, sans-serif" font-size="12" fill="#fff">Enviar</text>`,
    );
    return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="${alto}" viewBox="0 0 520 ${alto}">${piezas.join("")}</svg>`;
}

async function generarMuestrasPaneles(outDir, opciones = {}) {
    const avatarMuestra = opciones.avatar || null;
    const fetchPrevio = global.fetch;
    if (avatarMuestra) global.fetch = async () => ({ ok: true, arrayBuffer: async () => avatarMuestra });
    const { renderAsync } = require("@resvg/resvg-js");
    const db = require("../src/core/db");
    const dinero = require("../src/systems/dinero");
    const xp = require("../src/systems/xpSystem");
    const achievements = require("../src/systems/achievementsSystem");
    const guildSettings = require("../src/systems/guildSettings");
    const plexTrofeos = require("../src/systems/plexTrofeos");
    const plexLinks = require("../src/systems/plexLinks");
    const vitrina = require("../src/systems/logros/vitrina");
    const presentaciones = require("../src/systems/presentaciones");
    const cumpleanos = require("../src/systems/cumpleanos");
    const favoritos = require("../src/systems/apuestas/favoritos");
    const avisosDm = require("../src/systems/avisosDm");
    const { formulario: formularioPresentacion } = require("../src/perfil/presentacion");
    const { formulario: formularioCumple } = require("../src/perfil/cumple");
    const { buildCumpleanos } = require("../src/paneles/perfil/cumple");
    const { buildEquipos, buildResultadosEquipos } = require("../src/paneles/perfil/equipos");
    const limite = require("../src/systems/limitePerdidas");
    const prestamos = require("../src/systems/prestamos");
    const negocios = require("../src/systems/negocios");
    const seguro = require("../src/systems/seguroAntirrobo");
    const depositos = require("../src/systems/depositos");
    const privacidad = require("../src/systems/privacidadEconomia");
    const perfil = require("../src/paneles/perfil");
    const economia = require("../src/paneles/economia");
    const comparar = require("../src/paneles/perfil/comparar");
    const compararLogros = require("../src/paneles/perfil/compararLogros");
    const vitrinaPanel = require("../src/paneles/perfil/vitrina");
    const colorPanel = require("../src/paneles/perfil/color");
    const tarjetaPanel = require("../src/paneles/perfil/tarjeta");
    const { buildAjustes } = require("../src/paneles/perfil/ajustes");
    const { buildPendiente } = require("../src/paneles/perfil/pendiente");
    const { buildAvisos } = require("../src/paneles/avisos");
    const rankings = require("../src/paneles/perfil/rankings");
    const rankingFotos = require("../src/systems/rankingFotos");
    const encargosPanel = require("../src/paneles/encargos");
    const limitePanel = require("../src/paneles/limitePerdidas");
    const negociosPanel = require("../src/paneles/negocios");
    const seguroPanel = require("../src/paneles/seguroAntirrobo");
    const depositoPanel = require("../src/paneles/deposito");
    const ayudaPlex = require("../tests/ayudaPlex");
    const paseSistema = require("../src/systems/pase/pase");
    const { misionesDeHoy } = require("../src/systems/pase/misiones");
    const historialPase = require("../src/systems/pase/historial");
    const { pantallaPase } = require("../src/paneles/pase");
    const invitacionesSistema = require("../src/systems/invitaciones");
    const { pantallaInvitaciones } = require("../src/paneles/invitaciones");

    const G = ayudaPlex.nuevoGuild("muestra-perfil");
    const nombres = ["DuendeDePrueba", "Gnomo", "Hada", "Elfo", "Orco", "Trasgo", "Mago", "Sirena", "Titán", "Nube", "Rayo", "Olmo"];
    const miembros = new Map();
    const listaMiembros = nombres.map((nombre, i) => {
        const id = `disc-${i + 1}`;
        const m = {
            id,
            displayName: nombre,
            user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => "https://cdn.example/avatar.png" },
            roles: { add: async () => {} },
        };
        miembros.set(id, m);
        return m;
    });
    const guild = {
        id: G,
        name: "Bosque Encantado",
        memberCount: listaMiembros.length + 1,
        members: { cache: miembros, fetch: jestFetch(miembros) },
        roles: { cache: new Map() },
        channels: { cache: new Map(), fetch: async () => null },
        iconURL: () => "https://cdn.example/icono.png",
    };
    miembros.set("disc-largo", {
        id: "disc-largo",
        displayName: "Un nombre larguísimo con emojis 🐉✨ y 中文",
        user: {
            id: "disc-largo",
            username: "UnNombreLarguísimo🐉✨中文SinAvatar",
            globalName: "UnNombreLarguísimo🐉✨中文SinAvatar",
            bot: false,
            displayAvatarURL: () => null,
        },
        roles: { cache: new Map() },
    });
    function jestFetch(cache) {
        return async (id) => cache.get(id) || null;
    }
    guildSettings.setSetting(G, "logros.enabled", true);
    guildSettings.setSetting(G, "plex.importacion_pct", 50);

    const cuentas = [4000, 12000, 8000, 2000, 6500, 3000, 900, 15000, 2500, 7000, 1000, 500];
    for (let i = 0; i < listaMiembros.length; i++) {
        const m = listaMiembros[i];
        dinero.asegurarCuenta(m.id);
        db.prepare("UPDATE banco SET enMano = ?, saldo = ?, negro = ? WHERE userId = ?").run(
            cuentas[i] * 2,
            cuentas[i] * 5,
            i === 0 ? 2400 : 0,
            m.id,
        );
        db.prepare(
            `INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(G, m.id, 340 + i * 20, 12500 - i * 950, Math.max(1, 27 - i * 2), 86400 * (i + 1), i === 0 ? 12 : i, 20 - i);
        db.prepare("INSERT INTO xp_level_history (guildId, userId, nivel, createdAt) VALUES (?, ?, ?, ?)").run(
            G,
            m.id,
            Math.max(1, 27 - i * 2),
            Date.now() - i * 86400000,
        );
    }
    xp.ensureGuildDefaults(G);
    for (const [userId, xpTotal] of [
        ["disc-1", 245000],
        ["disc-2", 160000],
    ]) {
        const need = xp.getProfile(G, userId).xp_need;
        db.prepare("UPDATE xp_users SET xp = ?, xp_total = ? WHERE guildId = ? AND userId = ?").run(
            Math.floor(need / 2),
            xpTotal,
            G,
            userId,
        );
    }
    dinero.asegurarCuenta("disc-largo");
    db.prepare(
        "INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max) VALUES (?, 'disc-largo', 0, 350, 3, 0, 0, 0)",
    ).run(G);
    const hoy = new Date();
    const dia = db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, 5)");
    for (let i = 0; i < 30; i++) {
        const fecha = new Date(hoy.getTime() - i * 86400000).toISOString().slice(0, 10);
        dia.run(G, "disc-1", fecha, 40 + ((i * 37) % 180));
    }
    const mes = hoy.toISOString().slice(0, 7);
    db.prepare("INSERT OR REPLACE INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'disc-1', ?, 12600)").run(G, `${mes}-02`);
    for (let j = 2; j <= 6; j++) {
        db.prepare("INSERT OR REPLACE INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, ?, ?)").run(
            G,
            `disc-${j}`,
            `${mes}-02`,
            12600 - j * 1400,
        );
        for (let i = 0; i < 10; i++) {
            const fecha = new Date(hoy.getTime() - (i + j) * 86400000).toISOString().slice(0, 10);
            const enMes = fecha.startsWith(mes) ? fecha : `${mes}-${String(1 + ((i + j) % 20)).padStart(2, "0")}`;
            dia.run(G, `disc-${j}`, enMes, 180 - j * 15 + i * 3);
        }
    }
    // 📊 Récords personales de #995 para las muestras de 📊 Récords.
    const insRecord = db.prepare(
        "INSERT OR REPLACE INTO perfil_records (guildId, userId, tipo, valor, dia, desde) VALUES (?, ?, ?, ?, ?, ?)",
    );
    insRecord.run(G, "disc-1", "xp", 1240, "2026-12-03", null);
    insRecord.run(G, "disc-1", "voz", 34200, "2026-10-18", null);
    insRecord.run(G, "disc-1", "racha", 34, null, null);
    insRecord.run(G, "disc-2", "xp", 800, "2026-12-03", "2026-10-28");
    insRecord.run(G, "disc-2", "voz", 7200, "2026-12-01", "2026-11-05");
    insRecord.run(G, "disc-2", "racha", 12, null, null);
    insRecord.run(G, "disc-largo", "xp", 99999, "2026-12-03", null);
    for (let i = 0; i < 10; i++)
        db.prepare(
            "INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel) VALUES (?, ?, 0, ?, ?) ON CONFLICT(guildId, userId) DO UPDATE SET xp_total = excluded.xp_total, nivel = excluded.nivel",
        ).run(G, `top-${i + 1}`, 5000 - i * 300, 20 - i);
    for (let i = 0; i < 10; i++) {
        const m = { id: `top-${i + 1}`, displayName: `Jugador ${i + 1}`, user: { id: `top-${i + 1}`, username: `Jugador${i + 1}` } };
        miembros.set(m.id, m);
        db.prepare("INSERT INTO usuarios (id, nombre) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre").run(
            m.id,
            m.displayName,
        );
        dinero.asegurarCuenta(m.id);
        db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(100 + i, 8000 - i * 400, m.id);
    }
    for (let i = 0; i < 8; i++) {
        for (let j = 0; j < 5; j++) {
            db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')").run(
                `top-${i + 1}`,
                new Date(Date.now() - j * 3600000).toISOString(),
                50 + i * 10,
            );
        }
    }
    for (let i = 0; i < 12; i++) {
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES ('disc-1', ?, ?, ?, ?)").run(
            new Date(Date.now() - i * 3600000).toISOString(),
            i % 2 ? `Compra en tienda: objeto de prueba ${i}` : `Ruleta: ${i % 3 ? "ganaste" : "perdiste"} ${i * 10}`,
            i % 2 ? -i * 10 : i * 10,
            i % 2 ? "tienda" : "casino",
        );
    }
    // Datos inventados para que 💰 Economía enseñe llenas Evolución y Fuera del gráfico: casino, cobros de
    // patrimonio, próximo cobro y objetos en el inventario (el dinero negro de disc-1 ya está arriba).
    const momentoMuestra = Date.now();
    for (const resultado of [3450, -2100]) {
        db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES ('disc-1', 'ruleta', ?, 100, ?, '{}')",
        ).run(new Date(momentoMuestra - 3600000).toISOString(), resultado);
    }
    const insertarCobro = db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES ('disc-1', ?, ?, ?, ?)");
    insertarCobro.run(new Date(momentoMuestra - 45 * 86400000).toISOString(), "Interés semanal del banco", 1120, "patrimonio");
    insertarCobro.run(new Date(momentoMuestra - 45 * 86400000).toISOString(), "Impuesto de patrimonio", -560, "impuesto");
    insertarCobro.run(new Date(momentoMuestra - 5 * 86400000).toISOString(), "Interés semanal del banco", 120, "patrimonio");
    insertarCobro.run(new Date(momentoMuestra - 5 * 86400000).toISOString(), "Impuesto de patrimonio", -60, "impuesto");
    db.prepare("INSERT OR REPLACE INTO patrimonio_usuario (userId, ultimo_ciclo) VALUES ('disc-1', ?)").run(momentoMuestra - 5 * 86400000);
    db.prepare("INSERT OR IGNORE INTO usuarios (id, nombre) VALUES ('disc-1', 'DuendeDePrueba')").run();
    const insertarObjeto = db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES ('disc-1', ?, ?)");
    for (let i = 1; i <= 12; i++) insertarObjeto.run(i, new Date(momentoMuestra).toISOString());
    // 📈 Evolución del dinero de #1075 para las muestras de 💰 Economía y 📜 Movimientos: 30 días de disc-1,
    // 3 días de disc-2 (pocos días) y un caso a cero y negativo.
    const { madridDateStr } = require("../src/systems/xp/rachas");
    const { sumarDias } = require("../src/core/zonaMadrid");
    const hoyMuestra = madridDateStr(new Date());
    const filaPatrimonio = db.prepare("INSERT OR REPLACE INTO patrimonio_diario (userId, dia, total) VALUES (?, ?, ?)");
    for (let i = 0; i < 30; i++) {
        const dia = sumarDias(hoyMuestra, -(29 - i));
        filaPatrimonio.run("disc-1", dia, 50000 + i * 400 - [0, 2500, 600, 1200][i % 4]);
    }
    for (let i = 0; i < 3; i++) filaPatrimonio.run("disc-2", sumarDias(hoyMuestra, -(2 - i)), 30000 + i * 150);
    dinero.asegurarCuenta("disc-cero");
    db.prepare("UPDATE banco SET enMano = 0, saldo = 0, negro = 0 WHERE userId = 'disc-cero'").run();
    filaPatrimonio.run("disc-cero", sumarDias(hoyMuestra, -1), 100);
    filaPatrimonio.run("disc-cero", hoyMuestra, -200);
    presentaciones.guardar("disc-1", "Vengo por el casino y me quedo por los sonidos ✨");
    db.prepare(
        "INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES ('disc-1', ?, 'Clasificación semanal: El más rico', 500, 'premio')",
    ).run(new Date(Date.now() - 8 * 86400000).toISOString());
    xp.setReward(G, 30, "rol-30", "Rango");
    xp.setRewardDescription(G, 30, "rol-30", "Desbloquea la vitrina de logros");
    db.prepare("UPDATE xp_users SET streak_dias = 12, streak_last_day = ? WHERE guildId = ? AND userId = 'disc-1'").run(hoyMuestra, G);
    db.prepare("UPDATE xp_users SET streak_dias = 0, streak_last_day = NULL WHERE guildId = ? AND userId = 'disc-2'").run(G);
    cumpleanos.guardar("disc-1", G, 29, 2);
    cumpleanos.guardar("disc-2", G, 14, 10);
    cumpleanos.guardar("disc-3", G, 1, 1);
    const partidosMuestra = [
        {
            match_id: "muestra-1",
            home_team: "Betis",
            away_team: "Sevilla",
            start_time: new Date(Date.now() + 2 * 86400000).toISOString(),
            deporte: "laliga",
            cuota_home: 2.1,
            cuota_draw: 3.3,
            cuota_away: 3.4,
        },
        {
            match_id: "muestra-2",
            home_team: "Real Madrid",
            away_team: "Getafe",
            start_time: new Date(Date.now() + 3 * 86400000).toISOString(),
            deporte: "laliga",
            cuota_home: 1.35,
            cuota_draw: 4.8,
            cuota_away: 7.5,
        },
    ];
    const insertarPartido = db.prepare(
        `INSERT OR REPLACE INTO apuestas_partidos
         (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away)
         VALUES (@match_id, @home_team, @away_team, @start_time, 'abierto', @deporte, @cuota_home, @cuota_draw, @cuota_away)`,
    );
    for (const p of partidosMuestra) insertarPartido.run(p);
    favoritos.seguir("disc-1", "Betis");
    favoritos.seguir("disc-1", "Real Madrid");
    const insertarLogro = db.prepare(
        "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt, importado) VALUES (?, ?, ?, 10, ?, ?)",
    );
    const catalogo = achievements.CATALOG;
    for (let i = 0; i < 30; i++) insertarLogro.run(G, "disc-1", catalogo[i].id, Date.now() - i * 1000, i === 0 ? 1 : 0);
    for (let i = 0; i < 12; i++) insertarLogro.run(G, `top-${(i % 10) + 1}`, catalogo[i].id, Date.now() - i * 1000, 0);
    vitrina.fijar(G, "disc-1", [catalogo[0].id, catalogo[1].id, catalogo[2].id]);
    const catPlex = catalogo.find((a) => a.category === "plex");
    if (catPlex) insertarLogro.run(G, "disc-1", catPlex.id, Date.now() - 5000, 0);
    ayudaPlex.vincular(G, 1, 2, 3);
    ayudaPlex.bibliotecaCompleta(G);
    for (let i = 0; i < 6; i++) {
        ayudaPlex.peli(G, `p${i}`, `Película de prueba ${i}`, 2000 + i);
        ayudaPlex.verPeli(G, 1, `p${i}`, `Película de prueba ${i}`, 2000 + i, {
            audio: i < 3 ? "en" : "es",
            subs: i < 3 ? "es" : "no",
        });
    }
    ayudaPlex.serie(G, "dark", "Dark", { 1: [1, 2, 3, 4, 5] });
    ayudaPlex.verEps(G, 1, "dark", "Dark", [[1, 1]], { audio: "en", subs: "es" });
    plexTrofeos.setOculto(G, "disc-2", true);
    db.prepare("UPDATE xp_users SET nivel = 50 WHERE guildId = ? AND userId = 'disc-5'").run(G);

    limite.fijar("disc-1", 500, "dia");
    limite.fijar("disc-1", 900, "dia");
    negocios.comprar("disc-1", G, "lavanderia");
    seguro.comprar("disc-1", G);
    depositos.crear("disc-1", G, 5000, 30);
    const encargos = require("../src/systems/encargos");
    const deSemana = encargos.deLaSemana(G, "disc-1");
    if (deSemana.encargos[0]) encargos.registrar(G, "disc-1", deSemana.encargos[0].categoria, 2);
    db.prepare(
        "INSERT INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES ('top-1', 1200, 8, 6, 2), ('top-2', 400, 6, 3, 3), ('top-3', -150, 5, 1, 4)",
    ).run();
    db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES ('disc-1', 'TTCL', 12.5)").run();
    db.prepare(
        "INSERT INTO clasificacion_historial (guildId, semana, categoria, userId, valor) VALUES (?, '2026-12-14', 'rico', 'disc-1', 1), (?, '2026-12-07', 'activo', 'disc-2', 1)",
    ).run(G, G);
    db.prepare(
        "INSERT INTO plex_resenas (guildId, userId, clave, tipo, titulo, nota, texto, spoilers, me_gusta, oculto, creado_en, actualizado_en) VALUES (?, 'disc-1', 'dark|2020', 'tv', 'Dark', 5, 'Muy buena', 0, 0, 0, ?, ?)",
    ).run(G, Date.now(), Date.now());
    privacidad.fijar("disc-3", true);

    // 🛡️ Datos inventados del pase (temporada actual y una cerrada) y de las invitaciones para sus pantallas.
    const ahoraMuestra = Date.now();
    const temporadaActual = paseSistema.temporadaDe(ahoraMuestra).numero;
    for (const [id, xp] of [
        ["disc-1", 430],
        ["disc-2", 260],
        ["disc-3", 120],
        ["top-1", 900],
    ]) {
        db.prepare("INSERT OR REPLACE INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)").run(
            G,
            temporadaActual,
            id,
            xp,
        );
    }
    for (const [userId, nivel] of [
        ["disc-1", 1],
        ["disc-1", 2],
        ["disc-2", 1],
    ]) {
        db.prepare("INSERT OR REPLACE INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, ?, ?, ?)").run(
            G,
            temporadaActual,
            userId,
            nivel,
            ahoraMuestra,
        );
    }
    const diaMuestra = paseSistema.diaDe(ahoraMuestra);
    misionesDeHoy(ahoraMuestra).forEach((m, i) => {
        db.prepare(
            "INSERT OR REPLACE INTO pase_misiones (guildId, temporada, userId, dia, mision, progreso, completada) VALUES (?, ?, 'disc-1', ?, ?, ?, ?)",
        ).run(G, temporadaActual, diaMuestra, m.id, i === 0 ? Math.min(12, m.meta) : i === 1 ? m.meta : 0, i === 1 ? 1 : 0);
    });
    const pasada = temporadaActual - 1;
    if (pasada >= 0) {
        for (const [id, xp] of [
            ["disc-1", 2000],
            ["disc-2", 300],
            ["disc-3", 50],
        ]) {
            db.prepare("INSERT OR IGNORE INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)").run(G, pasada, id, xp);
        }
        for (const nivel of [1, 2, 3]) {
            db.prepare(
                "INSERT OR IGNORE INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, 'disc-1', ?, ?)",
            ).run(G, pasada, nivel, ahoraMuestra);
        }
        historialPase.guardarResumen(G, pasada, ahoraMuestra);
    }
    const DIA = 24 * 3600 * 1000;
    const invitar = (invitadoId, invitadorId, codigo, entro) =>
        invitacionesSistema.registrar({ guildId: G, invitadoId, invitadorId, codigo, cuentaCreada: ahoraMuestra - 400 * DIA }, entro);
    for (const [invitado, invitador, offset] of [
        ["inv-disc-1a", "disc-1", 30],
        ["inv-disc-1b", "disc-1", 25],
        ["inv-disc-2a", "disc-2", 28],
        ["inv-disc-2b", "disc-2", 22],
        ["inv-disc-2c", "disc-2", 16],
    ]) {
        invitar(invitado, invitador, "muestra", ahoraMuestra - offset * DIA);
        invitacionesSistema.madurar({ guildId: G, invitadoId: invitado, esMiembro: true, nivel: 6 }, ahoraMuestra);
    }
    invitar("inv-pendiente-1", "disc-1", "muestra", ahoraMuestra - 2 * DIA);
    invitar("inv-pendiente-2", "disc-1", "muestra", ahoraMuestra - 5 * DIA);
    invitacionesSistema.registrar(
        { guildId: G, invitadoId: "inv-invalida", invitadorId: "disc-1", codigo: "muestra", cuentaCreada: ahoraMuestra },
        ahoraMuestra,
    );

    // Escenarios pequeños para los casos límite de podio y pase de #1074 (otros servidores para no mezclar).
    const GUILD_LARGO = `${G}-largo`;
    const GUILD_DOS = `${G}-dos`;
    const GUILD_VACIO = `${G}-vacio`;
    const guildLargo = {
        id: GUILD_LARGO,
        name: "Bosque de los nombres largos",
        memberCount: 1,
        members: { cache: new Map([["disc-largo", miembros.get("disc-largo")]]), fetch: jestFetch(miembros) },
        roles: { cache: new Map() },
        iconURL: () => "https://cdn.example/icono.png",
    };
    const guildDos = {
        id: GUILD_DOS,
        name: "Dos duendes",
        memberCount: 2,
        members: {
            cache: new Map([
                ["disc-1", miembros.get("disc-1")],
                ["disc-2", miembros.get("disc-2")],
            ]),
            fetch: jestFetch(miembros),
        },
        roles: { cache: new Map() },
        iconURL: () => "https://cdn.example/icono.png",
    };
    const guildVacio = {
        id: GUILD_VACIO,
        name: "Servidor vacío",
        memberCount: 0,
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map() },
        iconURL: () => "https://cdn.example/icono.png",
    };
    for (const [gid, filas] of [
        [GUILD_LARGO, [["disc-largo", 350, 3]]],
        [
            GUILD_DOS,
            [
                ["disc-1", 5000, 10],
                ["disc-2", 3200, 8],
            ],
        ],
    ]) {
        for (const [userId, xpTotal, nivel] of filas)
            db.prepare(
                "INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max) VALUES (?, ?, 0, ?, ?, 0, 0, 0)",
            ).run(gid, userId, xpTotal, nivel);
    }

    // 🏅 Logros que no comparten (#994): un servidor propio para las listas, la paginación, secretos, Plex oculto,
    // sin diferencias y nombre largo.
    const GUILD_LOGROS = `${G}-logros`;
    const guildLogros = { ...guild, id: GUILD_LOGROS, name: "Bosque de los logros" };
    guildSettings.setSetting(GUILD_LOGROS, "logros.enabled", true);
    const insLogro = db.prepare(
        "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, ?, ?)",
    );
    const visiblesLogro = catalogo.filter((a) => a.category !== "plex" && !a.hidden);
    const loteA = visiblesLogro.slice(0, 12);
    const loteB = visiblesLogro.slice(12, 24);
    for (const a of loteA) insLogro.run(GUILD_LOGROS, "disc-1", a.id, a.target || 1, ahoraMuestra - 5000);
    for (const a of loteB) insLogro.run(GUILD_LOGROS, "disc-2", a.id, a.target || 1, ahoraMuestra - 4000);
    if (loteB[0]) insLogro.run(GUILD_LOGROS, "disc-1", loteB[0].id, Math.max(1, Math.floor((loteB[0].target || 100) * 0.4)), null);
    const plexLinkLogros = catalogo.find((a) => a.category === "plex" && !a.hidden);
    const secretoLogros = catalogo.find((a) => a.hidden && a.category !== "plex");
    plexLinks.setLink(GUILD_LOGROS, "disc-2", "t-2", "luis");
    plexTrofeos.setOculto(GUILD_LOGROS, "disc-2", true);
    if (secretoLogros) insLogro.run(GUILD_LOGROS, "disc-2", secretoLogros.id, 1, ahoraMuestra - 3000);
    if (plexLinkLogros) insLogro.run(GUILD_LOGROS, "disc-2", plexLinkLogros.id, plexLinkLogros.target || 1, ahoraMuestra - 2000);
    // Con secretos y Plex oculto de verdad: el otro solo tiene Charlatán visible; el secreto y el Plex no deben salir.
    insLogro.run(GUILD_LOGROS, "disc-3", "primer_mensaje", 1, ahoraMuestra - 1000);
    insLogro.run(GUILD_LOGROS, "disc-4", "charlatan_100", 100, ahoraMuestra - 1000);
    insLogro.run(GUILD_LOGROS, "disc-3", "charlatan_100", 40, null);
    plexLinks.setLink(GUILD_LOGROS, "disc-4", "t-4", "elfo");
    plexTrofeos.setOculto(GUILD_LOGROS, "disc-4", true);
    if (secretoLogros) insLogro.run(GUILD_LOGROS, "disc-4", secretoLogros.id, 1, ahoraMuestra - 1000);
    if (plexLinkLogros) insLogro.run(GUILD_LOGROS, "disc-4", plexLinkLogros.id, plexLinkLogros.target || 1, ahoraMuestra - 1000);
    // Sin diferencias: los dos con el mismo logro.
    insLogro.run(GUILD_LOGROS, "disc-5", "primer_mensaje", 1, ahoraMuestra - 1000);
    insLogro.run(GUILD_LOGROS, "disc-6", "primer_mensaje", 1, ahoraMuestra - 1000);
    // Nombre largo: disc-largo tiene logros que disc-5 no.
    insLogro.run(GUILD_LOGROS, "disc-largo", "veterano_1000", 1000, ahoraMuestra - 1000);
    insLogro.run(GUILD_LOGROS, "disc-largo", "xp_1000", 1000, ahoraMuestra - 1000);

    // La economía de muestra queda con banco y dinero negro visibles y cobros de patrimonio con cifras.
    db.prepare("UPDATE banco SET saldo = saldo + 60000, negro = 2400 WHERE userId = 'disc-1'").run();
    const muestras = [];
    const anadir = (nombre, payload) => muestras.push([nombre, payload]);
    anadir("01-perfil-propio", await perfil.buildPerfil(guild, "disc-1", "disc-1", null, { tarjeta: true }));
    anadir("02-perfil-ajeno", await perfil.buildPerfil(guild, "disc-1", "disc-2", null, { tarjeta: true }));
    anadir("01b-perfil-respaldo-sin-imagen", await perfil.buildPerfil(guild, "disc-1", "disc-1"));
    const avisoPerfil = "✅ Presentación actualizada.";
    anadir(
        "01c-perfil-progreso-propio",
        await perfil.buildPerfil(guild, "disc-1", "disc-1", avisoPerfil, { tarjeta: true, seccion: "progreso" }),
    );
    anadir(
        "01d-perfil-sobremi-propio",
        await perfil.buildPerfil(guild, "disc-1", "disc-1", avisoPerfil, { tarjeta: true, seccion: "sobremi" }),
    );
    anadir("01e-perfil-progreso-ajeno", await perfil.buildPerfil(guild, "disc-1", "disc-2", null, { tarjeta: true, seccion: "progreso" }));
    anadir("01f-perfil-sobremi-ajeno", await perfil.buildPerfil(guild, "disc-2", "disc-1", null, { tarjeta: true, seccion: "sobremi" }));
    anadir("02b-perfil-sin-presentacion-racha-premios", await perfil.buildPerfil(guild, "disc-2", "disc-2", null, { tarjeta: true }));
    anadir(
        "02d-perfil-progreso-sin-extras",
        await perfil.buildPerfil(guild, "disc-2", "disc-2", null, { tarjeta: true, seccion: "progreso" }),
    );
    anadir(
        "02e-perfil-sobremi-sin-extras",
        await perfil.buildPerfil(guild, "disc-2", "disc-2", null, { tarjeta: true, seccion: "sobremi" }),
    );
    anadir("02c-perfil-economia-oculta", await perfil.buildPerfil(guild, "disc-1", "disc-3", null, { tarjeta: true, seccion: "sobremi" }));
    prestamos.aceptar("disc-1", 1000, G);
    const avisoEconomia = "🏦 Has ingresado **2.000** 🪙.";
    anadir(
        "03-economia-propia",
        await economia.buildEconomia({ viewerId: "disc-1", nombre: "DuendeDePrueba", guildId: G, aviso: avisoEconomia }),
    );
    for (const [seccion, nombre] of [
        ["mover", "03c-economia-mover"],
        ["retos", "03d-economia-retos"],
        ["seguridad", "03e-economia-seguridad"],
        ["evolucion", "03f-economia-evolucion"],
        ["fuera", "03g-economia-fuera"],
    ]) {
        anadir(
            nombre,
            await economia.buildEconomia({
                viewerId: "disc-1",
                nombre: "DuendeDePrueba",
                guildId: G,
                aviso: avisoEconomia,
                seccion,
            }),
        );
    }
    anadir(
        "04-economia-ajena",
        await economia.buildEconomia({ viewerId: "disc-2", targetId: "disc-1", nombre: "DuendeDePrueba", guildId: G }),
    );
    anadir("05-economia-oculta", await economia.buildEconomia({ viewerId: "disc-1", targetId: "disc-3", nombre: "Hada", guildId: G }));
    anadir("06-movimientos", economia.buildMovimientos("disc-1", "disc-1", "todo", 0));
    anadir("06b-movimientos-pocos-dias", economia.buildMovimientos("disc-2", "disc-2", "todo", 0));
    anadir("06c-movimientos-cero-negativo", economia.buildMovimientos("disc-cero", "disc-cero", "todo", 0));
    anadir("06d-movimientos-ajenos", economia.buildMovimientos("disc-2", "disc-1", "todo", 0));
    anadir("03b-economia-cero", await economia.buildEconomia({ viewerId: "disc-cero", nombre: "Cero", guildId: G }));
    anadir("07-transferir", economia.buildElegirDestinatario("disc-1"));
    anadir("08-logros", perfil.buildLogros(G, "disc-1", "disc-1"));
    anadir("08b-logros-sin-imagen", perfil.buildLogros(G, "disc-1", "disc-1", 0, false, "todos", null, { sinDibujo: true }));
    anadir("09-logros-plex", perfil.buildLogros(G, "disc-1", "disc-1", 0, false, "cat-plex"));
    anadir("10-logros-secretos", perfil.buildLogros(G, "disc-1", "disc-1", 0, true));
    anadir(
        "11-logros-aviso",
        perfil.buildLogros(G, "disc-1", "disc-1", 0, false, "todos", "✅ Los premios de los logros ya se cobran solos al conseguirlos."),
    );
    anadir("12-vitrina", vitrinaPanel.pantalla(G, "disc-1", "disc-1"));
    anadir("12b-vitrina-sin-imagen", vitrinaPanel.pantalla(G, "disc-1", "disc-1", { sinDibujo: true }));
    vitrina.fijar(G, "disc-1", []);
    anadir("12c-vitrina-vacia-con-logros", vitrinaPanel.pantalla(G, "disc-1", "disc-1", { guild }));
    vitrina.fijar(G, "disc-1", [catalogo[0].id, catalogo[1].id, catalogo[2].id]);
    anadir("13-comparar", await comparar.buildComparar(guild, "disc-1", "disc-1", "disc-2"));
    anadir("13b-comparar-sin-imagen", await metaDe(await comparar.buildComparar(guild, "disc-1", "disc-1", "disc-2")).sinImagen());
    anadir("14-comparar-elegir", comparar.pantallaElegir("disc-1", "disc-1"));
    anadir("15-plex", perfil.buildPlex(guild, "disc-1", "disc-1"));
    anadir("15b-plex-sin-imagen", perfil.buildPlex(guild, "disc-1", "disc-1", { sinDibujo: true }));
    anadir("16-plex-otro", perfil.buildPlex(guild, "disc-1", "disc-2"));
    anadir("17-plex-oculto", perfil.buildPlex(guild, "disc-1", "disc-2"));
    anadir("18-recompensas", perfil.buildRecompensas(guild, "disc-1", "disc-1"));
    anadir("18b-recompensas-sin-imagen", perfil.buildRecompensas(guild, "disc-1", "disc-1", { sinDibujo: true }));
    // 🏆 Flechas (#694): la pantalla sin foto anterior y luego todas con la foto de la semana pasada (▲ ▼ = 🆕).
    anadir("19a-ranking-sin-foto-anterior", await rankings.buildRankings(guild, "disc-1", "disc-1", "nivel", 0));
    const ahoraFlechas = new Date();
    const semanaFlechas = rankingFotos.semanaDe(ahoraFlechas.getTime() - 7 * 86400000);
    const presentesFlechas = new Set(miembros.keys());
    const insertarFotoFlechas = db.prepare(
        "INSERT OR REPLACE INTO ranking_fotos (guildId, semana, ranking, orden, creada) VALUES (?, ?, ?, ?, ?)",
    );
    const ordenViejoFlechas = (actual) => {
        if (actual.length <= 1) return [...actual];
        const orden = [...actual];
        if (orden.length >= 3) [orden[0], orden[2]] = [orden[2], orden[0]];
        else [orden[0], orden[1]] = [orden[1], orden[0]];
        if (orden.length > 4) [orden[3], orden[4]] = [orden[4], orden[3]];
        const corte = Math.min(orden.length - 1, 9);
        return orden.filter((_, i) => i !== corte);
    };
    for (const clave of rankingFotos.CLAVES) {
        const actual = rankingFotos.listaDe(G, clave, ahoraFlechas.getTime(), presentesFlechas);
        insertarFotoFlechas.run(G, semanaFlechas, clave, JSON.stringify(ordenViejoFlechas(actual)), ahoraFlechas.getTime());
    }
    for (const tipo of Object.keys(rankings.RANKINGS)) {
        anadir(`19-ranking-${tipo}`, await rankings.buildRankings(guild, "disc-1", "disc-1", tipo, 0));
    }
    anadir("19b-ranking-riqueza-oculto", await rankings.buildRankings(guild, "disc-3", "disc-3", "riqueza", 0));
    anadir("19c-ranking-riqueza-oculto-privado", await rankings.buildRankings(guild, "disc-3", "disc-3", "riqueza", 0, true));
    const nivelPodio = await rankings.buildRankings(guild, "disc-1", "disc-1", "nivel", 0);
    anadir("19d-ranking-nivel-sin-imagen", await metaDe(nivelPodio).sinImagen());
    anadir("19e-ranking-plex-sin-vinculo", await rankings.buildRankings(guildVacio, "nadie", "nadie", "plex"));
    anadir("19f-ranking-semana-sin-canal", await rankings.buildRankings(guild, "disc-1", "disc-1", "semana", 0));
    guildSettings.setSetting(G, "clasificacion.canal", "canal-clasificacion");
    anadir("19g-ranking-semana-con-canal", await rankings.buildRankings(guild, "disc-1", "disc-1", "semana", 0));
    guildSettings.setSetting(G, "clasificacion.canal", "");
    anadir("20-encargos", encargosPanel.pantallaEncargos(G, "disc-1"));
    anadir("21-limite", limitePanel.buildLimite("disc-1"));
    anadir("22-limite-sin", limitePanel.buildLimite("disc-2"));
    anadir("23-negocios", negociosPanel.buildNegocios("disc-1"));
    anadir("24-seguro", seguroPanel.buildSeguro("disc-1", G));
    anadir("25-deposito", depositoPanel.buildDeposito("disc-2", G));
    anadir("26-deposito-activo", depositoPanel.buildDeposito("disc-1", G));
    anadir("27-deposito-confirmar", depositoPanel.buildConfirmar("disc-1", G));

    let colorCon = null;
    let colorSin = null;
    await colorPanel.abrir({ guildId: G, user: { id: "disc-5" }, reply: async (p) => (colorCon = p) }, "disc-5", "disc-5");
    await colorPanel.abrir({ guildId: G, user: { id: "disc-4" }, reply: async (p) => (colorSin = p) }, "disc-4", "disc-4");
    anadir("28-color", colorCon);
    anadir("29-color-sin-nivel", colorSin);
    anadir("30-mis-ajustes", buildAjustes(G, "disc-1"));
    anadir(
        "30b-mis-ajustes-aviso",
        buildAjustes(G, "disc-1", "🙈 Tu economía queda oculta en tu perfil, en Economía y en los rankings de dinero."),
    );
    anadir("30c-mis-ajustes-avisos", buildAjustes(G, "disc-1", null, { seccion: "avisos" }));
    anadir("30d-mis-ajustes-personal", buildAjustes(G, "disc-1", null, { seccion: "personal" }));
    anadir("30e-mis-ajustes-personal-vacio", buildAjustes(G, "disc-5", null, { seccion: "personal" }));
    anadir("31-avisos-dm", buildAvisos("disc-1"));
    avisosDm.fijarNoMolestar("disc-1", true);
    anadir("31b-avisos-dm-no-molestar", buildAvisos("disc-1", { origen: "avisos" }));
    avisosDm.fijarNoMolestar("disc-1", false);
    const previaColor = await colorPanel.dibujarPrevia({ nombre: "DuendeDePrueba", color: "Rojo" });
    fs.writeFileSync(path.join(outDir, "color-vista-previa-rojo.png"), previaColor);
    anadir("32-color-vista-previa", colorPanel.construirPrevia("disc-1", "disc-1", "Rojo", previaColor));
    anadir("33-color-vista-previa-sin-imagen", colorPanel.construirPrevia("disc-1", "disc-1", "Azul", null));
    anadir("34-presentacion-modal", formularioPresentacion("disc-1"));
    anadir("35-cumpleanos", buildCumpleanos(G, "disc-1"));
    anadir("36-cumpleanos-sin-fecha", buildCumpleanos(G, "disc-5"));
    anadir("37-cumpleanos-modal", formularioCumple("disc-1", "disc-1", { dia: 29, mes: 2 }));
    anadir("38-equipos", buildEquipos("disc-1"));
    anadir("39-equipos-sin-equipos", buildEquipos("disc-2"));
    anadir("40-equipos-resultados", buildResultadosEquipos("disc-1", "real", ["Real Madrid", "Real Sociedad"]));
    anadir("41-equipos-sin-resultados", buildResultadosEquipos("disc-1", "equipo inventado", []));
    const paseResumen = pantallaPase(G, "disc-1", "resumen", { ahora: ahoraMuestra, guild });
    anadir("42-pase-resumen", paseResumen);
    anadir("42b-pase-sin-datos", pantallaPase(G, "disc-sin-pase", "resumen", { ahora: ahoraMuestra, guild }));
    anadir("42c-pase-resumen-sin-imagen", await metaDe(paseResumen).sinImagen());
    const GUILD_MAX = `${G}-pase-max`;
    const guildMax = { ...guildVacio, id: GUILD_MAX, name: "Servidor del nivel máximo", memberCount: 1 };
    db.prepare("INSERT OR REPLACE INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, 'disc-max', ?)").run(
        GUILD_MAX,
        temporadaActual,
        1e7,
    );
    anadir("42d-pase-ultimo-nivel", pantallaPase(GUILD_MAX, "disc-max", "resumen", { ahora: ahoraMuestra, guild: guildMax }));
    guildSettings.setSetting(G, "pase.activo", false);
    anadir("42e-pase-desactivado", pantallaPase(G, "disc-1", "resumen", { ahora: ahoraMuestra, guild }));
    guildSettings.setSetting(G, "pase.activo", true);
    anadir("43-pase-niveles", pantallaPase(G, "disc-1", "niveles", { ahora: ahoraMuestra }));
    anadir("44-pase-misiones", pantallaPase(G, "disc-1", "misiones", { ahora: ahoraMuestra }));
    const paseTop = pantallaPase(G, "disc-1", "top", { ahora: ahoraMuestra, guild });
    anadir("45-pase-top", paseTop);
    anadir("45b-pase-top-sin-datos", pantallaPase(GUILD_VACIO, "nadie", "top", { ahora: ahoraMuestra, guild: guildVacio }));
    anadir("45c-pase-top-sin-imagen", await metaDe(paseTop).sinImagen());
    anadir("46-pase-topes", pantallaPase(G, "disc-1", "topes", { ahora: ahoraMuestra }));
    anadir("47-pase-historial", pantallaPase(G, "disc-1", "historial", { ahora: ahoraMuestra }));
    anadir(
        "47b-pase-historial-sin-temporadas",
        pantallaPase(GUILD_VACIO, "nadie", "historial", { ahora: ahoraMuestra, guild: guildVacio }),
    );
    anadir("48-invitaciones", pantallaInvitaciones(G, "disc-1"));
    anadir("53-mas-detalles-propio", await perfil.buildDetalles(guild, "disc-1", "disc-1"));
    anadir("53b-mas-detalles-progreso", await perfil.buildDetalles(guild, "disc-1", "disc-1", { seccion: "progreso" }));
    anadir("53c-mas-detalles-progreso-ajeno", await perfil.buildDetalles(guild, "disc-1", "disc-2", { seccion: "progreso" }));
    anadir("53d-mas-detalles-ventajas", await perfil.buildDetalles(guild, "disc-1", "disc-1", { seccion: "ventajas" }));
    anadir("53e-mas-detalles-hitos", await perfil.buildDetalles(guild, "disc-1", "disc-1", { seccion: "hitos" }));
    anadir("53f-mas-detalles-hitos-ajeno", await perfil.buildDetalles(guild, "disc-1", "disc-2", { seccion: "hitos" }));
    const horaMuestra = require("../src/core/zonaMadrid").momentoMadrid(Date.now()).hora;
    guildSettings.setManySettings(G, {
        "eventos.xp_activo": 1,
        "eventos.xp_mult": 2,
        "eventos.xp_desde": horaMuestra,
        "eventos.xp_hasta": (horaMuestra + 1) % 24,
    });
    anadir("53g-mas-detalles-hitos-evento", await perfil.buildDetalles(guild, "disc-1", "disc-1", { seccion: "hitos" }));
    guildSettings.setManySettings(G, { "eventos.xp_activo": 0 });
    anadir("54-mas-detalles-ajeno", await perfil.buildDetalles(guild, "disc-1", "disc-2"));
    anadir(
        "55-perfil-propio-nombre-largo-sin-avatar",
        await perfil.buildPerfil(guild, "disc-largo", "disc-largo", null, { tarjeta: true }),
    );
    anadir("56-ranking-nivel-podio-una-persona", await rankings.buildRankings(guildLargo, "disc-largo", "disc-largo", "nivel"));
    anadir("57-ranking-nivel-podio-dos-personas", await rankings.buildRankings(guildDos, "disc-1", "disc-1", "nivel"));
    anadir("58-ranking-nivel-sin-datos", await rankings.buildRankings(guildVacio, "nadie", "nadie", "nivel"));
    // 🖼️ Pantallas propias y ajenas y casos límite de las imágenes de #1077.
    anadir("59-recompensas-ajena", perfil.buildRecompensas(guild, "disc-1", "disc-2"));
    anadir("59b-recompensas-ajena-sin-imagen", perfil.buildRecompensas(guild, "disc-1", "disc-2", { sinDibujo: true }));
    anadir("60-comparar-con-oculta", await comparar.buildComparar(guild, "disc-1", "disc-3", "disc-5"));
    anadir(
        "60b-comparar-con-oculta-sin-imagen",
        await metaDe(await comparar.buildComparar(guild, "disc-1", "disc-3", "disc-5")).sinImagen(),
    );
    anadir("61-vitrina-vacia", vitrinaPanel.pantalla(G, "disc-2", "disc-2", { guild }));
    anadir("62-plex-sin-vinculo", perfil.buildPlex(guild, "disc-4", "disc-4"));
    anadir("63-plex-ajeno-visible", perfil.buildPlex(guild, "disc-2", "disc-1"));
    anadir(
        "64-vitrina-sin-guardar",
        vitrinaPanel.pantalla(G, "disc-1", "disc-1", {
            guild,
            pendiente: [catalogo[0].id, catalogo[2].id, catalogo[4].id],
        }),
    );
    anadir("65-vitrina-sin-guardar-vacia", vitrinaPanel.pantalla(G, "disc-1", "disc-1", { guild, pendiente: [] }));

    // 🖼️ Estilo de la tarjeta según el rango (#692): menú, vista previa y sin rangos anteriores.
    miembros.set("disc-sin-rangos", {
        id: "disc-sin-rangos",
        displayName: "Duende sin rango",
        user: {
            id: "disc-sin-rangos",
            username: "DuendeSinRango",
            globalName: "Duende sin rango",
            bot: false,
            displayAvatarURL: () => null,
        },
        roles: { cache: new Map() },
    });
    anadir("66-tarjeta-menu", tarjetaPanel.pantallaMenu({ guildId: G, userId: "disc-1" }));
    const previaTarjeta = await tarjetaPanel.dibujarPrevia({
        guild,
        guildId: G,
        userId: "disc-1",
        clave: "oro",
        member: miembros.get("disc-1"),
    });
    fs.writeFileSync(path.join(outDir, "tarjeta-vista-previa-oro.png"), previaTarjeta);
    anadir("67-tarjeta-vista-previa", tarjetaPanel.construirPrevia("disc-1", "disc-1", "oro", previaTarjeta));
    anadir("68-tarjeta-sin-anteriores", tarjetaPanel.pantallaMenu({ guildId: G, userId: "disc-sin-rangos" }));
    // 📊 Récords personales de #995: propio, ajeno con historial parcial, sin datos y ajeno con nombre largo.
    anadir("69-records-propio", await perfil.buildRecords(guild, "disc-1", "disc-1"));
    anadir("69b-records-propio-sin-imagen", await perfil.buildRecords(guild, "disc-1", "disc-1", { sinDibujo: true }));
    anadir("70-records-ajeno-parcial", await perfil.buildRecords(guild, "disc-1", "disc-2"));
    anadir("71-records-sin-datos", await perfil.buildRecords(guild, "disc-5", "disc-5"));
    anadir("72-records-ajeno-nombre-largo", await perfil.buildRecords(guild, "disc-1", "disc-largo"));
    // 🏅 Logros que no comparten (#994): dos listas con paginación, secretos y Plex oculto, sin diferencias y nombre largo.
    anadir("73-comparar-logros-solo-a", await compararLogros.buildCompararLogros(guildLogros, "disc-1", "disc-1", "disc-2", "a", 0));
    anadir(
        "74-comparar-logros-solo-a-pagina-2",
        await compararLogros.buildCompararLogros(guildLogros, "disc-1", "disc-1", "disc-2", "a", 1),
    );
    anadir("75-comparar-logros-solo-b", await compararLogros.buildCompararLogros(guildLogros, "disc-1", "disc-1", "disc-2", "b", 0));
    anadir(
        "76-comparar-logros-secretos-plex-oculto",
        await compararLogros.buildCompararLogros(guildLogros, "disc-3", "disc-3", "disc-4", "b", 0),
    );
    anadir(
        "77-comparar-logros-sin-diferencias",
        await compararLogros.buildCompararLogros(guildLogros, "disc-5", "disc-5", "disc-6", "a", 0),
    );
    anadir(
        "78-comparar-logros-nombre-largo",
        await compararLogros.buildCompararLogros(guildLogros, "disc-largo", "disc-largo", "disc-5", "a", 0),
    );

    const contextoPendiente = (userId) => ({
        guildId: G,
        channelId: "canal-muestra",
        user: { id: userId },
        member: { id: userId, roles: { cache: new Map() } },
    });
    anadir("49-pendiente-disponible", buildPendiente(G, "disc-1", { interaccion: contextoPendiente("disc-1"), ahora: ahoraMuestra }));
    db.prepare(
        `INSERT OR REPLACE INTO action_limits (guildId, scope, userId, lastTs, day, dayCount)
         VALUES (?, 'trabajar', 'disc-2', ?, ?, 1)`,
    ).run(G, ahoraMuestra - 10 * 60 * 1000, paseSistema.diaDe(ahoraMuestra));
    misionesDeHoy(ahoraMuestra).forEach((m) => {
        db.prepare(
            `INSERT OR REPLACE INTO pase_misiones (guildId, temporada, userId, dia, mision, progreso, completada)
             VALUES (?, ?, 'disc-2', ?, ?, ?, 1)`,
        ).run(G, temporadaActual, diaMuestra, m.id, m.meta);
    });
    db.prepare("UPDATE xp_users SET streak_dias = 4, streak_last_day = ? WHERE guildId = ? AND userId = 'disc-2'").run(
        paseSistema.diaDe(ahoraMuestra),
        G,
    );
    anadir("50-pendiente-en-espera", buildPendiente(G, "disc-2", { interaccion: contextoPendiente("disc-2"), ahora: ahoraMuestra }));
    const encargosDisc2 = encargos.deLaSemana(G, "disc-2", ahoraMuestra);
    db.prepare(
        `UPDATE encargos SET completado_en = ?, reclamado_en = NULL
         WHERE guildId = ? AND userId = 'disc-2' AND semana = ? AND slot = 0`,
    ).run(ahoraMuestra, G, encargosDisc2.semana);
    db.prepare("DELETE FROM pase_recompensas WHERE guildId = ? AND temporada = ? AND userId = 'disc-2'").run(G, temporadaActual);
    anadir("51-pendiente-sin-cobrar", buildPendiente(G, "disc-2", { interaccion: contextoPendiente("disc-2"), ahora: ahoraMuestra }));
    guildSettings.setSetting(G, "pase.activo", false);
    xp.setConfig(G, "streak_enabled", "0");
    guildSettings.setCommandAcl(G, "trabajar", { enabled: false });
    anadir("52-pendiente-desactivado", buildPendiente(G, "disc-1", { interaccion: contextoPendiente("disc-1"), ahora: ahoraMuestra }));
    guildSettings.setSetting(G, "pase.activo", true);
    xp.setConfig(G, "streak_enabled", "1");
    guildSettings.setCommandAcl(G, "trabajar", { enabled: true, allowedChannels: [], allowedRoles: [] });

    const interaccionMuestra = { guild, user: { id: "disc-1" }, member: miembros.get("disc-1"), message: null };
    for (const muestra of muestras) {
        const payload = muestra[1];
        if (!payload || !metaDe(payload)) continue;
        const prep = await prepararImagen(interaccionMuestra, payload, { animada: false });
        if (prep.conImagen) muestra[1] = prep.payload;
        else if (prep.fallback) muestra[1] = await prep.fallback();
    }
    const salidaHtml = [];
    for (const [nombre, payload] of muestras) {
        if (!payload) continue;
        if (esModal(payload)) {
            const png = Buffer.from(
                (
                    await renderAsync(svgModal(payload), {
                        font: {
                            fontFiles: [
                                path.join(__dirname, "../assets/fonts/Outfit-Regular.ttf"),
                                path.join(__dirname, "../assets/fonts/Outfit-Bold.ttf"),
                                "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                                "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                                "/usr/share/fonts/opentype/unifont/unifont_upper.otf",
                            ],
                            loadSystemFonts: false,
                            defaultFontFamily: "Outfit",
                        },
                    })
                ).asPng(),
            );
            const pngPath = path.join(outDir, `${nombre}.png`);
            fs.writeFileSync(pngPath, png);
            fs.writeFileSync(path.join(outDir, `${nombre}.html`), htmlModal(payload, nombre));
            salidaHtml.push(pngPath);
            continue;
        }
        const svg = svgDe(payload);
        const png = Buffer.from(
            (
                await renderAsync(svg, {
                    font: {
                        fontFiles: [
                            path.join(__dirname, "../assets/fonts/Outfit-Regular.ttf"),
                            path.join(__dirname, "../assets/fonts/Outfit-Bold.ttf"),
                            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                            "/usr/share/fonts/opentype/unifont/unifont_upper.otf",
                        ],
                        loadSystemFonts: false,
                        defaultFontFamily: "Outfit",
                    },
                })
            ).asPng(),
        );
        const pngPath = path.join(outDir, `${nombre}.png`);
        const htmlPath = path.join(outDir, `${nombre}.html`);
        fs.writeFileSync(pngPath, png);
        fs.writeFileSync(htmlPath, htmlDe(payload, nombre));
        salidaHtml.push(pngPath);
    }
    if (avatarMuestra) global.fetch = fetchPrevio;
    return salidaHtml;
}

module.exports = { generarMuestrasPaneles, svgDe, htmlDe };
