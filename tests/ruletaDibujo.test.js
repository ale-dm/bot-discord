// Ruleta dibujada (#1007): la rueda se para en el número que sale para los 37, los GIF y la escena del resultado
// se leen en móvil, y si falta la imagen o falla la subida o Discord se paga igual y una sola vez.
const fs = require("fs");
const path = require("path");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const ruleta = require("../src/juegos/casino/ruleta");
const ruletaImagen = require("../src/juegos/casino/ruletaImagen");
const dibujo = require("../src/juegos/casino/ruletaDibujo");
const { responderConImagen } = require("../src/juegos/casino/respuesta");
const { FLAG_V2 } = require("../src/paneles/v2");
const { panel, titulo, texto, children, filas } = require("./helpers/v2");

let n = 0;
let azar = null;

function jugador(efectivo = 1000) {
    const id = `ruleta-dib-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}
const saldo = (id) => dinero.efectivo(id);
const filasCasino = (id) => db.prepare("SELECT resultado FROM casino WHERE userId = ? AND juego = 'ruleta'").all(id);

function salidaEn(numero) {
    if (azar) azar.mockRestore();
    azar = jest.spyOn(Math, "random").mockReturnValue((numero + 0.5) / 37);
}

function comando(userId, { tipo = "color:rojo", apuesta = 100, editReply, deferReply } = {}) {
    return {
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId: null,
        options: {
            getInteger: (nombre) => (nombre === "apuesta" ? apuesta : null),
            getString: (nombre) => (nombre === "tipo" ? tipo : null),
        },
        reply: jest.fn(async () => {}),
        deferReply: deferReply || jest.fn(async () => {}),
        editReply: editReply || jest.fn(async () => {}),
    };
}

function boton(userId, customId) {
    return {
        customId,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId: null,
        message: { interaction: { user: { id: userId } } },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    };
}

async function jugar(i) {
    const partida = ruleta.run(null, i);
    await jest.runAllTimersAsync();
    await partida;
    return i;
}

beforeEach(() => {
    jest.useFakeTimers();
});
afterEach(() => {
    jest.restoreAllMocks();
    azar?.mockRestore();
    azar = null;
    jest.useRealTimers();
});

describe("la rueda dibujada y sus GIF", () => {
    test("la rueda se para en el número que ha salido para los 37, con saltos pequeños y 3-4 s de giro", () => {
        expect(dibujo.FOTOGRAMAS).toBeGreaterThanOrEqual(25);
        expect(dibujo.FOTOGRAMAS).toBeLessThanOrEqual(50);
        expect(dibujo.DURACION_GIRO_MS).toBeGreaterThanOrEqual(3000);
        expect(dibujo.DURACION_GIRO_MS).toBeLessThanOrEqual(4000);
        for (let numero = 0; numero <= 36; numero++) {
            expect(dibujo.numeroEnPuntero(dibujo.anguloFinal(numero))).toBe(numero);
            const plan = dibujo.planDeGiro(numero);
            expect(plan).toHaveLength(dibujo.FOTOGRAMAS);
            expect(plan.at(-1).estado).toBe("final");
            expect(dibujo.numeroEnPuntero(plan.at(-1).angulo)).toBe(numero);
            expect(plan.slice(0, -1).every((f) => f.estado === "giro")).toBe(true);
            for (let i = 1; i < plan.length; i++) {
                const salto = (((plan[i].angulo - plan[i - 1].angulo) % 360) + 360) % 360;
                expect(salto).toBeGreaterThan(0);
                expect(salto).toBeLessThanOrEqual(dibujo.PASO_MAXIMO + 0.01);
            }
            const svg = dibujo.dibujarEscena({ estado: "final", numero, angulo: dibujo.anguloFinal(numero) });
            expect(svg).toContain("HA SALIDO");
            expect(svg).toContain(`font-size="76"`);
            expect(svg).toContain(`>${numero}</text>`);
        }
    });

    test("hay un GIF sin bucle por número, de unos 500 KB como mucho y con el total por debajo de 20 MB", () => {
        const dir = ruletaImagen.DIR_GIFS;
        let total = 0;
        for (let numero = 0; numero <= 36; numero++) {
            const ruta = ruletaImagen.rutaGif(numero);
            expect(fs.existsSync(ruta)).toBe(true);
            const buf = fs.readFileSync(ruta);
            expect(buf.slice(0, 6).toString()).toBe("GIF89a");
            expect(buf.readUInt16LE(6)).toBe(600);
            expect(buf.readUInt16LE(8)).toBe(360);
            expect(buf.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
            expect(buf.length).toBeLessThan(600 * 1024);
            total += buf.length;
        }
        expect(total).toBeLessThan(20 * 1024 * 1024);
        expect(fs.readdirSync(dir).filter((f) => f.endsWith(".gif"))).toHaveLength(37);
        // La carpeta assets entra en la imagen Docker con el `COPY . .` del Dockerfile.
        const dockerignore = fs.readFileSync(path.resolve(__dirname, "../.dockerignore"), "utf8");
        expect(dockerignore.split(/\r?\n/).map((l) => l.trim())).not.toContain("assets");
        const dockerfile = fs.readFileSync(path.resolve(__dirname, "../Dockerfile"), "utf8");
        expect(dockerfile).toMatch(/COPY \. \./);
    });

    test("el resultado dibuja el número y lo ganado o perdido grandes, a plena opacidad, con los últimos números", () => {
        const numeros = [5, 24, 32, 0, 19, 8].map((n) => ({ n }));
        const gana = dibujo.dibujarEscena({
            estado: "resultado",
            numero: 17,
            apuesta: 500,
            apuestaTexto: "negro",
            gananciaNet: 500,
            ultimos: numeros,
        });
        expect(gana).toContain(
            `<text x="550" y="184" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="76" fill="#f4ecd8">17</text>`,
        );
        expect(gana).toContain(`fill="#7dffa8">+500</text>`);
        expect(gana).toContain("apostaste 500 a negro");
        expect(gana).toContain("NEGRO · IMPAR");
        expect((gana.match(/cy="385"/g) || []).length).toBe(6);
        const pierde = dibujo.dibujarEscena({
            estado: "resultado",
            numero: 0,
            apuesta: 500,
            apuestaTexto: "negro",
            gananciaNet: -500,
            ultimos: numeros.slice(0, 1),
        });
        expect(pierde).toContain("VERDE · BANCA");
        expect(pierde).toContain(`fill="#ff8a8a">-500</text>`);
        const largo = dibujo.dibujarEscena({
            estado: "resultado",
            numero: 8,
            apuesta: 100000,
            apuestaTexto: "calle 7-8-9",
            gananciaNet: 1100000,
            ultimos: [],
        });
        expect(largo).toContain("apostaste 100.000 a calle 7-8-9");
        // Ningún texto de la ruleta va con opacidad reducida ni con emojis.
        expect(gana.match(/<text[^>]*opacity=/g)).toBeNull();
        expect(gana).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    });
});

describe("fallos de imagen y de Discord", () => {
    test("si falta el GIF y falla el dibujo del resultado, se responde sin imagen y se paga una sola vez", async () => {
        const u = jugador(1000);
        salidaEn(1);
        jest.spyOn(ruletaImagen, "leerGif").mockReturnValueOnce(null);
        jest.spyOn(dibujo, "renderizarResultado").mockRejectedValueOnce(new Error("resvg ha fallado"));
        const i = await jugar(comando(u, { tipo: "color:rojo" }));
        expect(i.editReply).toHaveBeenCalledTimes(2);
        const giro = i.editReply.mock.calls[0][0];
        const resultado = i.editReply.mock.calls[1][0];
        expect(giro.flags & FLAG_V2).toBe(FLAG_V2);
        expect(giro.files).toBeUndefined();
        expect(giro.attachments).toEqual([]);
        expect(texto(giro)).not.toMatch(/G A N A S T E|P E R D I S T E|Antes|Ahora|Neto|Saldo/);
        expect(resultado.flags & FLAG_V2).toBe(FLAG_V2);
        expect(resultado.files).toBeUndefined();
        expect(resultado.attachments).toEqual([]);
        expect(texto(resultado)).toMatch(/G A N A S T E/);
        expect(texto(resultado)).toMatch(/Ahora/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("si falla la subida del GIF o del PNG, reintenta sin adjunto y no paga dos veces", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const llamadas = [];
        const editReply = jest.fn(async (p) => {
            llamadas.push(p);
            if (p.files) throw new Error("Discord no acepta el adjunto");
        });
        await jugar(comando(u, { tipo: "color:rojo", editReply }));
        expect(llamadas).toHaveLength(4);
        expect(llamadas[0].files).toHaveLength(1);
        expect(llamadas[1].files).toBeUndefined();
        expect(llamadas[1].attachments).toEqual([]);
        expect(llamadas[2].files).toHaveLength(1);
        expect(llamadas[3].files).toBeUndefined();
        expect(llamadas[3].attachments).toEqual([]);
        expect(texto(llamadas[3])).toMatch(/G A N A S T E/);
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("el respaldo sin imagen al editar limpia los adjuntos anteriores", async () => {
        const update = jest.fn(async () => {});
        await responderConImagen({ update }, "update", { payload: { content: "Resultado sin imagen", components: [] } });
        for (const [nombre, llamada] of [["update", update]]) {
            const payload = llamada.mock.calls[0][0];
            expect(nombre).toBe("update");
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.content).toBeNull();
            expect(payload.embeds).toEqual([]);
            expect(payload.attachments).toEqual([]);
            expect(texto(payload)).toContain("Resultado sin imagen");
        }
        const editReply = jest.fn(async () => {});
        await responderConImagen({ editReply }, "editReply", { payload: { content: "Resultado sin imagen" } });
        const editado = editReply.mock.calls[0][0];
        expect(editado.flags & FLAG_V2).toBe(FLAG_V2);
        expect(editado.content).toBeNull();
        expect(editado.embeds).toEqual([]);
        expect(editado.attachments).toEqual([]);
        expect(texto(editado)).toContain("Resultado sin imagen");
    });

    test("si Discord no responde al resultado, se paga igual y una sola vez", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const editReply = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        await jugar(comando(u, { tipo: "color:rojo", editReply }));
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });
});

describe("doble pulsación, reinicio y respuesta rápida", () => {
    test("pulsar dos veces seguidas Repetir no cobra dos apuestas ni lanza dos giros", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const primero = boton(u, "ruleta_rept_100_color_rojo");
        const partida = ruleta.handleButton(null, primero);
        const segundo = boton(u, "ruleta_rept_100_color_rojo");
        await ruleta.handleButton(null, segundo);
        expect(segundo.reply).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringMatching(/tirada en curso/) }));
        expect(segundo.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);
        await jest.runAllTimersAsync();
        await partida;
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("pulsar Repetir durante el giro no lanza otra tirada ni cobra otra apuesta", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const inicio = comando(u, { tipo: "color:rojo" });
        const partida = ruleta.run(null, inicio);
        const repetir = boton(u, "ruleta_rept_100_color_rojo");
        await ruleta.handleButton(null, repetir);
        expect(repetir.reply).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringMatching(/tirada en curso/) }));
        expect(repetir.deferUpdate).not.toHaveBeenCalled();
        expect(saldo(u)).toBe(900);
        await jest.runAllTimersAsync();
        await partida;
        expect(saldo(u)).toBe(1100);
        expect(filasCasino(u)).toHaveLength(1);
    });

    test("un reinicio entre el giro y el resultado devuelve lo apostado al arrancar", () => {
        const u = jugador(1000);
        salidaEn(1);
        jest.spyOn(ruletaImagen, "esperarGiro").mockReturnValue(new Promise(() => {}));
        ruleta.run(null, comando(u, { tipo: "color:rojo" }));
        const pendiente = () => db.prepare("SELECT apuesta FROM casino_partidas_activas WHERE userId = ? AND juego = 'ruleta'").get(u);
        expect(pendiente()).toEqual({ apuesta: 100 });
        expect(saldo(u)).toBe(900);
        expect(activeGames.reembolsarPendientes()).toBe(1);
        expect(saldo(u)).toBe(1000);
        expect(pendiente()).toBeUndefined();
    });

    test("se difiere la respuesta antes de leer la imagen o esperar al giro (dentro de los 3 s de Discord)", async () => {
        const u = jugador(1000);
        salidaEn(1);
        const i = comando(u, { tipo: "color:rojo" });
        const partida = ruleta.run(null, i);
        for (let k = 0; k < 20 && i.editReply.mock.calls.length === 0; k++) await Promise.resolve();
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        expect(i.deferReply.mock.invocationCallOrder[0]).toBeLessThan(i.editReply.mock.invocationCallOrder[0]);
        expect(children(i.editReply.mock.calls[0][0]).find((c) => c.type === 12).items[0].media.url).toBe("attachment://ruleta.gif");
        expect(titulo(i.editReply.mock.calls[0][0])).toBe("🎡 Ruleta — Girando...");
        expect(panel(i.editReply.mock.calls[0][0]).cont.accent_color).toBe(0x5865f2);
        expect(filas(i.editReply.mock.calls[0][0])).toEqual([]);
        await jest.runAllTimersAsync();
        await partida;
        expect(i.editReply).toHaveBeenCalledTimes(2);
    });
});
