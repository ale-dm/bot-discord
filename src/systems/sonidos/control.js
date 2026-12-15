// Quién puede parar los sonidos o cambiar su volumen general (#639, #831): un admin o quien esté en el canal de voz del bot.
const AVISO_VOLUMEN = "Para cambiar el volumen, entra en el canal de voz donde estoy.";

/** Función pura: true si es admin o si el miembro está en el canal del bot. `canalMiembro` y `canalBot` son ids. */
function puedeControlarVoz(admin, canalMiembro, canalBot) {
    return Boolean(admin) || Boolean(canalMiembro && canalBot && canalMiembro === canalBot);
}

module.exports = { puedeControlarVoz, AVISO_VOLUMEN };
