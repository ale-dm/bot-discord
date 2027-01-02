// Dibujo de la tienda (#1316): la cabecera con título, detalle, servidor e icono; limpia emojis y caracteres que la
// fuente no pinta, recorta lo largo y se renderiza a PNG.
const dibujo = require("../src/paneles/tiendaDibujo");

test("la cabecera dibuja título, detalle, servidor e icono sin romper con emojis ni textos largos", () => {
    const svg = dibujo.dibujarCabecera({
        titulo: "TIENDA 🛒 DEL SERVIDOR",
        detalle: "Compra, vende y gestiona tus objetos",
        gremio: "Bosque Encantado 🌳",
        icono: "tienda",
    });
    expect(svg).toContain("<svg");
    expect(svg).toContain("TIENDA");
    expect(svg).toContain("DEL SERVIDOR");
    expect(svg).toContain("Compra, vende y gestiona tus objetos");
    expect(svg).toContain("Bosque Encantado");
    expect(svg).not.toContain("🛒");
    expect(svg).not.toContain("🌳");
    expect(svg).toContain("c0392b");

    const largo = dibujo.dibujarCabecera({ titulo: "T".repeat(200), detalle: "D".repeat(300), gremio: "G".repeat(300) });
    expect(largo).toContain("…");
    expect(largo).not.toContain("T".repeat(100));

    for (const icono of ["catalogo", "inventario", "desconocido"]) {
        expect(dibujo.dibujarCabecera({ titulo: "Prueba", icono })).toContain("<svg");
    }
    expect(dibujo.dibujarCabecera({}, { soloFondo: true })).not.toContain("<text");
});

test("la cabecera se renderiza a un PNG de 700 px de ancho", async () => {
    const png = await dibujo.renderizarCabecera({
        titulo: "TIENDA DEL SERVIDOR",
        detalle: "Compra, vende y gestiona tus objetos",
        gremio: "Bosque Encantado",
        icono: "tienda",
    });
    expect(png.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(dibujo.ANCHO);
    expect(png.readUInt32BE(20)).toBe(dibujo.ALTO);
});
