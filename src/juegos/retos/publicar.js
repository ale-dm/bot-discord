// Publica un reto en el canal: edita el mensaje de origen con `previo`, manda el mensaje público del reto (con su
// mención opcional) y guarda su id para poder repintarlo después. Lo comparten publicar y el botón de revancha.
const { publico } = require("../../discord/respuestas");
const { edicionV2 } = require("../../paneles/v2Comun");
const retos = require("../../systems/retos");
const paneles = require("../../paneles/retos");

async function publicarReto(i, reto, { previo, mencion = null, usuarios = [] }) {
    await i.update(edicionV2(previo));
    const mensaje = await i.followUp(
        publico({
            ...paneles.mensajeReto(reto, { mencion }),
            allowedMentions: { parse: [], users: usuarios },
        }),
    );
    if (mensaje?.id) retos.guardarMensaje(reto.id, mensaje.channelId || i.channelId, mensaje.id);
}

module.exports = { publicarReto };
