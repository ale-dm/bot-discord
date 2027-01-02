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

    for (const icono of ["catalogo", "inventario", "mercado", "subastas", "prestamos", "dm", "desconocido"]) {
        expect(dibujo.dibujarCabecera({ titulo: "Prueba", icono })).toContain("<svg");
    }
    expect(dibujo.dibujarCabecera({ titulo: "PRÉSTAMOS", detalle: "Del Duende y entre jugadores", icono: "prestamos" })).toContain(
        "#7dffa8",
    );
    expect(dibujo.dibujarCabecera({ titulo: "PROPUESTA DE PRÉSTAMO", detalle: "De Gnomo a ti", icono: "dm" })).toContain("L0 6 L65 -42");
    expect(dibujo.dibujarCabecera({}, { soloFondo: true })).not.toContain("<text");
});

test("la ficha del objeto dibuja su nombre, rareza y un dibujo por tipo, con genérico si no lo conoce", () => {
    const tipos = {
        arma: 'points="-10,-86 0,-104 10,-86"',
        armadura: "Q46 -58",
        consumible: "#c0392b",
        moneda: 'stroke="#8a6a1f"',
        rol: "L0 -58",
        coleccionable: "#6f442e",
        desconocido: ">?<",
    };
    for (const [tipo, marca] of Object.entries(tipos)) {
        const svg = dibujo.dibujarObjeto({ tipo, rareza: "legendario", nombre: `Objeto ${tipo} 🛒` });
        expect(svg).toContain("<svg");
        expect(svg).toContain(marca);
        expect(svg).toContain(`Objeto ${tipo}`.toUpperCase());
        expect(svg).toContain("LEGENDARIO");
        expect(svg).toContain("#f1c40f");
        expect(svg).not.toContain("🛒");
    }
    for (const [rareza, color] of [
        ["común", "#95a5a6"],
        ["raro", "#3498db"],
        ["épico", "#9b59b6"],
        ["legendario", "#f1c40f"],
        [null, "#2980b9"],
    ]) {
        const svg = dibujo.dibujarObjeto({ tipo: "arma", rareza, nombre: "Prueba" });
        expect(svg).toContain(color);
    }
    const largo = dibujo.dibujarObjeto({ tipo: "arma", rareza: "raro", nombre: "N".repeat(300) });
    expect(largo).toContain("…");
    expect(largo).not.toContain("N".repeat(100));
    expect(dibujo.dibujarObjeto({})).toContain("<svg");
});

test("la ficha del objeto se renderiza a un PNG de 700x180", async () => {
    const png = await dibujo.renderizarObjeto({ tipo: "arma", rareza: "raro", nombre: "Espada del Alba" });
    expect(png.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(dibujo.ANCHO_OBJETO);
    expect(png.readUInt32BE(20)).toBe(dibujo.ALTO_OBJETO);
});

test("la ficha con lote dibuja LOTE #N y se renderiza a un PNG de 700x220", async () => {
    const svg = dibujo.dibujarObjeto({ tipo: "arma", rareza: "raro", nombre: "Espada del Alba", lote: "LOTE #14" });
    expect(svg).toContain("LOTE #14");
    expect(svg).not.toContain("OBJETO DE LA TIENDA");
    const png = await dibujo.renderizarObjeto({ tipo: "arma", rareza: "raro", nombre: "Espada del Alba", lote: "LOTE #14" });
    expect(png.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(dibujo.ANCHO_OBJETO);
    expect(png.readUInt32BE(20)).toBe(220);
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

test("la ficha de préstamo dibuja número, de quién a quién, estado y los avatares con su inicial o foto", () => {
    const svg = dibujo.dibujarPrestamo({
        titulo: "PRÉSTAMO #8",
        detalle: "De Hada a ti",
        estado: "ACTIVO",
        estadoClave: "activo",
        nombreA: "Hada",
        nombreB: "Gnomo",
    });
    expect(svg).toContain("PRÉSTAMO #8");
    expect(svg).toContain("De Hada a ti");
    expect(svg).toContain("ACTIVO");
    expect(svg).toContain("#7dffa8");
    expect(svg).toContain(">H<");
    expect(svg).toContain(">G<");
    expect(svg).not.toContain("data:image/png;base64");

    const conFoto = dibujo.dibujarPrestamo({
        titulo: "PRÉSTAMO #8",
        detalle: "De Hada a ti",
        estado: "EN DEUDA",
        estadoClave: "deuda",
        nombreA: "Hada",
        nombreB: "Gnomo",
        avatarA: Buffer.from("foto-a"),
        avatarB: Buffer.from("foto-b"),
    });
    expect(conFoto).toContain("data:image/png;base64");
    expect(conFoto).toContain("#ff8a8a");
    expect(conFoto).not.toContain(">H<");

    const largo = dibujo.dibujarPrestamo({
        titulo: "T".repeat(200),
        detalle: "D 🪙".repeat(120),
        estado: "REICHARZADO".repeat(20),
        estadoClave: "propuesto",
        nombreA: "A♥",
        nombreB: "",
    });
    expect(largo).toContain("…");
    expect(largo).not.toContain("T".repeat(100));
    expect(largo).not.toContain("🪙");
    expect(largo).toContain(">A<");
    expect(largo).toContain(">?<");
});

test("la ficha de préstamo se renderiza a un PNG de 700x170", async () => {
    const png = await dibujo.renderizarPrestamo({
        titulo: "PRÉSTAMO #8",
        detalle: "De Hada a ti",
        estado: "ACTIVO",
        estadoClave: "activo",
        nombreA: "Hada",
        nombreB: "Gnomo",
    });
    expect(png.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(dibujo.ANCHO_PRESTAMO);
    expect(png.readUInt32BE(20)).toBe(dibujo.ALTO_PRESTAMO);
    expect(dibujo.ALTO_PRESTAMO).toBe(170);
});
