// Ayudas comunes de las imágenes de /perfil (#1214): miembro, avatar, enteros y límite de animación.
const { LIMITE_ANIMACION_MS, miembroDe, urlAvatar, entero, enteroPositivo } = require("../src/paneles/perfil/imagenBase");

describe("ayudas comunes de imagen de /perfil", () => {
    test("entero admite negativos (patrimonio) y enteroPositivo los recorta a 0 (recuentos)", () => {
        expect(entero(-500)).toBe(-500);
        expect(entero("12.9")).toBe(12);
        expect(entero("no")).toBe(0);
        expect(enteroPositivo(-500)).toBe(0);
        expect(enteroPositivo("12.9")).toBe(12);
        expect(enteroPositivo(Infinity)).toBe(0);
    });

    test("urlAvatar pide el avatar en PNG al tamaño indicado y devuelve null sin miembro", () => {
        const member = { user: { displayAvatarURL: jest.fn(() => "https://cdn.test/avatar.png") } };
        expect(urlAvatar(member)).toBe("https://cdn.test/avatar.png");
        expect(member.user.displayAvatarURL).toHaveBeenCalledWith({ size: 128, extension: "png" });
        urlAvatar(member, 256);
        expect(member.user.displayAvatarURL).toHaveBeenLastCalledWith({ size: 256, extension: "png" });
        expect(urlAvatar(null)).toBeNull();
    });

    test("miembroDe busca en el servidor y si no está y es quien pulsa usa su miembro", async () => {
        const encontrado = { id: "u1" };
        const guild = { members: { cache: { get: () => encontrado }, fetch: jest.fn() } };
        expect(await miembroDe({ guild, user: { id: "u1" } }, "u1")).toBe(encontrado);

        const vacio = { members: { cache: { get: () => undefined }, fetch: jest.fn(async () => null) } };
        const miembro = { id: "u2" };
        expect(await miembroDe({ guild: vacio, user: { id: "u2" }, member: miembro }, "u2")).toBe(miembro);
        expect(await miembroDe({ guild: vacio, user: { id: "u3" } }, "u2")).toBeNull();
        expect(await miembroDe(null, "u2")).toBeNull();
    });

    test("el límite de animación es de 2 segundos", () => {
        expect(LIMITE_ANIMACION_MS).toBe(2000);
    });
});
