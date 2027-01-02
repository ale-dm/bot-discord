// Límites de Components V2 de /subastas (#1313): con las páginas llenas y nombres y descripciones largos,
// ningún panel pasa de 40 componentes ni de 4.000 caracteres (contando etiquetas de botones y opciones).
const db = require("../src/core/db");
const {
    pantallaSubastas,
    pantallaPortadaSubastas,
    pantallaInfoSubastas,
    pantallaSubasta,
    pantallaElegirObjeto,
} = require("../src/paneles/subastas");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids } = require("./helpers/v2");

const G = "g-subastas-v2-limites";
const HORA = 60 * 60 * 1000;
const LARGO = "Nombre larguísimo de objeto de subasta con muchísimas palabras para llenar el texto ".repeat(4);
const DESC = "Descripción muy larga con detalles, condiciones y adornos para llenar el texto de la subasta. ".repeat(45);
const USUARIO = "sv2lim-u";

let n = 0;
const objeto = (extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, rareza) VALUES (?, ?, 'coleccionable', ?)")
        .run(extra.nombre ?? `${LARGO} ${++n}`, extra.descripcion ?? DESC, extra.rareza ?? "rara").lastInsertRowid;
const crear = (vendedor, extra = {}) => {
    const objetoId = extra.objetoId ?? objeto();
    const ahora = Date.now();
    const { lastInsertRowid } = db
        .prepare(
            `INSERT INTO subastas (guildId, vendedor, objetoId, precio_inicial, incremento, estado, creada, cierra, cierre_original,
             ganador, precio_final, comision, cerrada_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
            G,
            vendedor,
            objetoId,
            123456,
            9999,
            extra.estado ?? "abierta",
            ahora - 1000,
            ahora + 24 * HORA,
            ahora + 24 * HORA,
            extra.ganador ?? null,
            extra.precio_final ?? null,
            extra.comision ?? null,
            extra.cerrada_en ?? null,
        );
    return { id: lastInsertRowid, objetoId };
};
const pujar = (subastaId, userId, cantidad) =>
    db
        .prepare("INSERT INTO subasta_pujas (subasta_id, userId, cantidad, creada, devuelta) VALUES (?, ?, ?, ?, 0)")
        .run(subastaId, userId, cantidad, Date.now());

const comprobar = (payload, nombre) => {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const listaIds = ids(payload);
    expect(new Set(listaIds).size).toBe(listaIds.length);
};

beforeEach(() => {
    db.prepare("DELETE FROM subasta_pujas").run();
    db.prepare("DELETE FROM subastas").run();
});

test("las listas llenas con nombres largos caben en los límites de V2", () => {
    const idsAbiertas = [];
    for (let k = 0; k < 6; k++) {
        const s = crear(k % 2 ? "sv2lim-otro" : USUARIO);
        idsAbiertas.push(s.id);
        if (k === 0) pujar(s.id, USUARIO, 123456);
    }
    pujar(idsAbiertas[1], USUARIO, 200000);
    pujar(idsAbiertas[1], "sv2lim-otro2", 250000);
    for (let k = 0; k < 10; k++) {
        crear(USUARIO, {
            estado: k % 2 ? "cerrada" : "desierta",
            ganador: k % 2 ? "sv2lim-ganador" : null,
            precio_final: k % 2 ? 300000 : null,
            comision: k % 2 ? 15000 : null,
            cerrada_en: Date.now() - 1000,
        });
    }
    for (const vista of ["activas", "pujas", "mias"]) {
        for (const pagina of [0, 1]) {
            comprobar(
                pantallaSubastas(USUARIO, vista, pagina, "❌ Un aviso de error bastante largo para probar el recorte."),
                `${vista}-${pagina}`,
            );
        }
    }
    for (const vista of ["activas", "pujas", "mias"]) {
        comprobar(pantallaSubastas("sv2lim-vacio", vista), `vacia-${vista}`);
    }
    comprobar(pantallaPortadaSubastas(USUARIO, "❌ Un aviso largo ".repeat(20)), "portada-llena");
    comprobar(pantallaPortadaSubastas("sv2lim-vacio"), "portada-vacia");
    comprobar(pantallaInfoSubastas(), "info");
});

test("la ficha y la de error caben en los límites con textos largos", () => {
    const abierta = crear("sv2lim-vende");
    pujar(abierta.id, USUARIO, 123456);
    comprobar(pantallaSubasta(USUARIO, abierta.id, "💰 ¡Pujado! Vas ganando con **123456** 🪙."), "ficha-abierta");
    comprobar(pantallaSubasta("sv2lim-vende", abierta.id), "ficha-propia");
    const cerrada = crear("sv2lim-vende", {
        estado: "cerrada",
        ganador: USUARIO,
        precio_final: 123456,
        comision: 6172,
        cerrada_en: Date.now() - 1000,
    });
    comprobar(pantallaSubasta(USUARIO, cerrada.id), "ficha-cerrada");
    comprobar(pantallaSubasta(USUARIO, 99999999), "ficha-inexistente");
});

test("elegir objeto con la página llena y nombres y descripciones largos cabe en los límites", () => {
    const objetos = Array.from({ length: 26 }, (_, k) => ({
        id: 50000 + k,
        nombre: `${LARGO} ${k}`,
        descripcion: DESC,
        rareza: "rara",
        cantidad: k % 3 === 0 ? 12 : 1,
    }));
    comprobar(pantallaElegirObjeto(objetos, 0), "objetos-0");
    comprobar(pantallaElegirObjeto(objetos, 1), "objetos-1");
    comprobar(pantallaElegirObjeto([], 0), "objetos-vacio");
});
