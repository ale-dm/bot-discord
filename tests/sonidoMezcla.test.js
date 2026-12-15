// 🎚️ La mezcla de sonidos (#743), sin Discord ni ffmpeg: fuentes de mentira con muestras constantes.
const { Mezcla, BYTES_TRAMA, TRAMAS_DE_CORTESIA } = require("../src/systems/sonidos/mezcla");

/** Una fuente con `tramas` tramas en las que todas las muestras valen `valor`. */
function fuente(valor, tramas = 1) {
    let quedan = tramas;
    const trama = Buffer.alloc(BYTES_TRAMA);
    for (let i = 0; i < BYTES_TRAMA; i += 2) trama.writeInt16LE(valor, i);
    return {
        iniciar: jest.fn(),
        leer: () => (quedan-- > 0 ? trama : null),
        agotada: () => quedan <= 0,
        error: () => null,
        destruir: jest.fn(),
    };
}
const voz = (f, volumen = 1) => ({ fuente: f, volumen, sonando: jest.fn(), acabada: jest.fn() });
const nueva = () => new Mezcla({ alVaciar: jest.fn(), codificador: { codificar: (p) => p } });

describe("mezcla de sonidos (#743)", () => {
    test("suma las voces que suenan a la vez, con el volumen de cada una", () => {
        const m = nueva();
        m.anadir(voz(fuente(1000, 2)));
        m.anadir(voz(fuente(200, 2), 1.5));
        expect(m.siguienteTrama().readInt16LE(0)).toBe(1300);
    });

    test("el volumen general multiplica a todas las voces y se cambia en vivo (#755)", () => {
        const m = nueva();
        m.anadir(voz(fuente(1000, 3)));
        m.fijarVolumenGeneral(0.5);
        expect(m.siguienteTrama().readInt16LE(0)).toBe(500);
        m.fijarVolumenGeneral(2);
        expect(m.siguienteTrama().readInt16LE(0)).toBe(2000);
        m.fijarVolumenGeneral(NaN);
        expect(m.volumenGeneral).toBe(1);
    });

    test("la suma se recorta a 16 bits, sin dar la vuelta", () => {
        const m = nueva();
        m.anadir(voz(fuente(30000, 2)));
        m.anadir(voz(fuente(30000, 2)));
        expect(m.siguienteTrama().readInt16LE(0)).toBe(32767);
    });

    test("cada voz avisa al empezar a oírse y al acabar, y las demás siguen", () => {
        const m = nueva();
        const corta = voz(fuente(1, 1));
        const larga = voz(fuente(1, 3));
        m.anadir(corta);
        m.anadir(larga);
        m.siguienteTrama();
        expect(corta.sonando).toHaveBeenCalled();
        expect(corta.acabada).toHaveBeenCalledWith(null);
        expect(larga.acabada).not.toHaveBeenCalled();
        expect(m.voces.size).toBe(1);
    });

    test("tras un rato sin voces avisa para cerrar, salvo que llegue otra", async () => {
        const m = nueva();
        for (let i = 0; i < TRAMAS_DE_CORTESIA; i++) m.siguienteTrama();
        await new Promise((r) => setImmediate(r));
        expect(m.alVaciar).toHaveBeenCalledTimes(1);

        const otra = nueva();
        for (let i = 0; i < TRAMAS_DE_CORTESIA; i++) otra.siguienteTrama();
        otra.anadir(voz(fuente(1, 5)));
        await new Promise((r) => setImmediate(r));
        expect(otra.alVaciar).not.toHaveBeenCalled();
    });
});
