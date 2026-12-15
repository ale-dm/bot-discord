// 🗂️ Registro propio del panel nuevo de sonidos (#857): un panel por canal, separado del registro clásico.
const db = require("../core/db");

const normalizarVista = ({ pagina = 0, categoria = "", orden = "nombre" } = {}) => ({
    pagina: Math.max(0, Math.trunc(Number(pagina) || 0)),
    categoria: String(categoria ?? ""),
    orden: String(orden || "nombre"),
});

const normalizarModo = ({ modo = "normal", consulta = "", quien = "", venceEn = 0 } = {}) => ({
    modo: modo === "myinstants" ? "myinstants" : "normal",
    consulta: String(consulta ?? ""),
    quien: String(quien ?? ""),
    venceEn: Number.isFinite(Number(venceEn)) ? Math.max(0, Math.trunc(Number(venceEn))) : 0,
});

/** Apunta el panel del canal. Al sustituir uno, la vista y el modo vuelven a los valores por defecto. */
function sustituir(guildId, canalId, mensajeId) {
    const id = String(canalId);
    const previo = db.prepare("SELECT mensajeId FROM panel_sonidos WHERE canalId = ?").get(id)?.mensajeId;
    db.prepare(
        `
        INSERT INTO panel_sonidos (guildId, canalId, mensajeId)
        VALUES (?, ?, ?)
        ON CONFLICT(canalId) DO UPDATE SET
            guildId = excluded.guildId,
            mensajeId = excluded.mensajeId,
            pagina = 0,
            categoria = '',
            orden = 'nombre',
            modo = 'normal',
            mi_consulta = '',
            mi_quien = '',
            vuelve_en = 0
    `,
    ).run(String(guildId), id, String(mensajeId));
    return previo;
}

const olvidar = (canalId) => db.prepare("DELETE FROM panel_sonidos WHERE canalId = ?").run(String(canalId));
const delCanal = (canalId) => db.prepare("SELECT * FROM panel_sonidos WHERE canalId = ?").get(String(canalId)) ?? null;
const delServidor = (guildId) => db.prepare("SELECT * FROM panel_sonidos WHERE guildId = ?").all(String(guildId));
const todos = () => db.prepare("SELECT * FROM panel_sonidos").all();
const porMensaje = (mensajeId) => db.prepare("SELECT * FROM panel_sonidos WHERE mensajeId = ?").get(String(mensajeId)) ?? null;

function guardarVista(canalId, vista) {
    const v = normalizarVista(vista);
    return (
        db
            .prepare("UPDATE panel_sonidos SET pagina = ?, categoria = ?, orden = ? WHERE canalId = ?")
            .run(v.pagina, v.categoria, v.orden, String(canalId)).changes > 0
    );
}

function guardarModo(canalId, datos) {
    const m = normalizarModo(datos);
    return (
        db
            .prepare("UPDATE panel_sonidos SET modo = ?, mi_consulta = ?, mi_quien = ?, vuelve_en = ? WHERE canalId = ?")
            .run(m.modo, m.consulta, m.quien, m.venceEn, String(canalId)).changes > 0
    );
}

module.exports = {
    sustituir,
    olvidar,
    delCanal,
    delServidor,
    todos,
    porMensaje,
    guardarVista,
    guardarModo,
};
