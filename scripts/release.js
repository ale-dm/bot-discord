// 🏷️ Versiones y releases (#835). Cada PR `developer → main` es una release: este script propone la versión según los
// títulos de los commits desde el último tag, la aplica a package.json, comprueba que un PR a main la haya subido y escribe
// las notas de la Release. Lo usan `npm run release:*`, el check del CI y `.github/workflows/release.yml`.
//
//   node scripts/release.js proponer [ref]     versión actual, último tag, commits y versión que toca
//   node scripts/release.js aplicar [version]  sube package.json y package-lock.json (por defecto, la propuesta)
//   node scripts/release.js notas <version>    notas de la Release en Markdown
//   node scripts/release.js verificar          falla si la versión de package.json no supera al último tag
//   node scripts/release.js titulo             título de la Release, del mensaje de merge en HEAD_MESSAGE
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const REPO = "ale-dm/bot-discord";
const RAIZ = path.join(__dirname, "..");
const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)$/;

/** «v1.2.3» o «1.2.3» → [1, 2, 3]; null si no es una versión. */
function leerVersion(texto) {
    const m = SEMVER.exec(String(texto).trim());
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** Negativo, 0 o positivo, como `Array.sort`: ordena versiones por MAJOR, MINOR y PATCH. */
function comparar(a, b) {
    const [x, y] = [leerVersion(a), leerVersion(b)];
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
}

/** El mayor de los tags `vX.Y.Z` de una lista, o null si no hay ninguno. */
const ultimoTag = (tags) =>
    tags
        .filter((t) => leerVersion(t))
        .sort(comparar)
        .at(-1) ?? null;

/** El tipo de un título de commit (`feat`, `fix`…) y si avisa de un cambio que rompe cosas (`feat!:` o BREAKING CHANGE). */
function tipoDe(titulo) {
    const m = /^(\w+)(?:\([^)]*\))?(!)?:/.exec(titulo);
    return { tipo: m ? m[1].toLowerCase() : "otro", rompe: Boolean(m?.[2]) || /BREAKING CHANGE/.test(titulo) };
}

/**
 * Por qué una migración parece destructiva (borra, vacía o renombra datos sin copia), o null si no lo parece. Una migración que
 * reconstruye una tabla con seguridad se marca con `// release: compatible` y no cuenta.
 */
function migracionDestructiva(sql) {
    if (/release:\s*compatible/i.test(sql)) return null;
    if (/\bDROP\s+(TABLE|COLUMN)\b/i.test(sql)) return "DROP TABLE o DROP COLUMN";
    if (/\bRENAME\b/i.test(sql)) return "RENAME";
    if (/\bDELETE\s+FROM\s+[\w"`.]+\s*(?:;|["'`)]|$)/im.test(sql)) return "DELETE FROM sin WHERE";
    return null;
}

/** `major` si algo rompe datos o configuración (un `!` o una migración destructiva), `minor` si hay un `feat`, `patch` si no. */
function nivelDe(titulos, destructivas = []) {
    if (!titulos.length && !destructivas.length) return null;
    const tipos = titulos.map(tipoDe);
    if (destructivas.length || tipos.some((t) => t.rompe)) return "major";
    return tipos.some((t) => t.tipo === "feat") ? "minor" : "patch";
}

/** La versión que sale de subir `nivel` a `actual`. */
function subir(actual, nivel) {
    const [major, minor, patch] = leerVersion(actual);
    if (nivel === "major") return `${major + 1}.0.0`;
    return nivel === "minor" ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
}

/** La versión que toca: el último tag subido el nivel que piden los commits, o null si no hay commits nuevos. */
function siguienteVersion(ultimo, titulos, destructivas = []) {
    const nivel = nivelDe(titulos, destructivas);
    return nivel ? { nivel, version: subir(ultimo ?? "0.0.0", nivel) } : null;
}

/** Los títulos repartidos para las notas: novedades (`feat`), arreglos (`fix`) y el resto como mantenimiento. */
function agrupar(titulos) {
    const grupos = { novedades: [], arreglos: [], mantenimiento: [] };
    for (const titulo of titulos) {
        const { tipo } = tipoDe(titulo);
        grupos[tipo === "feat" ? "novedades" : tipo === "fix" ? "arreglos" : "mantenimiento"].push(titulo);
    }
    return grupos;
}

/** Las notas de la Release en Markdown, con el enlace a la comparación con la versión anterior. */
function notas({ titulos, version, anterior = null, repo = REPO }) {
    const { novedades, arreglos, mantenimiento } = agrupar(titulos);
    const seccion = (nombre, lista) => (lista.length ? [`## ${nombre}`, ...lista.map((t) => `- ${t}`), ""] : []);
    const lineas = [
        ...seccion("✨ Novedades", novedades),
        ...seccion("🐛 Arreglos", arreglos),
        ...seccion("🧹 Mantenimiento", mantenimiento),
    ];
    if (anterior) lineas.push(`**Cambios completos:** https://github.com/${repo}/compare/${anterior}...v${version}`);
    return `${lineas.join("\n").trim()}\n`;
}

/** El título de la Release: el del PR que se mergea (en un merge commit va tras la primera línea, que es «Merge pull request…»). */
function tituloDeMerge(mensaje = "") {
    const lineas = String(mensaje)
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    if (!lineas.length) return "";
    return /^Merge pull request/i.test(lineas[0]) ? (lineas[1] ?? "") : lineas[0];
}

/** ¿La versión de package.json supera al último tag? Es lo que se le exige a un PR a main. */
function verificarVersion(version, tags) {
    if (!leerVersion(version)) return { ok: false, motivo: `La versión «${version}» de package.json no es MAJOR.MINOR.PATCH.` };
    const ultimo = ultimoTag(tags);
    if (!ultimo || comparar(version, ultimo) > 0) return { ok: true, ultimo };
    return {
        ok: false,
        ultimo,
        motivo: `package.json dice ${version} y el último tag es ${ultimo}: sube la versión con «npm run release:aplicar» en un PR chore/release-vX.Y.Z a developer.`,
    };
}

const git = (...args) => execFileSync("git", args, { cwd: RAIZ, encoding: "utf8" }).trim();
const tagsDelRepo = () => git("tag", "-l", "v*").split("\n").filter(Boolean);
const titulosDesde = (tag, ref) =>
    git("log", "--no-merges", "--format=%s", tag ? `${tag}..${ref}` : ref)
        .split("\n")
        .filter(Boolean);
const leerJson = (fichero) => JSON.parse(fs.readFileSync(path.join(RAIZ, fichero), "utf8"));

/** Escribe la versión en package.json y en package-lock.json (la raíz y el paquete «»). */
function escribirVersion(version) {
    for (const fichero of ["package.json", "package-lock.json"]) {
        const ruta = path.join(RAIZ, fichero);
        if (!fs.existsSync(ruta)) continue;
        const json = JSON.parse(fs.readFileSync(ruta, "utf8"));
        json.version = version;
        if (json.packages?.[""]) json.packages[""].version = version;
        fs.writeFileSync(ruta, `${JSON.stringify(json, null, 2)}\n`);
    }
}

/** Las migraciones añadidas desde el último tag que parecen destructivas: [{ archivo, motivo }]. */
function migracionesDestructivas(tag, ref) {
    if (!tag) return [];
    const nuevas = git("diff", "--name-only", "--diff-filter=A", tag, ref, "--", "src/core/migrations").split("\n").filter(Boolean);
    return nuevas.map((archivo) => ({ archivo, motivo: migracionDestructiva(git("show", `${ref}:${archivo}`)) })).filter((m) => m.motivo);
}

/** Lo que propone el script: el último tag, los commits y las migraciones destructivas desde él, y la versión que toca. */
function proponer(ref = "HEAD") {
    const ultimo = ultimoTag(tagsDelRepo());
    const titulos = titulosDesde(ultimo, ref);
    const destructivas = migracionesDestructivas(ultimo, ref);
    return {
        actual: leerJson("package.json").version,
        ultimo,
        commits: titulos.length,
        titulos,
        destructivas,
        siguiente: siguienteVersion(ultimo, titulos, destructivas),
    };
}

const comandos = {
    proponer([ref]) {
        const p = proponer(ref);
        console.log(`package.json: ${p.actual}\núltimo tag:   ${p.ultimo ?? "ninguno"}\ncommits desde: ${p.commits}`);
        for (const m of p.destructivas) console.log(`⚠️  migración destructiva: ${m.archivo} (${m.motivo}); sube MAJOR`);
        console.log(
            p.siguiente ? `toca:          ${p.siguiente.version} (${p.siguiente.nivel})` : "toca:          nada, no hay commits nuevos",
        );
    },
    aplicar([version]) {
        const nueva = version ?? proponer().siguiente?.version;
        if (!nueva || !leerVersion(nueva))
            throw new Error("No hay versión que aplicar: pasa una, por ejemplo «npm run release:aplicar -- 1.11.0».");
        escribirVersion(nueva);
        console.log(`Versión ${nueva} escrita en package.json y package-lock.json.`);
    },
    notas([version, ref = "HEAD"]) {
        if (!leerVersion(version ?? "")) throw new Error("Uso: node scripts/release.js notas <MAJOR.MINOR.PATCH>");
        const anterior = ultimoTag(tagsDelRepo());
        process.stdout.write(notas({ titulos: titulosDesde(anterior, ref), version, anterior }));
    },
    verificar() {
        const r = verificarVersion(leerJson("package.json").version, tagsDelRepo());
        if (!r.ok) throw new Error(r.motivo);
        console.log(`Versión ${leerJson("package.json").version} por encima de ${r.ultimo ?? "ningún tag"}.`);
    },
    titulo() {
        console.log(tituloDeMerge(process.env.HEAD_MESSAGE));
    },
};

function main(argv) {
    const [orden, ...resto] = argv;
    if (!comandos[orden]) throw new Error(`Uso: node scripts/release.js <${Object.keys(comandos).join("|")}>`);
    comandos[orden](resto);
}

if (require.main === module) {
    try {
        main(process.argv.slice(2));
    } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
    }
}

module.exports = {
    migracionDestructiva,
    leerVersion,
    comparar,
    ultimoTag,
    tipoDe,
    nivelDe,
    subir,
    siguienteVersion,
    agrupar,
    notas,
    tituloDeMerge,
    verificarVersion,
};
