// Límites de Components V2 de la tienda (#1312): con las páginas llenas y nombres y descripciones largos,
// ningún panel pasa de 40 componentes ni de 4.000 caracteres (contando etiquetas de botones y opciones).
const db = require("../src/core/db");
const paneles = require("../src/paneles/tienda");
const panelExtras = require("../src/paneles/tiendaExtras");
const { buildPortada } = require("../src/paneles/tiendaPortada");
const deseos = require("../src/systems/tiendaDeseos");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-tienda-v2-limites";
const LARGO = "Nombre larguísimo de objeto de la tienda con muchas palabras ".repeat(4);
const DESC = "Descripción muy larga con detalles, condiciones y adornos para llenar el texto. ".repeat(20);
const CATEGORIA = "Categoría con un nombre bastante largo para la prueba de límites ".repeat(2);
const RAREZA = "Rareza con un nombre bastante largo para la prueba de límites ".repeat(2);

let n = 0;
const objeto = (extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza) VALUES (?, ?, ?, ?, ?)")
        .run(
            extra.nombre ?? `${LARGO} ${++n}`,
            extra.descripcion ?? DESC,
            extra.tipo ?? "consumible",
            extra.categoria ?? CATEGORIA,
            extra.rareza ?? RAREZA,
        ).lastInsertRowid;
const aLaVenta = (objetoId, extra = {}) =>
    db.prepare("INSERT INTO tienda (objetoId, precio, stock) VALUES (?, ?, ?)").run(objetoId, extra.precio ?? 123456, extra.stock ?? 5)
        .lastInsertRowid;

const usuario = `lim-${++n}`;
db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, 0, 999999)").run(usuario);

// Veinticuatro categorías y rarezas distintas y largas para llenar los desplegables de filtro.
const idsCatalogo = [];
for (let i = 0; i < 24; i++) {
    const id = objeto({ categoria: `${CATEGORIA} ${i}`, rareza: `${RAREZA} ${i}` });
    idsCatalogo.push(id);
    aLaVenta(id);
}
// Inventario lleno (5 por página) y 25 objetos distintos para el desplegable de Gestionar.
const idsInventario = [];
for (let i = 0; i < 25; i++) {
    const id = objeto({ nombre: `${LARGO} inventario ${i}`, descripcion: DESC });
    idsInventario.push(id);
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(usuario, id);
}
// 25 deseos con nombres largos.
const idsDeseos = [];
for (let i = 0; i < 25; i++) {
    const id = objeto({ nombre: `${LARGO} deseo ${i}`, stock: null });
    const tiendaId = aLaVenta(id, { stock: 0 });
    idsDeseos.push(tiendaId);
    deseos.alternar(usuario, tiendaId);
}
// Ofertas del mercado (4 por página) y 10 ofertas propias.
const vendedor = `lim-vendedor-${++n}`;
db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, 0, 1000)").run(vendedor);
for (let i = 0; i < 4; i++) {
    const id = objeto({ nombre: `${LARGO} mercado ${i}`, descripcion: DESC });
    db.prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, 99999, ?, ?)").run(
        vendedor,
        id,
        Date.now() - i,
        Date.now() + 3600000,
    );
}
for (let i = 0; i < 10; i++) {
    const id = objeto({ nombre: `${LARGO} mia ${i}`, descripcion: DESC });
    db.prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, 88888, ?, ?)").run(
        usuario,
        id,
        Date.now() + i,
        Date.now() + 3600000,
    );
}

const tiendaSys = require("../src/systems/tienda");
const itemBase = tiendaSys.itemTienda(idsCatalogo[0]);
const { mensajeDeseo } = require("../src/discord/mensajes/tiendaDeseos");
// Página llena del catálogo (4 objetos con nombre y descripción largos) con los filtros de 24 categorías y rarezas.
const filtrosLlenos = { busqueda: "nombre larguísimo de objeto" };
const itemsLlenos = tiendaSys.itemsTienda(filtrosLlenos);
const itemLargo = { ...itemBase, nombre: LARGO, descripcion: DESC };
const item = paneles.buildTiendaPage([itemLargo], 1, true, {
    categoria: `${CATEGORIA} 0`,
    rareza: `${RAREZA} 0`,
    busqueda: "nombre larguísimo de objeto",
});

const historial = Array.from({ length: 5 }, (_, i) => ({
    fecha: new Date(2027, 0, 2, 12, i).toISOString(),
    descripcion: `Compra en tienda: ${LARGO} ${i}`,
    cantidad: -1000,
}));

const pantallas = [
    ["portada llena", buildPortada(usuario, { guildName: `${LARGO} servidor` })],
    ["portada sin imagen", buildPortada(usuario, { guildName: `${LARGO} servidor`, sinDibujo: true })],
    ["portada vacía", buildPortada("lim-vacio", { guildName: `${LARGO} servidor` })],
    ["catálogo con filtros", item],
    ["catálogo lleno", paneles.buildTiendaPage(itemsLlenos, 1, true, filtrosLlenos)],
    ["inventario lleno", paneles.buildInventario(usuario, 1, "✅ Aviso con texto largo ".repeat(20), { categoria: CATEGORIA })],
    ["confirmación", paneles.buildConfirmacion(itemLargo, 1, { buy_cooldown_sec: 60, daily_limit: 10 }, usuario)],
    [
        "compra realizada",
        paneles.buildCompraRealizada(
            { ...itemLargo, id: idsCatalogo[0], tipo: "consumible" },
            "\n🎭 Rol asignado automáticamente.".repeat(4),
            123456,
        ),
    ],
    ["historial", paneles.buildHistorialCompras(historial, 1)],
    ["mercado", panelExtras.buildMercado(usuario, 1, "⚠️ Aviso largo ".repeat(20))],
    ["mis ofertas", panelExtras.buildMisOfertas(usuario, 1, "⚠️ Aviso largo ".repeat(20))],
    ["deseos", panelExtras.buildDeseos(usuario, "⚠️ Aviso largo ".repeat(20))],
    ["dm de deseos", mensajeDeseo({ nombre: LARGO, precio: 123456, precioLista: 234567, enOferta: true, descuento: 47 }, "precio")],
    ["gestionar", panelExtras.buildElegirObjeto(usuario, "⚠️ Aviso largo ".repeat(20))],
    ["acciones de objeto", panelExtras.buildAccionesObjeto(G, usuario, { ...itemLargo, id: idsCatalogo[0] }, "⚠️ Aviso largo ".repeat(20))],
    ["elegir destinatario", panelExtras.buildElegirDestinatario({ id: idsCatalogo[0], nombre: LARGO })],
    ["confirmar regalo", panelExtras.buildConfirmarRegalo({ id: idsCatalogo[0], nombre: LARGO }, "123456789012345678")],
    ["confirmar venta", panelExtras.buildConfirmarVenta({ id: idsCatalogo[0], nombre: LARGO }, 999999)],
];

test("el catálogo lleno de la prueba ocupa la página con cuatro objetos", () => {
    expect(itemsLlenos.length).toBeGreaterThanOrEqual(4);
    expect(
        paneles
            .buildTiendaPage(itemsLlenos, 1, true, filtrosLlenos)
            .components[0].toJSON()
            .components.filter((c) => c.type === 9).length,
    ).toBe(5);
});

test.each(pantallas)("%s cabe en 40 componentes y 4.000 caracteres", (nombre, payload) => {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes }).toEqual({ nombre, componentes: expect.any(Number) });
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
});
