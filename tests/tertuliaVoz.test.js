// Tertulia de la conversación en directo (#16, #971): la opción del formulario del panel /voz, que no se combina
// con «con», y que las instrucciones dicen que hablan varias personas a la vez (y no que se identifica a cada una
// por turnos). El audio real no se prueba aquí: lo cubren los tests del mezclador y hay que probarlo en Discord.
const liveVoz = require("../src/services/duende/liveVoz");
const { modalConversacion } = require("../src/paneles/voz/conversacion");

test("el formulario tiene la opción tertulia, opcional y sin combinar con «con»", () => {
    const modal = modalConversacion().toJSON();
    const tertulia = modal.components.map((c) => c.component).find((c) => c.custom_id === "tertulia");
    expect(tertulia).toBeDefined();
    expect(tertulia.options.map((o) => o.value)).toEqual(["no", "si"]);
    const con = modal.components.map((c) => c.component).find((c) => c.custom_id === "con");
    expect(con.min_values).toBe(0);
    expect(con.max_values).toBe(1);
});

test("la tertulia no se combina con «con»: se rechaza antes de conectar nada", async () => {
    const r = await liveVoz.empezarConversacion({ guildId: "g-tertulia" }, { tertulia: true, soloEscuchaA: "u1" });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/no se puede combinar/);
});

test("con tertulia las instrucciones dicen que hablan varias personas a la vez, sin identificarlas por turno", () => {
    const normal = liveVoz.construirInstruccionesSistema("canal-x");
    const tertulia = liveVoz.construirInstruccionesSistema("canal-x", { tertulia: true });
    expect(normal).toMatch(/antes de cada turno te diré quién es quien/);
    expect(tertulia).toMatch(/varias personas a la vez/);
    expect(tertulia).not.toMatch(/antes de cada turno te diré quién es quien/);
    expect(tertulia).toMatch(/consultar_perfil_persona/);
});
