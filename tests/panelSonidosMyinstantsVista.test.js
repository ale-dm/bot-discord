// 🔎 Vista de MyInstants en V2 (#859): estructura, paginación, título, ids y límites.
const { ButtonStyle } = require("discord.js");
const { pantallaResultados, modalBuscar } = require("../src/panelSonidos/myinstants");
const { COLOR_NARANJA } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const resultados = (n) => Array.from({ length: n }, (_, i) => ({ nombre: `Sonido ${String(i).padStart(2, "0")}`, archivo: `s${i}.mp3` }));
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const filas = (payload) => hijos(payload).filter((c) => c.type === 1);
const botonesDe = (fila) => fila.components.filter((c) => c.type === 2);
const todosLosBotones = (payload) => filas(payload).flatMap(botonesDe);
const ids = (payload) => todosLosBotones(payload).map((b) => b.custom_id);

describe("vista de MyInstants (#859)", () => {
    test("es V2, sin content ni embeds, con acento naranja y 20 resultados en 4 filas", () => {
        const p = pantallaResultados(resultados(20), { consulta: "risa", quien: "Ale" });
        expect(p.flags).toBe(FLAG_V2);
        expect(p.allowedMentions).toEqual(SIN_MENCIONES);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(json(p).components[0]).toMatchObject({ type: 17, accent_color: COLOR_NARANJA });
        expect(textos(p)[0].split("\n")[0]).toBe("🔎 MyInstants · «risa» · busca Ale");
        expect(textos(p)[0]).toContain("Pulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐.");
        expect(hijos(p).map((c) => c.type)).toEqual([10, 14, 1, 1, 1, 1, 14, 1]);
        expect(filas(p)).toHaveLength(5);
        expect(
            filas(p)
                .slice(0, 4)
                .every((f) => botonesDe(f).length === 5),
        ).toBe(true);
        expect(todosLosBotones(p)).toHaveLength(25);
        expect(ids(p).filter((id) => id.startsWith("snd_mi_p|"))).toHaveLength(20);
        expect(ids(p).some((id) => id.startsWith("snd_mi_pag|"))).toBe(false);
    });

    test("la fila de controles reutiliza snd_parar y tiene volver, buscar, populares y guardar", () => {
        const p = pantallaResultados(resultados(1), {});
        const controles = filas(p).at(-1);
        const botones = botonesDe(controles);
        expect(botones.map((b) => [b.custom_id, b.label, b.style])).toEqual([
            ["snd_mi_volver", "↩️ Volver", ButtonStyle.Primary],
            ["snd_mi_buscar", "🔎 Buscar", ButtonStyle.Secondary],
            ["snd_mi_pop", "🔥 Populares", ButtonStyle.Secondary],
            ["snd_mi_guardar", "⭐ Guardar último", ButtonStyle.Secondary],
            ["snd_parar", "⏹️ Parar", ButtonStyle.Secondary],
        ]);
    });

    test("con más de 20 resultados muestra 19 y el último hueco es Página N ▸, cíclico", () => {
        const primera = pantallaResultados(resultados(21), {});
        expect(filas(primera)).toHaveLength(5);
        expect(filas(primera).slice(0, 4).flatMap(botonesDe)).toHaveLength(20);
        expect(ids(primera).filter((id) => id.startsWith("snd_mi_p|"))).toHaveLength(19);
        expect(ids(primera)).toContain("snd_mi_pag|1");
        expect(todosLosBotones(primera).find((b) => b.custom_id === "snd_mi_pag|1").label).toBe("Página 1 ▸");
        const segunda = pantallaResultados(resultados(21), { pagina: 1 });
        expect(ids(segunda).filter((id) => id.startsWith("snd_mi_p|"))).toContain("snd_mi_p|s20.mp3");
        expect(ids(segunda)).toContain("snd_mi_pag|0");
        expect(todosLosBotones(segunda).find((b) => b.custom_id === "snd_mi_pag|0").label).toBe("Página 2 ▸");
    });

    test("sin resultados lo dice, lleva un solo separador y deja los controles", () => {
        const p = pantallaResultados([], { consulta: "nada", quien: "Ana" });
        expect(textos(p)[0]).toContain("🔎 MyInstants · «nada» · busca Ana");
        expect(textos(p)[0]).toContain("No hay ningún sonido. Prueba con 🔎 Buscar.");
        expect(hijos(p).map((c) => c.type)).toEqual([10, 14, 1]);
        expect(filas(p)).toHaveLength(1);
        expect(ids(p)).toEqual(["snd_mi_volver", "snd_mi_buscar", "snd_mi_pop", "snd_mi_guardar", "snd_parar"]);
        expect(contarLimites(p).componentes).toBe(9);
    });

    test("el título escapa markdown, quita menciones y recorta a 256", () => {
        const p = pantallaResultados([], {
            consulta: `@everyone *risa* ${"a".repeat(300)}`,
            quien: `<@123> ${"b".repeat(300)}`,
        });
        const linea = textos(p)[0].split("\n")[0];
        expect(linea.length).toBeLessThanOrEqual(256);
        expect(linea).not.toContain("@everyone");
        expect(linea).not.toContain("<@123>");
        expect(linea).toContain("\\*risa\\*");
        expect(pantallaResultados([], {}).components[0].toJSON().components[0].content).toContain("«populares»");
    });

    test("los ids son únicos y de 100 caracteres o menos", () => {
        const p = pantallaResultados(resultados(30), {});
        const todos = ids(p);
        expect(new Set(todos).size).toBe(todos.length);
        expect(todos.every((id) => id.length <= 100)).toBe(true);
    });

    test("los botones de resultado recortan la etiqueta a 80", () => {
        const nombre = "Nombre muy largo ".repeat(10);
        const p = pantallaResultados([{ nombre, archivo: "x.mp3" }], {});
        const boton = todosLosBotones(p).find((b) => b.custom_id === "snd_mi_p|x.mp3");
        expect(boton.label).toHaveLength(80);
        expect(boton.label.endsWith("…")).toBe(true);
    });

    test("el resultado que suena sale en azul y los demás en gris, sin cambiar etiquetas ni distribución", () => {
        const p = pantallaResultados(resultados(20), { marcados: new Set(["mi:s5.mp3"]) });
        const botones = todosLosBotones(p);
        expect(botones).toHaveLength(25);
        expect(botones.find((b) => b.custom_id === "snd_mi_p|s5.mp3").style).toBe(ButtonStyle.Primary);
        const resultadosPrimarios = botones.filter((b) => b.custom_id.startsWith("snd_mi_p|") && b.style === ButtonStyle.Primary);
        expect(resultadosPrimarios.map((b) => b.custom_id)).toEqual(["snd_mi_p|s5.mp3"]);
        expect(botones.find((b) => b.custom_id === "snd_mi_p|s5.mp3").label).toBe("🔊 Sonido 05");
        expect(botones.find((b) => b.custom_id === "snd_mi_p|s0.mp3").style).toBe(ButtonStyle.Secondary);
        expect(filas(p)).toHaveLength(5);
        expect(hijos(p).map((c) => c.type)).toEqual([10, 14, 1, 1, 1, 1, 14, 1]);
        expect(contarLimites(p).componentes).toBe(34);
    });

    test("varios resultados sonando a la vez salen marcados en azul", () => {
        const p = pantallaResultados(resultados(20), { marcados: new Set(["mi:s1.mp3", "mi:s19.mp3", "mi:otro.mp3"]) });
        const botones = todosLosBotones(p);
        expect(botones.find((b) => b.custom_id === "snd_mi_p|s1.mp3").style).toBe(ButtonStyle.Primary);
        expect(botones.find((b) => b.custom_id === "snd_mi_p|s19.mp3").style).toBe(ButtonStyle.Primary);
        expect(botones.find((b) => b.custom_id === "snd_mi_p|s2.mp3").style).toBe(ButtonStyle.Secondary);
    });

    test("la cabecera enseña Sonando ahora con quién lo lanzó", () => {
        const activos = [{ nombre: "Bruh", quien: "Ana" }];
        const p = pantallaResultados(resultados(20), { activos });
        const cabecera = textos(p)[0];
        expect(cabecera).toContain("🔎 MyInstants · «populares» · busca alguien");
        expect(cabecera).toContain("**Sonando ahora**\n**Bruh** · Ana");
        expect(cabecera).toContain("Pulsa uno y suena en el canal. No se guarda nada salvo que pulses ⭐.");
        expect(hijos(p).map((c) => c.type)).toEqual([10, 14, 1, 1, 1, 1, 14, 1]);
        expect(contarLimites(p).componentes).toBe(34);
    });

    test("Sonando ahora muestra como mucho 3 líneas y suma y N más", () => {
        const activos = [
            { nombre: "Uno", quien: "Ana" },
            { nombre: "Dos", quien: "Bea" },
            { nombre: "Tres", quien: "Caro" },
            { nombre: "Cuatro", quien: "Dani" },
            { nombre: "Cinco", quien: "Eva" },
        ];
        const cabecera = textos(pantallaResultados(resultados(1), { activos }))[0];
        expect(cabecera).toContain("**Uno** · Ana\n**Dos** · Bea\n**Tres** · Caro\ny 2 más");
        expect(cabecera).not.toContain("Cuatro");
        expect(cabecera).not.toContain("Cinco");
    });

    test("Sonando ahora escapa markdown y menciones de nombres y autores", () => {
        const activos = [{ nombre: "@everyone *risa*", quien: "<@123> **Ana**" }];
        const cabecera = textos(pantallaResultados(resultados(1), { activos }))[0];
        expect(cabecera).not.toContain("@everyone");
        expect(cabecera).not.toContain("<@123>");
        expect(cabecera).toContain("\\*risa\\*");
        expect(cabecera).toContain("\\*\\*Ana\\*\\*");
    });

    test("peor caso: 20 resultados ocupan exactamente 34 componentes y caben en 4.000 caracteres", () => {
        const largos = Array.from({ length: 20 }, (_, i) => ({ nombre: `${i} ${"x".repeat(100)}`, archivo: `archivo-${i}.mp3` }));
        const p = pantallaResultados(largos, { consulta: "a".repeat(40), quien: "b".repeat(100) });
        const cuenta = contarLimites(p);
        expect(cuenta.componentes).toBe(34);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });

    test("el modal de búsqueda tiene el id snd_modal_mi, un campo de 40 y el título pedido", () => {
        const m = modalBuscar().toJSON();
        expect(m.custom_id).toBe("snd_modal_mi");
        expect(m.title).toBe("🔎 Buscar en MyInstants");
        const serializado = JSON.stringify(m);
        expect(serializado).toContain('"custom_id":"consulta"');
        expect(serializado).toContain('"max_length":40');
    });
});
