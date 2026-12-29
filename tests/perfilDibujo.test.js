// 🖼️ Dibujo de /perfil (#1070): tarjeta grande sin dinero, cabecera, diez tarjetas por rango con color y
// patrón propios, casos límite de texto/avatar/vitrina y las tres animaciones (planes y GIF real).
const { GifReader } = require("omggif");
const dib = require("../src/paneles/perfilDibujo");
const { renderizarSvg } = require("../src/systems/casino/gif");
const { FUENTES, FUENTE } = require("../src/systems/casino/dibujo");

const BASE = {
    nombre: "DuendeDePrueba",
    subtitulo: "Guardián del bosque",
    nivel: 27,
    xp: 1340,
    xpNecesidad: 2000,
    puesto: 4,
    vitrina: ["Madrugador", "Racha de 30", "Cinéfilo"],
    xpDias: [10, 40, 25, 70, 55, 90],
    media: 48,
};

const PASE = {
    titulo: "TEMPORADA 3",
    restante: "quedan 12d 5h",
    actual: 4,
    niveles: ["100", "200", "300", "400", "500 + objeto", "600", "700", "800", "900", "1000 + objeto"],
};

function expectLegible(svg) {
    const tamanos = [...svg.matchAll(/<text[^>]*font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(tamanos.length).toBeGreaterThan(0);
    expect(Math.min(...tamanos)).toBeGreaterThanOrEqual(22);
    expect(svg).not.toMatch(/<text[^>]*opacity=/);
    expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
}

describe("dibujo de /perfil (#1070)", () => {
    test("la tarjeta grande no dibuja dinero ni lo que el usuario pueda ocultar, y se lee en móvil", () => {
        const svg = dib.dibujarTarjeta({
            ...BASE,
            efectivo: 987654,
            banco: 123123,
            dinero: 456456,
            oculto: 777777,
        });
        expect(svg).toContain("DuendeDePrueba");
        expect(svg).toContain("1.340 / 2.000 XP");
        expect(svg).toContain("puesto #4");
        expect(svg).not.toContain("987654");
        expect(svg).not.toContain("123.123");
        expect(svg).not.toContain("456.456");
        expect(svg).not.toContain("777.777");
        expect(svg).not.toMatch(/efectivo|banco|dinero|oculto/i);
        expectLegible(svg);
    });

    test("las diez tarjetas de rango tienen color y patrón propios; sin rango o desconocido no falla", () => {
        expect(dib.CLAVES).toHaveLength(10);
        const estilos = new Set();
        for (const clave of dib.CLAVES) {
            const estilo = dib.RANGOS[clave];
            estilos.add(JSON.stringify([estilo.fondo, estilo.acento, estilo.patron]));
            const svg = dib.dibujarTarjeta({ ...BASE, rango: clave.toUpperCase(), estilo: clave, nivel: 20, xp: 50, xpNecesidad: 100 });
            expect(svg).toContain(estilo.acento);
            expect(svg).toContain(estilo.fondo[0]);
            expect(svg).toContain(estilo.fondo[1]);
            expect(svg).toMatch(/opacity="\.13"/);
            // El nombre y el número de nivel van en blanco, como la maqueta.
            expect(svg).toContain(`fill="#ffffff"`);
            expectLegible(svg);
        }
        expect(estilos.size).toBe(10);
        expect(dib.estiloDeClave("oro").clave).toBe("oro");
        expect(dib.estiloDeClave("desconocido")).toBeNull();
        const sinRango = dib.dibujarTarjeta({ nombre: "Ana", nivel: 1, xp: 10, xpNecesidad: 80 });
        expect(sinRango).toContain("Sin rango");
        expect(sinRango).not.toContain("tarjetaPatron");
        expect(sinRango).toContain(dib.ESTILO_SERIE.acento);
        const desconocido = dib.dibujarTarjeta({ nombre: "Ana", rango: "LEYENDA", nivel: 12 });
        expect(desconocido).toContain("LEYENDA");
        expect(desconocido).toContain(dib.ESTILO_SERIE.acento);
        expect(dib.estiloRango("LEYENDA").clave).toBe(dib.ESTILO_SERIE.clave);
        expectLegible(sinRango);
        expectLegible(desconocido);
    });

    test("los rayos del Oro y todos los patrones cubren también la mitad de abajo (resvg no los recorta)", () => {
        expect(dib.dibujarTarjeta({ ...BASE, rango: "ORO", estilo: "oro" })).toContain('stroke-width="4"');
        const opcionesRender = { ancho: 700, fuentes: FUENTES, fuente: FUENTE };
        const sinPatrones = (svg) =>
            svg
                .replace(/<path d="M92 92L[^>]*\/>/g, "")
                .replace(/<g opacity="\.13"><rect width="700" height="415" fill="url\(#tarjetaPatron\)"\/><\/g>/g, "");
        const difiereAbajo = (a, b) => {
            for (let y = 220; y < 390; y++) {
                for (let x = 24; x < 676; x++) {
                    const i = (y * 700 + x) * 4;
                    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return true;
                }
            }
            return false;
        };
        for (const clave of dib.CLAVES) {
            const svg = dib.dibujarTarjeta({ ...BASE, rango: dib.RANGOS[clave].nombre, estilo: clave });
            const sinPatron = sinPatrones(svg);
            expect(sinPatron).not.toBe(svg);
            const conPix = renderizarSvg(svg, opcionesRender);
            const sinPix = renderizarSvg(sinPatron, opcionesRender);
            expect(difiereAbajo(conPix, sinPix)).toBe(true);
        }
    });

    test("nombres largos, con emojis o caracteres fuera de la fuente quedan limpios y recortados", () => {
        expect(dib.limpiarTexto("🐉 María 🔥 del Bosque ✨ 中文 ★★★")).toBe("María del Bosque");
        expect(dib.inicialDe("👤")).toBe("?");
        const emoji = dib.dibujarTarjeta({
            ...BASE,
            nombre: "🐉 María 🔥 del Bosque ✨ 中文 ★★★",
            subtitulo: "🎮 Jugando 🕹️ y cosas ✨",
            vitrina: ["🏅 Madrugador", "🔥 Racha de 30", "💎 Leyenda ★"],
        });
        expect(emoji).toContain(`>María del Bosque</text>`);
        expect(emoji).toContain(`>Jugando y cosas</text>`);
        expect(emoji).toContain(`>Leyenda</text>`);
        expect(emoji).not.toMatch(/[\u{1F000}-\u{1FAFF}]|中文|★/u);
        expectLegible(emoji);
        const largo = dib.dibujarTarjeta({
            ...BASE,
            nombre: "Un nombre de usuario larguísimo que no cabe ni de lejos en la tarjeta del perfil",
        });
        expect(largo).toContain("…");
        expect(largo).not.toContain("en la tarjeta del perfil");
        expectLegible(largo);
    });

    test("sin avatar se dibuja la inicial y la vitrina vacía se anuncia sin romper la tarjeta", () => {
        const sinAvatar = dib.dibujarTarjeta({ ...BASE, nombre: "Ana", avatar: null });
        expect(sinAvatar).toContain(`>A</text>`);
        expectLegible(sinAvatar);
        const vacia = dib.dibujarTarjeta({ ...BASE, vitrina: [] });
        expect(vacia).toContain("Sin logros en la vitrina");
        expectLegible(vacia);
        const cabecera = dib.dibujarCabecera({ titulo: "💰 Economía", nombre: "👤 Ana" });
        expect(cabecera).toContain(">Economía</text>");
        expect(cabecera).toContain(">Ana</text>");
        expectLegible(cabecera);
    });

    test("debajo del nombre va el rango (no la presentación) y sin rango lo dice", () => {
        const svg = dib.dibujarTarjeta({ ...BASE, rango: "DIAMANTE", presentacion: "SECRETO QUE NO SE PINTA" });
        expect(svg).toContain(`>DIAMANTE</text>`);
        expect(svg).not.toContain("SECRETO");
        expect(svg).not.toContain("Guardián del bosque");
        const sinRango = dib.dibujarTarjeta({ nombre: "Ana" });
        expect(sinRango).toContain("Sin rango");
        expectLegible(sinRango);
    });

    test("el GIF de una sola vez no tiene bucle y su último fotograma es la imagen fija", async () => {
        const plan = dib.planDe("tarjeta");
        const final = dib.dibujarTarjeta(BASE, { tiempoMs: plan.at(-1).t });
        expect(final).toBe(dib.dibujarTarjeta(BASE));
        const gif = await dib.generarGifTarjeta(BASE, { bucle: false, ancho: 700 });
        expect(gif.slice(0, 6).toString()).toBe("GIF89a");
        expect(gif.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
        const lector = new GifReader(gif);
        expect(lector.loopCount()).toBe(null);
        expect(lector.width).toBe(700);
        expect(lector.numFrames()).toBeGreaterThan(2);
    });

    test("en el podio el número de cada puesto aparece cuando su barra ya ha subido", () => {
        const podio = {
            titulo: "XP DEL MES",
            primero: { nombre: "Gnomo", xp: 12480 },
            segundo: { nombre: "Trasgo", xp: 8920 },
            tercero: { nombre: "Hada", xp: 7310 },
        };
        const inicio = dib.dibujarPodio(podio, { tiempoMs: 0 });
        expect(inicio).not.toContain(`>1</text>`);
        expect(inicio).not.toContain(`>2</text>`);
        expect(inicio).not.toContain(`>3</text>`);
        const medio = dib.dibujarPodio(podio, { tiempoMs: 800 });
        expect(medio).toContain(`>3</text>`);
        expect(medio).not.toContain(`>2</text>`);
        expect(medio).not.toContain(`>1</text>`);
        const final = dib.dibujarPodio(podio, { tiempoMs: 1900 });
        expect(final).toContain(`>1</text>`);
        expect(final).toContain(`>2</text>`);
        expect(final).toContain(`>3</text>`);
    });

    test("sin XP en los últimos 30 días (o sin historial) la gráfica de la tarjeta lo dice, también en el último fotograma", () => {
        const datos = { ...BASE, xpDias: [], media: 0 };
        const fija = dib.dibujarTarjeta(datos);
        expect(fija).toContain("Sin XP estos 30 días");
        expectLegible(fija);
        const final = dib.dibujarTarjeta(datos, { tiempoMs: dib.planDe("tarjeta").at(-1).t });
        expect(final).toBe(fija);
        expect(dib.dibujarTarjeta({ ...BASE, xpDias: Array(30).fill(0) })).toContain("Sin XP estos 30 días");
        expect(dib.dibujarTarjeta(BASE)).not.toContain("Sin XP estos 30 días");
    });

    test("las animaciones siguen sus tiempos y el GIF del pase se genera en bucle", async () => {
        const esperado = { tarjeta: 1500, podio: 1900, pase: 2100 };
        const duracion = { tarjeta: 2800, podio: 5000, pase: 5000 };
        for (const tipo of Object.keys(esperado)) {
            const plan = dib.planDe(tipo);
            expect(plan[0].t).toBe(0);
            expect(plan.at(-1).t).toBe(esperado[tipo]);
            expect(plan.reduce((total, f) => total + f.delay, 0)).toBe(duracion[tipo]);
        }
        const inicioTarjeta = dib.dibujarTarjeta(BASE, { tiempoMs: 0 });
        const finalTarjeta = dib.dibujarTarjeta(BASE, { tiempoMs: 1500 });
        expect(finalTarjeta).toBe(dib.dibujarTarjeta(BASE));
        expect(finalTarjeta).not.toContain("brilloBarrido");
        expect(inicioTarjeta).toContain("brilloBarrido");
        expect(inicioTarjeta).not.toBe(finalTarjeta);
        const podio = {
            titulo: "XP DEL MES",
            primero: { nombre: "Gnomo", xp: 12480 },
            segundo: { nombre: "Trasgo", xp: 8920 },
            tercero: { nombre: "Hada", xp: 7310 },
        };
        expect(dib.dibujarPodio(podio, { tiempoMs: 0 })).not.toContain(`height="110"`);
        expect(dib.dibujarPodio(podio, { tiempoMs: 1900 })).toContain(`height="110"`);
        expect(dib.dibujarCaminoPase(PASE, { tiempoMs: 0 })).not.toContain("stroke-dasharray");
        expect(dib.dibujarCaminoPase(PASE, { tiempoMs: 2100 })).toContain(`stroke-dashoffset="0.00"`);

        const gif = await dib.generarGifDe("pase", PASE, { ancho: 350 });
        expect(gif.slice(0, 6).toString()).toBe("GIF89a");
        const lector = new GifReader(gif);
        expect(lector.width).toBe(350);
        expect(lector.height).toBe(160);
        expect(lector.loopCount()).toBe(0);
        expect(gif.includes(Buffer.from("NETSCAPE2.0"))).toBe(true);
        expect(lector.numFrames()).toBeGreaterThan(3);
        let total = 0;
        for (let i = 0; i < lector.numFrames(); i++) total += lector.frameInfo(i).delay;
        expect(total * 10).toBe(5000);
    });
});
