// 📸 Muestras de las propuestas del Duende en Components V2 (#1315): HTML autocontenido por pantalla y estado, sacado
// de los payloads reales de los paneles con datos inventados (BD en memoria, sin Discord). Uso:
//   node scripts/muestra-duende-economia.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const { prepararOutDir } = require("./muestrasComun");

const outDir = prepararOutDir(process.argv[2], "muestra-duende-economia.js");
fs.mkdirSync(outDir, { recursive: true });
process.env.DB_PATH = ":memory:";
process.env.LOG_DIR = path.join(outDir, "logs");
process.env.DATA_DIR = path.join(outDir, "data");
process.env.LOG_CONSOLE_LEVEL = "off";
process.env.LOG_LEVEL = "error";
fs.mkdirSync(process.env.LOG_DIR, { recursive: true });
fs.mkdirSync(process.env.DATA_DIR, { recursive: true });

const { htmlDe } = require("./muestra-perfil-paneles");
const db = require("../src/core/db");
const { mensajePropuesta, mensajeCerrada, mensajePrestamo } = require("../src/paneles/duendeEconomia");

const ANA = "muestra-ana";
const AHORA = 1_800_000_000_000;

function main() {
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte) VALUES (?, ?, ?, ?, 'abierto', 'laliga')",
    ).run("muestra-partido", "Betis", "Sevilla", new Date(AHORA + 2 * 24 * 3600 * 1000).toISOString());

    const pantallas = [
        [
            "01-propuesta-prestamo",
            "Duende · Propuesta de préstamo",
            () => mensajePropuesta({ tipo: "prestamo", userId: ANA, cantidad: 500 }, AHORA),
        ],
        [
            "02-propuesta-ppt",
            "Duende · Propuesta de piedra, papel o tijera",
            () => mensajePropuesta({ tipo: "ppt", userId: ANA, cantidad: 200 }, AHORA),
        ],
        [
            "03-propuesta-partido",
            "Duende · Propuesta de apuesta a un partido",
            () => mensajePropuesta({ tipo: "partido", userId: ANA, cantidad: 150, matchId: "muestra-partido", eleccion: "home" }, AHORA),
        ],
        ["04-propuesta-rechazada", "Duende · Propuesta rechazada", () => mensajeCerrada({ userId: ANA }, "no")],
        ["05-propuesta-caducada", "Duende · Propuesta caducada", () => mensajeCerrada({ userId: ANA }, "caducada")],
        [
            "06-prestamo-aceptado",
            "Duende · Préstamo aceptado",
            () => mensajePrestamo({ userId: ANA, cantidad: 500, total: 550, vence_en: AHORA + 7 * 24 * 3600 * 1000 }),
        ],
    ];

    for (const [archivo, nombre, construir] of pantallas) {
        const payload = construir();
        fs.writeFileSync(path.join(outDir, `${archivo}.html`), htmlDe(payload, nombre), "utf8");
        console.log(`${archivo}.html`);
    }
    console.log(`Guardadas en ${outDir}`);
}

main();
