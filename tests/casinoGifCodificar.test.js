// Codificación común de los GIF de las mesas del casino: fotogramas, retardos y si va en bucle.
const { GifReader } = require("omggif");
const { codificarFrames } = require("../src/systems/casino/gif");

const paleta = { hex: [0, 0xffffff, 0xff0000, 0], transparente: 2 };
const frames = [{ delay: 100 }, { delay: 100 }, { delay: 200 }];
const pixeles = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0, 0, 0],
];
const codificar = (bucle) => {
    let i = 0;
    return codificarFrames({
        ancho: 4,
        alto: 2,
        maxBytes: 1024,
        paleta,
        mapear: (p) => p,
        frames,
        dibujar: () => Uint8Array.from(pixeles[i++]),
        bucle,
    });
};

test("codifica todos los fotogramas con sus retardos y el recorte de los intermedios", () => {
    const lector = new GifReader(codificar(false));
    expect(lector.width).toBe(4);
    expect(lector.height).toBe(2);
    expect(lector.numFrames()).toBe(3);
    expect([0, 1, 2].map((i) => lector.frameInfo(i).delay)).toEqual([10, 10, 20]);
    expect(lector.loopCount()).toBeNull();
});

test("con bucle deja el GIF repitiéndose sin parar", () => {
    expect(new GifReader(codificar(true)).loopCount()).toBe(0);
});
