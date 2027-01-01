// 📸 Muestras de la propuesta de paso a Components V2 de /tienda, /subastas y /prestamo (sin implementar aún).
// Dibuja las imágenes con la base real de dibujo (`src/systems/casino/dibujo` y `src/paneles/perfilDibujo`) y
// monta cada mensaje como se vería en Discord en móvil, con maqueta SVG a partir de componentes V2 de verdad
// (contenedor, galería, textos, separadores, secciones con botón a la derecha, filas de botones y desplegables).
// No toca BD ni Discord. Uso: node scripts/muestra-tienda.js [carpeta-salida]
const fs = require("fs");
const path = require("path");
const { renderAsync } = require("@resvg/resvg-js");
const { renderizarPng, texto, rect } = require("../src/systems/casino/dibujo");
const { DORADO, TEXTO, APAGADO, crearLienzoPerfil } = require("../src/paneles/perfilDibujo/comun");
const { ajustarTexto, limpiarTexto } = require("../src/paneles/perfilDibujo/texto");

const OUT_DIR = path.resolve(process.argv[2] || path.join(__dirname, "../docs/planificacion/diseno/tienda"));
const FONTS = [
    path.join(__dirname, "../assets/fonts/Outfit-Regular.ttf"),
    path.join(__dirname, "../assets/fonts/Outfit-Bold.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/opentype/unifont/unifont_upper.otf",
];
const FAMILIA = "Outfit, Unifont Upper, DejaVu Sans";

// ---------------------------------------------------------------------------------------------------------------
// Dibujo de las imágenes del bot (base real: lienzo morado/dorado de /perfil, texto y formas del casino)
// ---------------------------------------------------------------------------------------------------------------

const tx = (contenido, x, y, { tamano = 20, color = TEXTO, peso = 400, ancla = "start" } = {}) =>
    texto({ x, y, texto: limpiarTexto(contenido), tamano, peso, color, ancla });

function moneda(x, y, r = 18) {
    return (
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${DORADO}" stroke="#8a6a1f" stroke-width="2"/>` +
        `<circle cx="${x}" cy="${y}" r="${(r * 0.72).toFixed(1)}" fill="none" stroke="#8a6a1f" stroke-width="2"/>` +
        texto({ x, y: y + r * 0.34, texto: "D", tamano: Math.round(r * 1.05), color: "#5c4512", peso: 700, ancla: "middle" })
    );
}

function espada(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
    return g(
        rect({ x: -10, y: -86, ancho: 20, alto: 116, radio: 5, fill: "#c9d1d9", stroke: "#7d8790", grosor: 2 }) +
            `<polygon points="-10,-86 0,-104 10,-86" fill="#eef4fb" stroke="#7d8790" stroke-width="2"/>` +
            rect({ x: -32, y: 28, ancho: 64, alto: 12, radio: 4, fill: DORADO, stroke: "#8a6a1f", grosor: 2 }) +
            rect({ x: -6, y: 40, ancho: 12, alto: 34, radio: 4, fill: "#8a5a3c" }) +
            `<circle cx="0" cy="78" r="7" fill="${DORADO}"/>`,
    );
}

function escudo(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
    return g(
        `<path d="M0 -78 Q46 -58 46 -18 Q46 42 0 76 Q-46 42 -46 -18 Q-46 -58 0 -78 Z" fill="#6b7a8f" stroke="${DORADO}" stroke-width="3"/>` +
            `<path d="M0 -50 L0 48" stroke="${DORADO}" stroke-width="4"/>` +
            `<path d="M-26 -22 L26 -22" stroke="${DORADO}" stroke-width="4"/>`,
    );
}

function bolsa(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
    return g(
        `<path d="M-30 76 Q-58 10 -30 -6 Q-10 -16 0 -44 Q10 -16 30 -6 Q58 10 30 76 Z" fill="#8a5a3c" stroke="${DORADO}" stroke-width="3"/>` +
            `<path d="M-20 -10 Q0 6 20 -10" fill="none" stroke="${DORADO}" stroke-width="3"/>` +
            `<circle cx="0" cy="34" r="17" fill="${DORADO}" stroke="#8a6a1f" stroke-width="2"/>` +
            texto({ x: 0, y: 41, texto: "D", tamano: 19, color: "#5c4512", peso: 700, ancla: "middle" }),
    );
}

function cofre(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
    return g(
        rect({ x: -72, y: 6, ancho: 144, alto: 66, radio: 8, fill: "#8a5a3c", stroke: DORADO, grosor: 3 }) +
            `<path d="M-72 10 Q0 -42 72 10 Z" fill="#a06a48" stroke="${DORADO}" stroke-width="3"/>` +
            rect({ x: -12, y: 18, ancho: 24, alto: 26, radio: 5, fill: DORADO, stroke: "#8a6a1f", grosor: 2 }) +
            rect({ x: -76, y: 32, ancho: 152, alto: 8, fill: DORADO, opacidad: 0.8 }),
    );
}

function martillo(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) rotate(-35) scale(${escala})">${pieza}</g>`;
    return g(
        rect({ x: -12, y: -20, ancho: 24, alto: 120, radio: 7, fill: "#8a5a3c", stroke: DORADO, grosor: 2 }) +
            rect({ x: -52, y: -70, ancho: 104, alto: 50, radio: 10, fill: "#c9d1d9", stroke: "#7d8790", grosor: 2 }) +
            rect({ x: -52, y: -70, ancho: 20, alto: 50, radio: 8, fill: DORADO, opacidad: 0.85 }) +
            rect({ x: 32, y: -70, ancho: 20, alto: 50, radio: 8, fill: DORADO, opacidad: 0.85 }),
    );
}

function cocheCompra(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
    return g(
        `<path d="M-78 -30 L72 -30 L56 30 L-56 30 Z" fill="#2d3b4f" stroke="${DORADO}" stroke-width="3"/>` +
            `<path d="M-80 -30 L84 -30 L76 -52 L-74 -52 Z" fill="#3e526d" stroke="${DORADO}" stroke-width="3"/>` +
            `<circle cx="-40" cy="46" r="14" fill="#1b1f24" stroke="${DORADO}" stroke-width="3"/>` +
            `<circle cx="40" cy="46" r="14" fill="#1b1f24" stroke="${DORADO}" stroke-width="3"/>` +
            `<path d="M-60 0 L60 0" stroke="${DORADO}" stroke-width="3" opacity=".7"/>`,
    );
}

function flechasCambio(x, y, escala = 1) {
    const g = (pieza) => `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
    return g(
        `<path d="M-64 -18 H46" stroke="${DORADO}" stroke-width="7" stroke-linecap="round"/>` +
            `<polygon points="46,-34 78,-18 46,-2" fill="${DORADO}"/>` +
            `<path d="M64 22 H-46" stroke="#7dffa8" stroke-width="7" stroke-linecap="round"/>` +
            `<polygon points="-46,6 -78,22 -46,38" fill="#7dffa8"/>`,
    );
}

function inicial(x, y, letra, color = "#5b6cf0") {
    return (
        `<circle cx="${x}" cy="${y}" r="32" fill="${DORADO}"/>` +
        `<circle cx="${x}" cy="${y}" r="27" fill="${color}"/>` +
        texto({ x, y: y + 10, texto: letra, tamano: 27, color: "#ffffff", peso: 700, ancla: "middle" })
    );
}

function lienzoConCabecera(datos = {}) {
    const { titulo, detalle, icono = "catalogo", alto = 168 } = datos;
    const lienzo = crearLienzoPerfil({ ancho: 700, alto });
    const t = ajustarTexto(titulo, { maxAncho: 430, max: 30, min: 20, porDefecto: "" });
    lienzo.agregar(
        tx(t.texto, 36, 58, { tamano: t.tamano, color: DORADO, peso: 700 }),
        tx(detalle || "", 36, 92, { tamano: 19, color: TEXTO, peso: 400 }),
    );
    const centroY = alto / 2 + 8;
    if (icono === "catalogo") {
        lienzo.agregar(cocheCompra(548, centroY, 0.85), moneda(628, centroY - 34, 17), moneda(650, centroY + 22, 13));
    } else if (icono === "inventario") {
        lienzo.agregar(cofre(566, centroY - 4, 0.95), moneda(644, centroY - 44, 14));
    } else if (icono === "subastas") {
        lienzo.agregar(martillo(566, centroY, 0.9), moneda(636, centroY + 40, 15));
    } else if (icono === "prestamos") {
        lienzo.agregar(flechasCambio(566, centroY, 0.92), moneda(500, centroY - 50, 15), moneda(642, centroY + 46, 15));
    } else if (icono === "dm") {
        lienzo.agregar(
            rect({ x: 490, y: centroY - 42, ancho: 130, alto: 84, radio: 10, fill: "#2d3b4f", stroke: DORADO, grosor: 3 }),
            `<path d="M490 ${centroY - 42} L555 ${centroY + 6} L620 ${centroY - 42}" fill="none" stroke="${DORADO}" stroke-width="3"/>`,
            moneda(610, centroY + 44, 16),
        );
    }
    return lienzo.svg();
}

function dibujarPortadaTienda() {
    const lienzo = crearLienzoPerfil({ ancho: 700, alto: 210 });
    lienzo.agregar(
        tx("TIENDA DEL SERVIDOR", 36, 62, { tamano: 31, color: DORADO, peso: 700 }),
        tx("Compra, vende y gestiona tus objetos", 36, 98, { tamano: 19, color: TEXTO }),
        tx("Bosque Encantado", 36, 132, { tamano: 16, color: APAGADO }),
    );
    // Puesto con toldo a rayas, mostrador y bolsa
    const x = 470;
    lienzo.agregar(
        `<polygon points="${x},88 ${x + 170},88 ${x + 182},112 ${x - 12},112" fill="#c0392b" stroke="${DORADO}" stroke-width="2"/>`,
        `<polygon points="${x + 42},88 ${x + 84},88 ${x + 78},112 ${x + 47},112" fill="#f4ecd8" opacity=".9"/>`,
        `<polygon points="${x + 126},88 ${x + 168},88 ${x + 174},112 ${x + 132},112" fill="#f4ecd8" opacity=".9"/>`,
        rect({ x: x + 12, y: 112, ancho: 10, alto: 72, fill: "#8a5a3c" }),
        rect({ x: x + 148, y: 112, ancho: 10, alto: 72, fill: "#8a5a3c" }),
        rect({ x: x + 4, y: 150, ancho: 162, alto: 34, radio: 6, fill: "#6f442e", stroke: DORADO, grosor: 2 }),
        bolsa(x + 66, 120, 0.55),
        moneda(x + 126, 134, 15),
        moneda(x + 148, 168, 12),
    );
    return lienzo.svg();
}

function dibujarItem({ lote, nombre, etiqueta, icono = "espada", alto = 220 }) {
    const lienzo = crearLienzoPerfil({ ancho: 700, alto });
    const t = ajustarTexto(nombre, { maxAncho: 380, max: 30, min: 22, porDefecto: "Objeto" });
    if (lote) lienzo.agregar(tx(lote, 36, 52, { tamano: 22, color: DORADO, peso: 700 }));
    lienzo.agregar(tx(t.texto, 36, lote ? 102 : 72, { tamano: t.tamano, color: TEXTO, peso: 700 }));
    if (etiqueta) {
        lienzo.agregar(
            rect({
                x: 36,
                y: lote ? 122 : 92,
                ancho: 20 + etiqueta.length * 12,
                alto: 30,
                radio: 8,
                fill: "#3b4b63",
                stroke: DORADO,
                grosor: 2,
            }),
            texto({ x: 46, y: lote ? 143 : 113, texto: etiqueta, tamano: 16, color: DORADO, peso: 700, ancla: "start" }),
        );
    }
    if (icono === "espada") lienzo.agregar(espada(566, alto / 2 + 8, 0.95), moneda(640, alto - 44, 15));
    else if (icono === "escudo") lienzo.agregar(escudo(566, alto / 2 + 8, 0.95), moneda(640, alto - 44, 15));
    return lienzo.svg();
}

function dibujarPrestamo({ titulo, detalle, estado, inicialA = "H", inicialB = "D" }) {
    const lienzo = crearLienzoPerfil({ ancho: 700, alto: 170 });
    lienzo.agregar(
        tx(titulo, 36, 58, { tamano: 30, color: DORADO, peso: 700 }),
        tx(detalle, 36, 94, { tamano: 20, color: TEXTO, peso: 400 }),
        inicial(530, 84, inicialA, "#2e9e6b"),
        inicial(630, 84, inicialB, "#5b6cf0"),
        `<path d="M568 84 H592" stroke="${DORADO}" stroke-width="5"/>`,
        `<polygon points="592,74 606,84 592,94" fill="${DORADO}"/>`,
    );
    if (estado) {
        lienzo.agregar(
            rect({ x: 36, y: 116, ancho: 24 + estado.length * 13, alto: 32, radio: 8, fill: "#1f4d3a", stroke: "#7dffa8", grosor: 2 }),
            texto({ x: 48, y: 138, texto: estado, tamano: 17, color: "#7dffa8", peso: 700, ancla: "start" }),
        );
    }
    return lienzo.svg();
}

// ---------------------------------------------------------------------------------------------------------------
// Propuestas de pantalla: cada una es una lista de componentes V2. `seccion` = sección con botón a la derecha.
// ---------------------------------------------------------------------------------------------------------------

const B = (label, style = 2, disabled = false) => ({ label, style, disabled });
const BOTON = { primary: 1, secondary: 2, success: 3, danger: 4 };

const OPCIONES_CATEGORIA = ["todas", "armas", "armaduras", "pociones", "roles", "coleccionables"];
const OPCIONES_RAREZA = ["todas", "común", "raro", "épico", "legendario"];

function propuestas() {
    const itemCatalogo = (nombre, resumen, boton) => ({
        tipo: "seccion",
        md: `### ${nombre}\n${resumen
            .split("\n")
            .map((l) => `-# ${l}`)
            .join("\n")}`,
        boton,
    });
    const filaSeleccion = (placeholder, opciones) => ({ tipo: "fila", selects: [{ placeholder, opciones }] });

    return [
        {
            archivo: "01-tienda-portada",
            nombre: "Tienda · portada",
            contexto: "publico",
            imagen: dibujarPortadaTienda(),
            elementos: [
                { tipo: "texto", md: "### 🗂️ Secciones\n-# Elige qué parte de la tienda quieres ver." },
                { tipo: "seccion", md: "### 🛒 Catálogo\n-# 24 objetos · 3 en oferta · 1 agotado", boton: B("Abrir ▸") },
                { tipo: "seccion", md: "### 🎒 Inventario\n-# 8 objetos · 3 se pueden usar", boton: B("Abrir ▸") },
                { tipo: "seccion", md: "### 🏷️ Mercado\n-# 5 ofertas de otros jugadores · 2 tuyas", boton: B("Abrir ▸") },
                { tipo: "seccion", md: "### 🧾 Mis compras\n-# 12 compras · 3.450 🪙 gastados", boton: B("Abrir ▸") },
                { tipo: "seccion", md: "### ⭐ Mis deseos\n-# Sigues 2 objetos · te aviso por DM", boton: B("Abrir ▸") },
                { tipo: "fila", botones: [B("🎟️ Canjear código", BOTON.secondary)] },
            ],
        },
        {
            archivo: "02-tienda-catalogo",
            nombre: "Tienda · Catálogo abierto",
            contexto: "publico",
            imagen: lienzoConCabecera({ titulo: "PÁGINA 1 DE 6", detalle: "24 objetos · 3 en oferta", icono: "catalogo" }),
            elementos: [
                { tipo: "seccion", md: "### 🛒 Catálogo\n-# Sección abierta", boton: B("◀ Secciones") },
                itemCatalogo(
                    "⚔️ Espada del Alba — 1.200 🪙",
                    "Acero forjado en el bosque. · Raro\nStock 4 · ⚠️ Últimas unidades · antes 1.500 (🏷️ -20 %)",
                    B("🛒 Comprar", BOTON.primary),
                ),
                itemCatalogo("🎟️ Poción roja — 20 🪙", "Cura heridas leves. · Consumible · Común", B("🛒 Comprar", BOTON.primary)),
                itemCatalogo(
                    "🛡️ Escudo del robledal — 800 🪙 (base 650)",
                    "Robusto y pesado. · Armadura · Épico",
                    B("🛒 Comprar", BOTON.primary),
                ),
                itemCatalogo(
                    "🎭 Corona de musgo — 3.000 🪙",
                    "Objeto único. · Rol · Legendario · ❌ Agotado",
                    B("Agotado", BOTON.danger, true),
                ),
                filaSeleccion("Categoría: todas", OPCIONES_CATEGORIA),
                filaSeleccion("Rareza: todas", OPCIONES_RAREZA),
                { tipo: "fila", botones: [B("◀", 2, true), B("▶"), B("🔍 Buscar"), B("⭐ Mis deseos")] },
            ],
        },
        {
            archivo: "03-tienda-inventario",
            nombre: "Tienda · Inventario abierto",
            contexto: "publico",
            imagen: lienzoConCabecera({ titulo: "8 OBJETOS", detalle: "3 se pueden usar", icono: "inventario" }),
            elementos: [
                { tipo: "seccion", md: "### 🎒 Tu inventario\n-# Sección abierta", boton: B("◀ Secciones") },
                itemCatalogo("2x 🎟️ Poción roja", "Consumible · Cura heridas leves. · Común", B("✨ Usar", BOTON.success)),
                itemCatalogo("1x ⚔️ Espada del Alba", "Arma · Acero forjado en el bosque. · Raro", B("🎁 Gestionar")),
                itemCatalogo("1x 🛡️ Escudo del robledal", "Armadura · Robusto y pesado. · Épico", B("🎁 Gestionar")),
                itemCatalogo("1x 🪙 Amuleto de la suerte", "Coleccionable · Antirrobo: 30 · Raro", B("🎁 Gestionar")),
                itemCatalogo("1x 🗺️ Mapa del bosque", "Coleccionable · Recuerdo de una aventura. · Común", B("🎁 Gestionar")),
                filaSeleccion("Categoría: todas", OPCIONES_CATEGORIA),
                filaSeleccion("Rareza: todas", OPCIONES_RAREZA),
                { tipo: "fila", botones: [B("◀", 2, true), B("▶"), B("🔍 Buscar"), B("🎁 Gestionar")] },
            ],
        },
        {
            archivo: "04-tienda-confirmar-compra",
            nombre: "Tienda · Confirmar compra",
            contexto: "publico",
            imagen: dibujarItem({ nombre: "ESPADA DEL ALBA", etiqueta: "RARO", icono: "espada", alto: 190 }),
            elementos: [
                {
                    tipo: "texto",
                    md:
                        "### ¿Confirmar compra?\n\n" +
                        "**Espada del Alba**\nAcero forjado en el bosque. +10 % de daño en retos.\n\n" +
                        "💰 **Precio:** **1.200** 🪙 (antes 1.500 · 🏷️ -20 %)\n" +
                        "📦 **Stock:** 4\n" +
                        "💵 **Tu efectivo:** **12.500** 🪙\n\n" +
                        "-# Política: cooldown 5 s · límite diario 10",
                },
                { tipo: "fila", botones: [B("✅ Confirmar compra", BOTON.success)] },
                { tipo: "fila", botones: [B("Cancelar", BOTON.secondary), B("⭐ Seguir", BOTON.secondary)] },
            ],
        },
        {
            archivo: "05-subastas-lista",
            nombre: "Subastas · Lista de abiertas",
            contexto: "efimero",
            imagen: lienzoConCabecera({ titulo: "CASA DE SUBASTAS", detalle: "Objetos entre jugadores", icono: "subastas" }),
            elementos: [
                {
                    tipo: "seccion",
                    md: "### #14 · ⚔️ Espada del Alba\n-# Puja **1.250** 🪙 · cierra en 3 h · mínima 1.300 🪙",
                    boton: B("Abrir ▸"),
                },
                {
                    tipo: "seccion",
                    md: "### #13 · 🛡️ Escudo del robledal\n-# Salida **800** 🪙 · sin pujas · cierra en 1 día",
                    boton: B("Abrir ▸"),
                },
                { tipo: "seccion", md: "### #12 · 🎭 Corona de musgo\n-# Salida **3.000** 🪙 · cierra en 2 días", boton: B("Abrir ▸") },
                {
                    tipo: "seccion",
                    md: "### #11 · 🧪 Lote de pociones x5\n-# Puja **160** 🪙 · cierra en 22 h · mínima 170 🪙",
                    boton: B("Abrir ▸"),
                },
                {
                    tipo: "seccion",
                    md: "### #10 · 🗺️ Mapa del bosque\n-# Sin pujas · cierra en 1 día · salida 200 🪙",
                    boton: B("Abrir ▸"),
                },
                {
                    tipo: "texto",
                    md: "-# Se puja con efectivo; si te superan, te lo devuelven al momento. Comisión del 5 % al vendedor.",
                },
                {
                    tipo: "fila",
                    botones: [
                        B("🔨 Abiertas", BOTON.primary),
                        B("🙋 Mis pujas", BOTON.secondary),
                        B("📦 Mis subastas", BOTON.secondary),
                        B("➕ Subastar", BOTON.success),
                    ],
                },
                { tipo: "fila", botones: [B("◀", 2, true), B("▶"), B("ℹ️ Info")] },
            ],
        },
        {
            archivo: "06-subasta-ficha",
            nombre: "Subastas · Ficha de una subasta",
            contexto: "efimero",
            imagen: dibujarItem({ lote: "LOTE #14", nombre: "ESPADA DEL ALBA", etiqueta: "RARO", icono: "espada", alto: 220 }),
            aviso: "💰 ¡Pujado! Vas ganando con **1.300** 🪙.",
            elementos: [
                {
                    tipo: "texto",
                    md:
                        "*Acero forjado en el bosque.*\n\n" +
                        "🏷️ **Salida:** 800 🪙 · **Incremento mínimo:** 50 🪙\n" +
                        "💰 **Puja más alta:** **1.300** 🪙 de ti\n" +
                        "⏰ **Cierra:** en 3 h · **Puja mínima:** **1.350** 🪙\n\n" +
                        "-# Vende Gnomo · 🟢 abierta\n" +
                        "-# Una puja en los 2 últimos minutos alarga el cierre 2 minutos (como mucho 30).",
                },
                {
                    tipo: "fila",
                    botones: [B("💰 Pujar", BOTON.success), B("🔄 Actualizar", BOTON.secondary), B("⬅️ Volver", BOTON.secondary)],
                },
            ],
        },
        {
            archivo: "07-prestamos-portada",
            nombre: "Préstamos · Portada (Duende y entre jugadores)",
            contexto: "efimero",
            imagen: lienzoConCabecera({ titulo: "PRÉSTAMOS", detalle: "Del Duende y entre jugadores", icono: "prestamos" }),
            elementos: [
                { tipo: "texto", md: "### 🗂️ Secciones\n-# Elige qué parte de tus préstamos quieres ver." },
                {
                    tipo: "seccion",
                    md:
                        "### 🧙 Préstamo del Duende\n" +
                        "-# Debes **1.100** 🪙 · vence en 2 días\n" +
                        "-# Si no lo pagas, se cobra solo del efectivo y del banco.",
                    boton: B("Devolver", BOTON.success),
                },
                {
                    tipo: "seccion",
                    md: "### 🤝 Entre jugadores\n-# 2 recibidos · 1 dado · 1 propuesta pendiente",
                    boton: B("Abrir ▸"),
                },
                {
                    tipo: "texto",
                    md: "-# El Duende te ofrece préstamos por el chat. Propón uno a otra persona con `/prestamo proponer`.",
                },
            ],
        },
        {
            archivo: "08-prestamos-entre-jugadores",
            nombre: "Préstamos · Entre jugadores (sección abierta)",
            contexto: "efimero",
            imagen: lienzoConCabecera({
                titulo: "2 RECIBIDOS · 1 DADO",
                detalle: "1 propuesta pendiente de aceptar",
                icono: "prestamos",
            }),
            elementos: [
                { tipo: "seccion", md: "### 🤝 Entre jugadores\n-# Sección abierta", boton: B("◀ Secciones") },
                { tipo: "seccion", md: "### #9 · De Gnomo\n-# 1.000 🪙 al 10 % · 📨 propuesto · caduca en 20 h", boton: B("Abrir ▸") },
                {
                    tipo: "seccion",
                    md: "### #8 · De Hada\n-# 2.000 🪙 al 5 % · 🟢 activo · vence en 4 días · faltan **2.100** 🪙",
                    boton: B("Abrir ▸"),
                },
                {
                    tipo: "seccion",
                    md: "### #7 · A Trasgo\n-# 500 🪙 al 0 % · 🟢 activo · vence en 12 días · faltan **500** 🪙",
                    boton: B("Abrir ▸"),
                },
                { tipo: "seccion", md: "### #6 · A Elfo\n-# 1.500 🪙 al 10 % · ✅ devuelto", boton: B("Abrir ▸") },
                { tipo: "fila", botones: [B("◀", 2, true), B("▶", 2, true), B("ℹ️ Info")] },
            ],
        },
        {
            archivo: "09-prestamo-ficha",
            nombre: "Préstamos · Ficha de un préstamo",
            contexto: "efimero",
            imagen: dibujarPrestamo({ titulo: "PRÉSTAMO #8", detalle: "De Hada a ti", estado: "ACTIVO", inicialA: "H", inicialB: "D" }),
            elementos: [
                {
                    tipo: "texto",
                    md:
                        "### 💰 Cantidades\n" +
                        "**Prestado:** 2.000 🪙 al **5 %** → devolver **2.100** 🪙\n" +
                        "**Pagado:** 0 🪙 · **Falta:** **2.100** 🪙\n\n" +
                        "-# Vence en 4 días. Al vencer se cobra solo del banco y luego del efectivo; lo que no llegue queda como deuda.",
                },
                { tipo: "fila", botones: [B("💸 Pagar todo (2.100)", BOTON.success)] },
                { tipo: "fila", botones: [B("💰 Pagar una parte", BOTON.secondary), B("⬅️ Volver", BOTON.secondary)] },
            ],
        },
        {
            archivo: "10-dm-propuesta-prestamo",
            nombre: "Préstamos · DM de propuesta",
            contexto: "dm",
            imagen: lienzoConCabecera({
                titulo: "PROPUESTA DE PRÉSTAMO",
                detalle: "De Gnomo a ti",
                icono: "dm",
            }),
            elementos: [
                {
                    tipo: "texto",
                    md:
                        "### 🤝 Te ofrecen un préstamo\n\n" +
                        "Gnomo te presta **1.000** 🪙 a tu banco.\n" +
                        "Devolverás **1.100** 🪙 (**10 %** de interés) en **7** días.\n\n" +
                        "-# Al vencer, el bot te lo cobra solo del banco y del efectivo; lo que no llegue queda como deuda. La propuesta caduca en 24 horas.",
                },
                { tipo: "fila", botones: [B("✅ Aceptar", BOTON.success), B("❌ Rechazar", BOTON.danger)] },
            ],
        },
    ];
}

// ---------------------------------------------------------------------------------------------------------------
// Límites V2 (mismo criterio que tests/helpers/limitesV2.js: nodos con type y caracteres de textos y etiquetas)
// ---------------------------------------------------------------------------------------------------------------

function contarLimites(pantalla) {
    // Igual que `pantallaV2.pantalla`: contenedor, galería, textos, separadores entre elementos y filas al final.
    const noFilas = pantalla.elementos.filter((el) => el.tipo !== "fila");
    const filas = pantalla.elementos.filter((el) => el.tipo === "fila");
    let nodos = 1; // contenedor
    let caracteres = 0;
    if (pantalla.imagen) nodos++; // galería
    if (pantalla.aviso) {
        nodos++;
        caracteres += pantalla.aviso.length;
    }
    nodos += (pantalla.imagen || pantalla.aviso ? 1 : 0) + Math.max(0, noFilas.length - 1) + (filas.length ? 1 : 0);
    for (const el of noFilas) {
        if (el.tipo === "texto") {
            nodos++;
            caracteres += el.md.length;
        } else if (el.tipo === "seccion") {
            nodos += 3; // section + text display + button
            caracteres += el.md.length + (el.boton?.label?.length || 0);
        }
    }
    for (const el of filas) {
        nodos++; // action row
        for (const boton of el.botones || []) {
            nodos++;
            caracteres += boton.label.length;
        }
        for (const select of el.selects || []) {
            nodos++;
            caracteres += (select.placeholder || "").length;
            for (const opcion of select.opciones || []) caracteres += String(opcion).length;
        }
    }
    return { nodos, caracteres };
}

// ---------------------------------------------------------------------------------------------------------------
// Maqueta tipo Discord móvil (ancho CSS 420 y render al doble para que se lea en el móvil sin ampliar)
// ---------------------------------------------------------------------------------------------------------------

const ANCHO = 420;
const MARGEN = 12;
const CONT_X = MARGEN;
const CONT_ANCHO = ANCHO - 2 * MARGEN;
const INNER_X = CONT_X + 4 + 16;
const INNER_ANCHO = CONT_ANCHO - 4 - 32;
const ALTO_CABECERA = 44;
const COLORES_BOTON = { 1: "#5865f2", 2: "#4e5058", 3: "#248046", 4: "#da373c", 5: "#4e5058" };

const esc = (v) =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

function sinEmojiAncho(valor) {
    return [...String(valor ?? "")].reduce((suma, c) => {
        if (/\p{Extended_Pictographic}|\uFE0F|\u200D/u.test(c)) return suma + 1.65;
        if (/[A-Z0-9#%]/.test(c)) return suma + 1.1;
        if (/\s/.test(c)) return suma + 0.55;
        return suma + 1;
    }, 0);
}

function anchoLinea(valor, tamano, factor = 0.53) {
    return sinEmojiAncho(valor) * tamano * factor;
}

function anchoBoton(label) {
    return Math.max(56, Math.min(168, anchoLinea(label, 13, 0.55) + 26));
}

/** Trocea el markdown en trozos con estilo: negrita, tachado, cursiva o código. */
function trocearMarkdown(textoLinea) {
    const trozos = [];
    const regex = /(\*\*.+?\*\*|~~.+?~~|\*.+?\*|`.+?`)/g;
    let ultimo = 0;
    let m;
    while ((m = regex.exec(textoLinea))) {
        if (m.index > ultimo) trozos.push({ texto: textoLinea.slice(ultimo, m.index) });
        const bruto = m[0];
        if (bruto.startsWith("**")) trozos.push({ texto: bruto.slice(2, -2), negrita: true });
        else if (bruto.startsWith("~~")) trozos.push({ texto: bruto.slice(2, -2), tachado: true });
        else if (bruto.startsWith("`")) trozos.push({ texto: bruto.slice(1, -1), codigo: true });
        else trozos.push({ texto: bruto.slice(1, -1), cursiva: true });
        ultimo = regex.lastIndex;
    }
    if (ultimo < textoLinea.length) trozos.push({ texto: textoLinea.slice(ultimo) });
    return trozos;
}

function envolver(trozos, maxAncho, tamano) {
    const lineas = [];
    let actual = [];
    let ancho = 0;
    const factorNegrita = 1.04;
    for (const trozo of trozos) {
        const palabras = trozo.texto.split(/(\s+)/);
        for (const palabra of palabras) {
            if (!palabra) continue;
            const anchoPieza = anchoLinea(palabra, tamano, 0.53) * (trozo.negrita ? factorNegrita : 1);
            if (ancho + anchoPieza > maxAncho && actual.length && !/^\s+$/.test(palabra)) {
                lineas.push(actual);
                actual = [];
                ancho = 0;
                if (/^\s+$/.test(palabra)) continue;
            }
            if (!actual.length && /^\s+$/.test(palabra)) continue;
            actual.push({ ...trozo, texto: palabra });
            ancho += anchoPieza;
        }
    }
    if (actual.length) lineas.push(actual);
    return lineas.length ? lineas : [[]];
}

function tspanDe(pieza) {
    const attrs = [];
    if (pieza.negrita) attrs.push('font-weight="700"');
    else attrs.push('font-weight="400"');
    if (pieza.tachado) attrs.push('text-decoration="line-through"');
    if (pieza.cursiva) attrs.push('font-style="italic"');
    if (pieza.codigo) attrs.push('font-family="DejaVu Sans Mono, monospace"');
    return `<tspan ${attrs.join(" ")}>${esc(pieza.texto)}</tspan>`;
}

/** Pinta texto markdown con saltos, títulos y pie pequeño. Devuelve piezas y avance vertical. */
function pintarTexto(piezas, md, x, y, maxAncho, { colorBase = "#dbdee1" } = {}) {
    let cursor = y;
    const lineas = String(md || "").split("\n");
    lineas.forEach((linea, indice) => {
        if (!linea.trim()) {
            cursor += 8;
            return;
        }
        let tamano = 13.5;
        let pesoPorDefecto = 400;
        let color = colorBase;
        let contenido = linea;
        if (linea.startsWith("## ")) {
            contenido = linea.slice(3);
            tamano = 19;
            pesoPorDefecto = 700;
            color = "#f2f3f5";
        } else if (linea.startsWith("### ")) {
            contenido = linea.slice(4);
            tamano = 15.5;
            pesoPorDefecto = 700;
            color = "#f2f3f5";
        } else if (linea.startsWith("-# ")) {
            contenido = linea.slice(3);
            tamano = 11.5;
            color = "#949ba4";
        }
        const trozos = trocearMarkdown(contenido).map((tr) => ({
            ...tr,
            negrita: tr.negrita || pesoPorDefecto === 700,
        }));
        const partidas = envolver(trozos, maxAncho, tamano);
        const altoLinea = Math.round(tamano * 1.38);
        partidas.forEach((partida, i) => {
            const tspans = partida
                .map((pieza) => {
                    const base = pieza.negrita || pesoPorDefecto === 700 ? tspanDe({ ...pieza, negrita: true }) : tspanDe(pieza);
                    return base.replace("<tspan ", `<tspan fill="${color}" `);
                })
                .join("");
            piezas.push(
                `<text x="${x}" y="${cursor + tamano}" font-family="${FAMILIA}" font-size="${tamano}" fill="${color}">${tspans}</text>`,
            );
            cursor += altoLinea;
            if (i < partidas.length - 1) cursor += 0;
        });
        if (indice === lineas.length - 1) cursor += 0;
    });
    return cursor;
}

function pintarTextoMedida(md, maxAncho) {
    let alto = 0;
    for (const linea of String(md || "").split("\n")) {
        if (!linea.trim()) {
            alto += 8;
            continue;
        }
        let tamano = 13.5;
        if (linea.startsWith("## ")) tamano = 19;
        else if (linea.startsWith("### ")) tamano = 15.5;
        else if (linea.startsWith("-# ")) tamano = 11.5;
        const contenido = linea.startsWith("## ")
            ? linea.slice(3)
            : linea.startsWith("### ")
              ? linea.slice(4)
              : linea.startsWith("-# ")
                ? linea.slice(3)
                : linea;
        const partidas = envolver(trocearMarkdown(contenido), maxAncho, tamano);
        alto += partidas.length * Math.round(tamano * 1.38);
    }
    return alto;
}

function pintarBoton(piezas, boton, x, y, ancho, alto) {
    const fondo = COLORES_BOTON[boton.style] || COLORES_BOTON[2];
    let etiqueta = boton.label;
    let tamano = 12.5;
    const maxAncho = ancho - 10;
    while (tamano > 9 && anchoLinea(etiqueta, tamano, 0.55) > maxAncho) tamano -= 0.5;
    while (etiqueta.length > 2 && anchoLinea(etiqueta, tamano, 0.55) > maxAncho) etiqueta = etiqueta.slice(0, -1);
    if (etiqueta !== boton.label && !etiqueta.endsWith("…")) etiqueta = `${etiqueta.trimEnd()}…`;
    piezas.push(
        `<rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="8" fill="${fondo}"${boton.disabled ? ' opacity="0.45"' : ""}/>` +
            `<text x="${x + ancho / 2}" y="${y + alto / 2 + tamano * 0.36}" text-anchor="middle" font-family="${FAMILIA}" font-size="${tamano}" font-weight="700" fill="#ffffff"${boton.disabled ? ' opacity="0.75"' : ""}>${esc(etiqueta)}</text>`,
    );
}

function construirContenido(pantalla, imagenPng) {
    const piezas = [];
    let y = 14;
    if (imagenPng) {
        const alto = Math.round((INNER_ANCHO * imagenPng.alto) / imagenPng.ancho);
        piezas.push(
            `<defs><clipPath id="clip-img"><rect x="${INNER_X}" y="${y}" width="${INNER_ANCHO}" height="${alto}" rx="8"/></clipPath></defs>`,
            `<image x="${INNER_X}" y="${y}" width="${INNER_ANCHO}" height="${alto}" preserveAspectRatio="xMidYMid meet" clip-path="url(#clip-img)" href="data:image/png;base64,${imagenPng.buffer.toString("base64")}"/>`,
        );
        y += alto + 10;
        piezas.push(separadorSvg(y));
        y += 12;
    }
    const elementos = [];
    if (pantalla.aviso) elementos.push({ tipo: "texto", md: pantalla.aviso, esAviso: true });
    elementos.push(...pantalla.elementos);
    elementos.forEach((el, i) => {
        if (i > 0) {
            piezas.push(separadorSvg(y));
            y += 14;
        }
        if (el.tipo === "texto") {
            y = pintarTexto(piezas, el.md, INNER_X, y, INNER_ANCHO);
            y += 4;
        } else if (el.tipo === "seccion") {
            const anchoB = anchoBoton(el.boton.label);
            const altoTexto = pintarTextoMedida(el.md, INNER_ANCHO - anchoB - 12) + 4;
            const altoSeccion = Math.max(38, altoTexto);
            const botonY = y + Math.round((altoSeccion - 34) / 2);
            pintarBoton(piezas, el.boton, INNER_X + INNER_ANCHO - anchoB, botonY, anchoB, 34);
            pintarTexto(piezas, el.md, INNER_X, y, INNER_ANCHO - anchoB - 12);
            y += altoSeccion;
        } else if (el.tipo === "fila") {
            // Discord pone los botones en una fila a lo ancho (en móvil, repartidos) y cada desplegable en su fila.
            for (const select of el.selects || []) {
                piezas.push(
                    `<rect x="${INNER_X}" y="${y}" width="${INNER_ANCHO}" height="36" rx="8" fill="#1e1f22" stroke="#3f4147"/>`,
                    `<text x="${INNER_X + 12}" y="${y + 23}" font-family="${FAMILIA}" font-size="13" fill="#b5bac1">${esc(select.placeholder)}</text>`,
                    `<path d="M${INNER_X + INNER_ANCHO - 24} ${y + 15} l5 6 l5 -6" fill="none" stroke="#b5bac1" stroke-width="2"/>`,
                );
                y += 42;
            }
            const botones = el.botones || [];
            if (botones.length) {
                const hueco = 5;
                const ancho = (INNER_ANCHO - hueco * (botones.length - 1)) / botones.length;
                botones.forEach((b, i) => pintarBoton(piezas, b, INNER_X + i * (ancho + hueco), y, ancho, 34));
                y += 40;
            }
        }
    });
    if (pantalla.elementos.length > 0) y += 4;
    const alto = y + 10;
    return { piezas, alto };
}

function separadorSvg(y) {
    return `<line x1="${INNER_X}" y1="${y}" x2="${INNER_X + INNER_ANCHO}" y2="${y}" stroke="#3f4147" stroke-width="1"/>`;
}

async function construirMockup(pantalla, imagenPng) {
    const { piezas, alto: altoContenido } = construirContenido(pantalla, imagenPng);
    const yContenedor = ALTO_CABECERA + 10 + (pantalla.contexto === "efimero" ? 58 : 44);
    const efimero = pantalla.contexto === "efimero";
    const dm = pantalla.contexto === "dm";
    const canal = dm ? "Mensaje directo con Duende" : "# economia";
    const piezasExternas = [];
    const altoTotal = yContenedor + altoContenido + 46;

    // Barra de canal y fondo
    piezasExternas.push(
        `<rect width="${ANCHO}" height="${ALTO_CABECERA}" fill="#232428"/>`,
        `<line x1="0" y1="${ALTO_CABECERA}" x2="${ANCHO}" y2="${ALTO_CABECERA}" stroke="#1b1d21"/>`,
        `<text x="16" y="28" font-family="${FAMILIA}" font-size="14.5" font-weight="700" fill="#f2f3f5">${esc(canal)}</text>`,
    );
    // Autor
    const nombre = dm ? "Duende" : "Duende";
    piezasExternas.push(
        `<circle cx="28" cy="${ALTO_CABECERA + 30}" r="15" fill="#5865f2"/>`,
        `<text x="28" y="${ALTO_CABECERA + 35}" text-anchor="middle" font-family="${FAMILIA}" font-size="15" font-weight="700" fill="#fff">D</text>`,
        `<text x="52" y="${ALTO_CABECERA + 27}" font-family="${FAMILIA}" font-size="14.5" font-weight="700" fill="#f2f3f5">${esc(nombre)}</text>`,
        `<rect x="112" y="${ALTO_CABECERA + 14}" width="27" height="15" rx="3" fill="#5865f2"/>`,
        `<text x="125.5" y="${ALTO_CABECERA + 25}" text-anchor="middle" font-family="${FAMILIA}" font-size="9.5" font-weight="700" fill="#fff">BOT</text>`,
        `<text x="${ANCHO - 14}" y="${ALTO_CABECERA + 27}" text-anchor="end" font-family="${FAMILIA}" font-size="10.5" fill="#949ba4">hoy a las 18:42</text>`,
    );
    if (efimero) {
        piezasExternas.push(
            `<text x="52" y="${ALTO_CABECERA + 43}" font-family="${FAMILIA}" font-size="10.5" fill="#949ba4">Solo tú puedes ver esto</text>`,
        );
    }
    // Contenedor V2 con barra de color a la izquierda
    const color = 0xe3bd68;
    piezasExternas.push(
        `<g transform="translate(0 ${yContenedor})">` +
            `<rect x="${CONT_X}" y="0" width="${CONT_ANCHO}" height="${altoContenido}" rx="10" fill="#2b2d31" stroke="#1e1f22"/>` +
            `<rect x="${CONT_X}" y="4" width="4" height="${altoContenido - 8}" rx="2" fill="#${color.toString(16).padStart(6, "0")}"/>` +
            piezas.join("") +
            `</g>`,
        `<text x="${MARGEN}" y="${yContenedor + altoContenido + 20}" font-family="${FAMILIA}" font-size="9.5" fill="#6f7680">Maqueta de propuesta · datos inventados · ${esc(pantalla.nombre)}</text>`,
    );
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${altoTotal}" viewBox="0 0 ${ANCHO} ${altoTotal}">` +
        `<rect width="${ANCHO}" height="${altoTotal}" fill="#313338"/>` +
        piezasExternas.join("") +
        `</svg>`;
    return { svg, ancho: ANCHO, alto: altoTotal };
}

async function imagenDe(svgDibujo) {
    const png = await renderizarPng(svgDibujo);
    return { buffer: png, ancho: 700, alto: /height="(\d+)"/.exec(svgDibujo)?.[1] ? Number(/height="(\d+)"/.exec(svgDibujo)[1]) : 200 };
}

async function main() {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const lista = propuestas();
    const limites = [];
    for (const pantalla of lista) {
        const imagen = pantalla.imagen ? await imagenDe(pantalla.imagen) : null;
        const mockup = await construirMockup(pantalla, imagen);
        const png = Buffer.from(
            (
                await renderAsync(mockup.svg, {
                    fitTo: { mode: "zoom", value: 2 },
                    font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Outfit" },
                })
            ).asPng(),
        );
        const ruta = path.join(OUT_DIR, `${pantalla.archivo}.png`);
        fs.writeFileSync(ruta, png);
        const lim = contarLimites(pantalla);
        limites.push({ archivo: `${pantalla.archivo}.png`, nombre: pantalla.nombre, ...lim });
        console.log(
            `${pantalla.archivo}.png  ${mockup.ancho * 2}×${mockup.alto * 2}  · ${lim.nodos} componentes · ${lim.caracteres} caracteres`,
        );
    }
    fs.writeFileSync(path.join(OUT_DIR, "limites.json"), JSON.stringify(limites, null, 2) + "\n", "utf8");
    console.log(`Guardadas en ${OUT_DIR}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
