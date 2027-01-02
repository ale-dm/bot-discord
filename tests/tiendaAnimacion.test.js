// Barrido de luz en las portadas de tienda, subastas y préstamos y en la ficha de objeto de la tienda (#1326):
// dibujo del barrido, GIF real de una pasada, solo en las pantallas pedidas, respuesta antes de dibujar, respaldo
// fijo si falla, tarda o pesa, trabajos repetidos que no se acumulan y datos que cambian sin salir de caché vieja.
const { GifReader } = require("omggif");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const subastas = require("../src/systems/subastas");
const tienda = require("../src/systems/tienda");
const dibujo = require("../src/paneles/tiendaDibujo");
const gifMotor = require("../src/paneles/perfilDibujo/gif");
const { metaCabeceraTienda } = require("../src/paneles/tiendaComun");
const { buildPortada } = require("../src/paneles/tiendaPortada");
const panelesTienda = require("../src/paneles/tienda");
const { pantallaPortadaSubastas, pantallaSubastas, pantallaSubasta } = require("../src/paneles/subastas");
const { pantallaPortadaPrestamos, pantallaPrestamos } = require("../src/paneles/prestamosJugadores");
const { dmPropuesta } = require("../src/paneles/prestamosFicha");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen, nombreDeImagen } = require("../src/paneles/perfil/imagenBase");
const { responderPantalla } = require("../src/perfil/tiendaRespuesta");
const { texto } = require("./helpers/v2");

const G = "g-anim-1326";
let n = 0;

const flush = async (veces = 20) => {
    for (let i = 0; i < veces; i++) await Promise.resolve();
};

function usuario(efectivo = 5000) {
    const id = `anim-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = 0, negro = 0 WHERE userId = ?").run(efectivo, id);
    return id;
}

function objeto(nombre, extra = {}) {
    return db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza) VALUES (?, ?, ?, ?, ?)")
        .run(nombre, extra.descripcion ?? "Un objeto", extra.tipo ?? "arma", "armas", extra.rareza ?? "raro").lastInsertRowid;
}

function aLaVenta(objetoId, precio = 100, stock = null) {
    return db.prepare("INSERT INTO tienda (objetoId, precio, stock, descuento) VALUES (?, ?, ?, 0)").run(objetoId, precio, stock)
        .lastInsertRowid;
}

function subastaDe(vendedor) {
    const obj = objeto(`Lote ${++n}`);
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(vendedor, obj);
    const r = subastas.crear({ guildId: G, userId: vendedor, objetoId: obj, precio: 100, incremento: 10, horas: 24 });
    expect(r.ok).toBe(true);
    return r.subasta;
}

const interaccion = (extra = {}) => ({ guild: { id: G, name: "Bosque Encantado" }, ...extra });

const DATOS_CABECERA = {
    titulo: "TIENDA DEL SERVIDOR",
    detalle: "Compra, vende y gestiona tus objetos",
    gremio: "Bosque",
    icono: "tienda",
};
const DATOS_OBJETO = { tipo: "arma", rareza: "legendario", nombre: "Espada del Alba" };

beforeEach(() => {
    limpiarCachesImagen();
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

test("el barrido de luz aparece a mitad de la pasada y desaparece en el último fotograma", async () => {
    const inicio = dibujo.dibujarCabecera(DATOS_CABECERA, { tiempoMs: 0 });
    const medio = dibujo.dibujarCabecera(DATOS_CABECERA, { tiempoMs: dibujo.BARRIDO_MS / 2 });
    const fin = dibujo.dibujarCabecera(DATOS_CABECERA, { tiempoMs: dibujo.BARRIDO_MS });
    expect(inicio).toContain("brilloBarrido");
    expect(medio).toContain("brilloBarrido");
    expect(medio).toContain("rotate(-18 350 105)");
    expect(medio).not.toBe(inicio);
    expect(fin).not.toContain("brilloBarrido");
    expect(fin).toBe(dibujo.dibujarCabecera(DATOS_CABECERA));

    const objInicio = dibujo.dibujarObjeto(DATOS_OBJETO, undefined, undefined, { tiempoMs: 0 });
    const objFin = dibujo.dibujarObjeto(DATOS_OBJETO, undefined, undefined, { tiempoMs: dibujo.BARRIDO_MS });
    expect(objInicio).toContain("brilloBarrido");
    expect(objFin).not.toContain("brilloBarrido");
    expect(objFin).toBe(dibujo.dibujarObjeto(DATOS_OBJETO));

    const fijo = await dibujo.renderizarCabecera(DATOS_CABECERA);
    const medioPng = await dibujo.renderizarCabecera(DATOS_CABECERA, { tiempoMs: dibujo.BARRIDO_MS / 2 });
    expect(medioPng.slice(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(medioPng.equals(fijo)).toBe(false);
});

test("los GIF de cabecera y ficha de objeto son de una pasada, de 700 px y no pasan del tope de peso", async () => {
    for (const [gif, ancho, alto] of [
        [await dibujo.generarGifCabecera(DATOS_CABECERA), 700, 210],
        [await dibujo.generarGifObjeto(DATOS_OBJETO), 700, 180],
    ]) {
        expect(gif.slice(0, 6).toString()).toBe("GIF89a");
        expect(gif.length).toBeLessThanOrEqual(dibujo.MAX_PESO_BYTES);
        const lector = new GifReader(gif);
        expect(lector.width).toBe(ancho);
        expect(lector.height).toBe(alto);
        expect(lector.loopCount()).toBeNull();
        expect(lector.numFrames()).toBeGreaterThan(1);
    }
});

test("solo las cuatro pantallas pedidas piden GIF y las demás se quedan fijas", async () => {
    const u = usuario();
    const vendedor = usuario();
    const obj = objeto("Espada de prueba");
    const tiendaId = aLaVenta(obj, 100);
    const s = subastaDe(vendedor);
    const genCabecera = jest.spyOn(dibujo, "generarGifCabecera").mockResolvedValue(Buffer.from("GIF89a-anim"));
    const genObjeto = jest.spyOn(dibujo, "generarGifObjeto").mockResolvedValue(Buffer.from("GIF89a-anim"));
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-fijo"));
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-fijo"));

    const animadas = [
        [buildPortada(u, { guildName: "Bosque" }), /^tienda-portada-animada-[0-9a-f]{12}\.gif$/],
        [pantallaSubastas(u, "activas"), /^subastas-lista-animada-[0-9a-f]{12}\.gif$/],
        [pantallaPortadaPrestamos(u), /^prestamos-portada-animada-[0-9a-f]{12}\.gif$/],
        [
            panelesTienda.buildConfirmacion(tienda.itemTienda(tiendaId), 5000, { buy_cooldown_sec: 0, daily_limit: 0 }, u),
            /^tienda-objeto-animada-[0-9a-f]{12}\.gif$/,
        ],
    ];
    for (const [payload, patron] of animadas) {
        expect(metaDe(payload).gif).toEqual(expect.any(Function));
        const prep = await prepararImagen(interaccion(), payload, { animada: true });
        expect(prep.conImagen).toBe(true);
        expect(prep.payload.files[0].name).toMatch(patron);
    }
    expect(genCabecera).toHaveBeenCalledTimes(3);
    expect(genObjeto).toHaveBeenCalledTimes(1);

    const prestamo = {
        id: 1,
        prestamista: "a",
        prestatario: "b",
        cantidad: 1000,
        total: 1100,
        interes_pct: 10,
        plazo_dias: 7,
        estado: "propuesto",
    };
    const fijas = [
        panelesTienda.buildTiendaPage([], 1, false, {}),
        pantallaPortadaSubastas(u),
        pantallaSubasta(u, s.id),
        pantallaPrestamos(u),
        dmPropuesta(prestamo, { nombrePrestamista: "Hada" }),
    ];
    genCabecera.mockClear();
    genObjeto.mockClear();
    for (const payload of fijas) {
        expect(metaDe(payload).gif).toBeUndefined();
        const prep = await prepararImagen(interaccion(), payload, { animada: true });
        expect(prep.conImagen).toBe(true);
        expect(prep.payload.files[0].name).toMatch(/\.png$/);
    }
    expect(genCabecera).not.toHaveBeenCalled();
    expect(genObjeto).not.toHaveBeenCalled();
});

test("se responde a Discord antes de dibujar la animación", async () => {
    const u = usuario();
    const obj = objeto("Espada dibujada");
    const tiendaId = aLaVenta(obj, 100);
    const orden = [];
    jest.spyOn(dibujo, "generarGifObjeto").mockImplementation(async () => {
        orden.push("gif");
        return Buffer.from("GIF89a-anim");
    });
    const i = interaccion({
        user: { id: u },
        message: undefined,
        deferUpdate: jest.fn(async () => orden.push("defer")),
        editReply: jest.fn(async () => orden.push("edit")),
    });
    await responderPantalla(
        i,
        () => panelesTienda.buildConfirmacion(tienda.itemTienda(tiendaId), 5000, { buy_cooldown_sec: 0, daily_limit: 0 }, u),
        { edicion: true },
    );
    expect(orden).toEqual(["defer", "gif", "edit"]);
    expect(i.editReply.mock.calls[0][0].files[0].name).toMatch(/^tienda-objeto-animada-[0-9a-f]{12}\.gif$/);
});

test("si la animación falla sale la imagen fija", async () => {
    const u = usuario();
    jest.spyOn(dibujo, "generarGifCabecera").mockRejectedValue(new Error("resvg roto"));
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-fijo"));
    const payload = buildPortada(u, { guildName: "Bosque" });
    const prep = await prepararImagen(interaccion(), payload, { animada: true });
    expect(prep.conImagen).toBe(true);
    expect(prep.payload.files[0].name).toMatch(/^tienda-portada-[0-9a-f]{12}\.png$/);
    expect(prep.payload.files[0].name).not.toContain("animada");
});

test("si la animación tarda más de 2 s sale la imagen fija sin bloquear la respuesta", async () => {
    const u = usuario();
    jest.useFakeTimers();
    const generar = jest.spyOn(dibujo, "generarGifCabecera").mockImplementation(() => new Promise(() => {}));
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-fijo"));
    const payload = buildPortada(u, { guildName: "Bosque" });
    const corriendo = prepararImagen(interaccion(), payload, { animada: true });
    for (let k = 0; k < 20 && !generar.mock.calls.length; k++) await Promise.resolve();
    expect(generar).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(2500);
    const prep = await corriendo;
    expect(prep.payload.files[0].name).toMatch(/^tienda-portada-[0-9a-f]{12}\.png$/);
});

test("si la animación pesa más de 1 MB sale la imagen fija", async () => {
    const u = usuario();
    const obj = objeto("Espada pesada");
    const tiendaId = aLaVenta(obj, 100);
    jest.spyOn(gifMotor, "generarGifCon").mockResolvedValue(Buffer.alloc(dibujo.MAX_PESO_BYTES + 1));
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-fijo"));
    const payload = panelesTienda.buildConfirmacion(tienda.itemTienda(tiendaId), 5000, { buy_cooldown_sec: 0, daily_limit: 0 }, u);
    const prep = await prepararImagen(interaccion(), payload, { animada: true });
    expect(prep.payload.files[0].name).toMatch(/^tienda-objeto-[0-9a-f]{12}\.png$/);
});

test("pulsar varias veces la misma pantalla genera un solo GIF y lo reutiliza", async () => {
    const u = usuario();
    let resolver;
    const pendiente = new Promise((r) => {
        resolver = r;
    });
    const generar = jest.spyOn(gifMotor, "generarGifCon").mockReturnValue(pendiente);
    const payload = buildPortada(u, { guildName: "Bosque" });
    const p1 = prepararImagen(interaccion(), payload, { animada: true });
    const p2 = prepararImagen(interaccion(), payload, { animada: true });
    await flush();
    expect(generar).toHaveBeenCalledTimes(1);
    resolver(Buffer.from("GIF89a-compartido"));
    const [r1, r2] = await Promise.all([p1, p2]);
    const nombre = r1.payload.files[0].name;
    expect(nombre).toMatch(/^tienda-portada-animada-[0-9a-f]{12}\.gif$/);
    expect(r2.payload.files[0].name).toBe(nombre);

    const r3 = await prepararImagen(interaccion(), payload, { animada: true });
    expect(r3.payload.files[0].name).toBe(nombre);
    expect(generar).toHaveBeenCalledTimes(1);
});

test("no se generan más de dos GIF a la vez y la cola se vacía al terminar", async () => {
    const pendientes = [];
    const iniciadas = [];
    jest.spyOn(gifMotor, "generarGifCon").mockImplementation((def, datos) => {
        iniciadas.push(datos.titulo);
        return new Promise((resolver) => pendientes.push(() => resolver(Buffer.from("GIF89a"))));
    });
    const tareas = ["Uno", "Dos", "Tres", "Cuatro"].map((titulo) =>
        dibujo.generarGifCabecera({ titulo, detalle: "Prueba", gremio: "", icono: "tienda" }),
    );
    await flush();
    expect(iniciadas).toHaveLength(2);
    pendientes.shift()();
    await flush();
    expect(iniciadas).toHaveLength(3);
    while (pendientes.length || iniciadas.length < 4) {
        if (pendientes.length) pendientes.shift()();
        await flush();
    }
    const resto = await Promise.all(tareas);
    expect(resto.every((gif) => gif.toString().startsWith("GIF89a"))).toBe(true);
    expect(iniciadas).toHaveLength(4);
});

test("si cambian los datos dibujados cambia el GIF y el texto sensible no sale de la caché", async () => {
    const u = usuario();
    const obj = objeto("Espada mutable", { rareza: "raro" });
    const tiendaId = aLaVenta(obj, 100, 3);
    const gen = jest.spyOn(dibujo, "generarGifObjeto").mockResolvedValue(Buffer.from("GIF89a-anim"));
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-fijo"));
    const item = tienda.itemTienda(tiendaId);
    const payload1 = panelesTienda.buildConfirmacion(item, 5000, { buy_cooldown_sec: 0, daily_limit: 0 }, u);
    const p1 = await prepararImagen(interaccion(), payload1, { animada: true });
    expect(gen).toHaveBeenCalledTimes(1);

    db.prepare("UPDATE objeto SET rareza = 'legendario' WHERE id = ?").run(obj);
    db.prepare("UPDATE tienda SET precio = 250, stock = 1 WHERE id = ?").run(tiendaId);
    const item2 = tienda.itemTienda(tiendaId);
    const payload2 = panelesTienda.buildConfirmacion(item2, 5000, { buy_cooldown_sec: 0, daily_limit: 0 }, u);
    const p2 = await prepararImagen(interaccion(), payload2, { animada: true });
    expect(gen).toHaveBeenCalledTimes(2);
    expect(p2.payload.files[0].name).not.toBe(p1.payload.files[0].name);
    expect(metaDe(payload2).datos.rareza).toBe("legendario");
    expect(texto(payload2)).toContain("**250 🪙**");
    expect(texto(payload2)).toContain("📦 Stock: 1");
    expect(texto(payload2)).not.toContain("📦 Stock: 3");
    expect(nombreDeImagen("tienda-objeto", metaDe(payload2).datos)).toMatch(/^tienda-objeto-/);
});

test("la meta de una cabecera animada lleva su prefijo de GIF, su generador y el límite de 2 s", async () => {
    const meta = metaCabeceraTienda({
        titulo: "PRUEBA",
        detalle: "Detalle",
        prefijo: "prueba",
        etiqueta: "prueba",
        descripcion: "prueba",
        animada: true,
    });
    expect(meta.prefijoAnimada).toBe("prueba-animada");
    expect(meta.gif).toEqual(expect.any(Function));
    expect(meta.limiteAnimacionMs).toBe(dibujo.LIMITE_ANIMACION_MS);
    jest.spyOn(dibujo, "generarGifCabecera").mockResolvedValue(Buffer.from("GIF89a"));
    expect(await meta.gif(meta.datos)).toEqual(Buffer.from("GIF89a"));
});
