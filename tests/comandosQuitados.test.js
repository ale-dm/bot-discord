// Comandos que la épica #1076 quitó de Discord: ningún texto del bot (/ayuda, DM, anuncios, panel de admin, el Duende)
// debe seguir nombrándolos. Las tareas siguientes de la épica solo tienen que añadir a QUITADOS el nombre que quiten
// (#1072: presentacion, cumpleaños, favoritos; #1073: pase, invitaciones).
const fs = require("fs");
const path = require("path");

const QUITADOS = ["avisos", "presentacion", "cumpleaños", "favoritos", "pase", "invitaciones"];

/** Saca los textos de los literales de cadena (sin comentarios ni código) de un fichero JS. */
function literalesDeCodigo(codigo) {
    const salida = [];
    let i = 0;
    let anterior = "";
    const esInicioDeRegex = (p) => !p || "=(:,[!&|?{};".includes(p) || /return|case|typeof/.test(p);
    while (i < codigo.length) {
        const c = codigo[i];
        const siguiente = codigo[i + 1];
        if (c === "/" && siguiente === "/") {
            while (i < codigo.length && codigo[i] !== "\n") i++;
            continue;
        }
        if (c === "/" && siguiente === "*") {
            i += 2;
            while (i < codigo.length && !(codigo[i] === "*" && codigo[i + 1] === "/")) i++;
            i += 2;
            continue;
        }
        if (c === "/" && esInicioDeRegex(anterior)) {
            i++;
            let enClase = false;
            while (i < codigo.length) {
                if (codigo[i] === "\\") i += 2;
                else if (codigo[i] === "[") {
                    enClase = true;
                    i++;
                } else if (codigo[i] === "]") {
                    enClase = false;
                    i++;
                } else if (codigo[i] === "/" && !enClase) {
                    i++;
                    break;
                } else i++;
            }
            while (/[a-z]/i.test(codigo[i] || "")) i++;
            anterior = "/";
            continue;
        }
        if (c === '"' || c === "'" || c === "`") {
            const comilla = c;
            let j = i + 1;
            let contenido = "";
            while (j < codigo.length) {
                if (codigo[j] === "\\") {
                    contenido += codigo[j] + (codigo[j + 1] || "");
                    j += 2;
                    continue;
                }
                if (codigo[j] === comilla) {
                    j++;
                    break;
                }
                contenido += codigo[j];
                j++;
            }
            salida.push(contenido);
            i = j;
            anterior = comilla;
            continue;
        }
        if (!/\s/.test(c)) anterior = c;
        i++;
    }
    return salida;
}

function ficherosJs(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) return ficherosJs(p);
        return e.name.endsWith(".js") ? [p] : [];
    });
}

test("el detector encuentra los textos y no los comentarios", () => {
    const codigo = `// nada de /avisos aquí\nconst a = "en /avisos → Mis ajustes"; /* /avisos */ const r = /['"]/g; const b = 'sin';`;
    expect(literalesDeCodigo(codigo)).toEqual(["en /avisos → Mis ajustes", "sin"]);
});

test("ningún texto del bot nombra los comandos quitados de la épica #1076", () => {
    const raiz = path.join(__dirname, "../src");
    const errores = [];
    for (const archivo of ficherosJs(raiz)) {
        const codigo = fs.readFileSync(archivo, "utf8");
        for (const literal of literalesDeCodigo(codigo)) {
            for (const nombre of QUITADOS) {
                // Una mención al comando (/avisos) no es una ruta de require (../paneles/avisos).
                const patron = new RegExp(`(^|[^A-Za-z0-9._-])/${nombre}(?![A-Za-z0-9_ÁÉÍÓÚÜÑáéíóúüñ])`);
                if (patron.test(literal)) {
                    errores.push({ archivo: path.relative(raiz, archivo), nombre, texto: literal.slice(0, 160) });
                }
            }
        }
    }
    expect(errores).toEqual([]);
});
