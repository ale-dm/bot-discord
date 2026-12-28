// Cobro de varios premios sin que el fallo de uno impida intentar los demás (se registra y se sigue).
function intentarCobrar(items, cobrar, describir, log) {
    for (const item of items) {
        try {
            cobrar(item);
        } catch (e) {
            log.warn(`No se pudo cobrar ${describir(item)}: ${e.message}`);
        }
    }
}

module.exports = { intentarCobrar };
