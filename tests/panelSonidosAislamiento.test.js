// 🚧 El panel nuevo de sonidos no puede importar los paneles clásicos ni su registro (#857).
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..", "src", "panelSonidos");
const SRC = path.join(__dirname, "..", "src");

function archivos(dir) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
        const ruta = path.join(dir, entrada.name);
        if (entrada.isDirectory()) return archivos(ruta);
        return entrada.name.endsWith(".js") ? [ruta] : [];
    });
}

function esProhibido(desde, peticion) {
    if (!peticion.startsWith(".")) return false;
    const destino = path.resolve(path.dirname(desde), peticion);
    const rel = path.relative(SRC, destino).replace(/\\/g, "/");
    return (
        rel.startsWith("paneles/sonido") ||
        rel === "commands/voz/sonidos" ||
        rel === "commands/voz/sonidos.js" ||
        rel === "systems/sonidos/panelesVivos" ||
        rel === "systems/sonidos/panelesVivos.js"
    );
}

describe("aislamiento de src/panelSonidos (#857)", () => {
    test("la carpeta tiene ficheros que revisar", () => {
        expect(archivos(RAIZ).length).toBeGreaterThan(0);
    });

    test("ningún require apunta a los paneles clásicos, al comando /sonidos ni a panelesVivos", () => {
        const malos = [];
        for (const archivo of archivos(RAIZ)) {
            const contenido = fs.readFileSync(archivo, "utf8");
            for (const [, peticion] of contenido.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)) {
                if (esProhibido(archivo, peticion)) malos.push(`${path.relative(RAIZ, archivo)} -> ${peticion}`);
            }
        }
        expect(malos).toEqual([]);
    });

    test("ningún fichero menciona la tabla sonido_paneles", () => {
        const malos = archivos(RAIZ).filter((archivo) => fs.readFileSync(archivo, "utf8").includes("sonido_paneles"));
        expect(malos.map((archivo) => path.relative(RAIZ, archivo))).toEqual([]);
    });
});
