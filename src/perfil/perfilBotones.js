// Ayudas de los botones de /perfil (#1257): de qué página, secretos o filtro viene un botón de logros o
// rankings, y el nombre visible de una persona para el título de las pantallas.
function extraDeBoton(accion, parts) {
    if (accion === "logros") {
        return {
            page: Math.max(0, parseInt(parts[4], 10) || 0),
            secretos: parts[5] === "1",
            filtro: parts[6] && parts[6] !== "tab" ? parts[6] : "todos",
        };
    }
    if (accion === "rank") return { tipo: parts[4], page: Math.max(0, parseInt(parts[5], 10) || 0) };
    return {};
}

async function nombreDe(interaction, userId) {
    if (userId === interaction.user.id) return interaction.user.username;
    const member = interaction.guild?.members?.cache?.get(userId) || (await interaction.guild?.members?.fetch?.(userId).catch(() => null));
    return member?.user?.username || (await interaction.client?.users?.fetch?.(userId).catch(() => null))?.username || userId;
}

module.exports = { extraDeBoton, nombreDe };
