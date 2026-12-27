// Encola por jugador las tareas de una mesa (pulsaciones seguidas, dibujos asíncronos) para que no se pisen.
// Lo usan blackjack y la ruleta; se puede reutilizar en las demás mesas de casino.
const colas = new Map();

/** Ejecuta `tarea` después de lo que ya esté haciendo ese jugador. */
function encolar(userId, tarea) {
    const anterior = colas.get(userId) || Promise.resolve();
    const siguiente = anterior.then(tarea, tarea);
    const cola = siguiente.then(
        () => {},
        () => {},
    );
    colas.set(userId, cola);
    cola.then(() => {
        if (colas.get(userId) === cola) colas.delete(userId);
    });
    return siguiente;
}

module.exports = { encolar };
