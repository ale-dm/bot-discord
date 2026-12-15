// ⚠️ Código clásico de /sonidos, fuera de src/commands para que no se cargue (#891). Temporal: se borra en #892.
// 🔊 /sonidos: el panel de sonidos del servidor (como el de Discord). Público: cualquiera pulsa un sonido y el bot lo toca.
// Los sonidos se suben y se borran desde /paneladmin → 🔊 Sonidos. Si el bot está en un canal por /conectar, suena ahí.
// Varios sonidos pueden sonar a la vez, sin cola ni espera entre pulsaciones (#743).
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const ajustes = require("../../systems/sonidos/ajustes");
const { pantallaSonidos, TODAS, PANEL_ANTIGUO } = require("../../paneles/sonidos");
const opciones = require("../../paneles/sonidosOpciones");
const { pantallaEntrada, pantallaEscuchar, vistaEscuchar, modalProponer, modalDecir } = require("../../paneles/sonidosExtras");
const sonidoPaneles = require("../../paneles/sonidoPaneles");
const importar = require("../../paneles/sonidosImportar");
const fuera = require("../../paneles/sonidosMyinstants");
const misFavoritos = require("../../paneles/sonidosFavoritos");
const { premiarSonido } = require("../../paneles/sonidoXp");
const frases = require("../../systems/sonidos/decir");
const vozAjustes = require("../../systems/duende/vozAjustes");
const propuestas = require("../../systems/sonidos/propuestas");
const ultimo = require("../../paneles/sonidoUltimo");
const entrada = require("../../systems/sonidos/entrada");
const { efimero } = require("../../discord/respuestas");
const { esAdmin, canalesVoz } = require("../../core/permisos");
const control = require("../../systems/sonidos/control");

const PAGINA = /^sonido_pagina_(\d+)(?:\|([^|]*)\|([^|]*))?$/;
const ENTRADA = /^sonido_entrada(?:_(?:p_\d+|select|quitar))?$/;
const OIR = /^sonido_oir(?:_(?:p_\d+|select))?$/;
const decirAntiguo = (interaction) => interaction.reply(efimero(PANEL_ANTIGUO));

/**
 * Pide un sonido en nombre de quien pulsó; suena junto a lo que ya esté sonando (#743). Si suena bien no se dice nada
 * (#638): solo hay mensaje, privado, si no se puede tocar.
 */
async function pedirSonido(interaction, sonido) {
    const acceso = ajustes.puedeUsar(sonido.id, interaction.member);
    if (!acceso.ok) return interaction.reply(efimero(`🔒 Ese sonido es solo para ${acceso.roles.map((r) => `<@&${r}>`).join(", ")}.`));

    await interaction.deferUpdate();
    const canal = interaction.member?.voice?.channel ?? null;
    let dejaDeSonar = null;
    // Se resuelve cuando el sonido termina: entonces se le quita la marca.
    const r = await sonidos.reproducir(interaction.guildId, canal, sonido, {
        userId: interaction.user.id,
        alEmpezar: () => {
            dejaDeSonar = ultimo.anunciar(interaction, sonido);
            premiarSonido(interaction, { autorId: sonido.creado_por });
        },
    });
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** 🗣️ Decir algo (#753): sin mensaje si suena bien; la frase sale en «Sonando ahora» como un sonido más. */
async function decirFrase(interaction) {
    // Con la vista en el id, el panel vuelve ya a la fila normal, para tener ⏹️ a mano.
    const [, pagina, categoria, orden] = interaction.customId.split("|");
    if (pagina === undefined) await interaction.deferUpdate();
    else await interaction.update(pantallaSonidos(interaction.guildId, Number(pagina), { categoria, orden }));
    const texto = interaction.fields.getTextInputValue("frase");
    const voz = interaction.fields.getStringSelectValues("voz")?.[0];
    const resumen = texto.length > 40 ? `${texto.slice(0, 40)}…` : texto;
    let dejaDeSonar = null;
    const r = await frases.decir(
        interaction.guildId,
        interaction.member?.voice?.channel ?? null,
        { texto, voz, userId: interaction.user.id },
        {
            alEmpezar: () => {
                dejaDeSonar = ultimo.anunciar(interaction, { id: null, nombre: `🗣️ «${resumen}»` });
            },
        },
    );
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** ⏹️ Parar (#639): los admins, o quien esté en el canal de voz del bot. */
async function pararSonidos(interaction) {
    const { canalMiembro, canalBot } = canalesVoz(interaction);
    if (!control.puedeControlarVoz(esAdmin(interaction), canalMiembro, canalBot)) {
        return interaction.reply(efimero("Para parar los sonidos, entra en el canal de voz donde estoy."));
    }
    if (!sonidos.parar(interaction.guildId)) return interaction.reply(efimero("No está sonando nada."));
    return interaction.deferUpdate();
}

/** Un sonido de los que esta persona puede usar, al azar. */
function sonidoAlAzar(interaction) {
    const usables = sonidos.listar(interaction.guildId).filter((s) => ajustes.puedeUsar(s.id, interaction.member).ok);
    return usables[Math.floor(Math.random() * usables.length)] ?? null;
}

/** Lo que solo cambia lo que enseña el panel: categoría, orden y páginas. Null si no es de eso. */
function cambiarVista(interaction) {
    const { customId: id, guildId } = interaction;
    const ver = (pagina, filtro) => interaction.update(pantallaSonidos(guildId, pagina, filtro));
    if (id.startsWith("sonido_categoria")) {
        const elegida = interaction.values?.[0];
        return ver(0, { categoria: elegida === TODAS ? "" : elegida, orden: id.split("|")[1] });
    }
    const pagina = PAGINA.exec(id);
    if (pagina) return ver(Number(pagina[1]), { categoria: pagina[2], orden: pagina[3] });
    const [accion, a, b, c, d] = id.split("|");
    // Botones de paneles publicados con diseños anteriores (#748, #766).
    if (accion === "sonido_fila") {
        const vista = { pagina: Number(b) || 0, categoria: c || "", orden: d };
        if (a === "opciones" || a === "otros") return opciones.abrir(interaction, vista);
        fuera.cancelar(interaction.message?.id);
        return ver(vista.pagina, vista);
    }
    if (accion === "sonido_orden") return ver(0, { orden: a, categoria: b || "" });
    if (accion === "sonido_buscar" || accion === "sonido_limpiar") return ver(0, { categoria: a || "" });
    return null;
}

/** ⚙️ Opciones se abre en privado y no cambia el panel público. */
function abrirOpciones(interaction, vista) {
    if (vista) return opciones.abrir(interaction, vista);
    const [, pagina, categoria, orden] = interaction.customId.split("|");
    return opciones.abrir(interaction, { pagina: Number(pagina) || 0, categoria, orden });
}

/** El formulario de Decir, desde el panel antiguo o desde el menú privado. */
function abrirDecir(interaction, estado = "") {
    const voz = vozAjustes.vozGlobal(interaction.guildId).voz;
    const maximo = frases.maximoDe(interaction.guildId, interaction.user.id);
    return interaction.showModal(modalDecir(voz, estado, maximo));
}

/** 👂 Escuchar en privado (#757): elegir un sonido y recibir su audio adjunto, sin sonar ni contar como uso. */
function manejarEscuchar(interaction) {
    const { customId: id, guildId, member } = interaction;
    if (id === "sonido_oir") return interaction.reply({ ...pantallaEscuchar(guildId, member), flags: MessageFlags.Ephemeral });
    const pagina = /^sonido_oir_p_(\d+)$/.exec(id);
    if (pagina) return interaction.update(pantallaEscuchar(guildId, member, Number(pagina[1])));
    const sonido = sonidos.obtener(guildId, interaction.values?.[0]);
    if (!sonido || !ajustes.puedeUsar(sonido.id, member).ok) {
        return interaction.reply(efimero("🔒 Ese sonido ya no existe o no lo puedes usar."));
    }
    const vista = vistaEscuchar(sonido);
    if (!vista) return interaction.reply(efimero("❌ No pude adjuntar ese sonido."));
    return interaction.update(vista);
}

/** 🔉 y 🔊 suben o bajan el volumen general del servidor al momento (#755), como ⏹️ Parar (#831). */
function cambiarVolumen(interaction, delta) {
    const { canalMiembro, canalBot } = canalesVoz(interaction);
    if (!control.puedeControlarVoz(esAdmin(interaction), canalMiembro, canalBot)) return interaction.reply(efimero(control.AVISO_VOLUMEN));
    const volumen = sonidos.cambiarVolumenGeneral(interaction.guildId, delta);
    return interaction.reply(efimero(`🔊 Volumen general: **${Math.round(volumen * 100)} %**.`));
}

/** 🚪 Mi entrada: abrir el menú, pasar de página, elegir un sonido o quitarlo. */
function manejarEntrada(interaction) {
    const { customId: id, guildId, member } = interaction;
    // Se abre desde el panel público: en un mensaje privado, para no sustituirlo.
    if (id === "sonido_entrada") return interaction.reply({ ...pantallaEntrada(guildId, member), flags: MessageFlags.Ephemeral });
    const pagina = /^sonido_entrada_p_(\d+)$/.exec(id);
    if (pagina) return interaction.update(pantallaEntrada(guildId, member, Number(pagina[1])));
    if (id === "sonido_entrada_quitar") entrada.quitar(guildId, member.id);
    else {
        const sonido = sonidos.obtener(guildId, interaction.values?.[0]);
        if (sonido && ajustes.puedeUsar(sonido.id, member).ok) entrada.elegir(guildId, member.id, sonido.id);
    }
    return interaction.update(pantallaEntrada(guildId, member));
}

/** Los botones `sonido_imp_*` actuales y los antiguos de importar (que ahora abren ⚙️ Opciones). */
function manejarImportar(interaction) {
    const id = interaction.customId;
    if (id === "sonido_imp_mi" || id === "sonido_imp_elegir") return opciones.abrir(interaction);
    return importar.manejar(interaction) ?? decirAntiguo(interaction);
}

/** Los `sonido_fav_*` actuales y antiguos; si no son de aquí, avisa de que el panel es antiguo. */
function manejarFavorito(interaction) {
    return misFavoritos.manejar(interaction) ?? decirAntiguo(interaction);
}

/** Los `sonido_mi_*` actuales, los favoritos antiguos (#774) y los botones de MyInstants ya retirados. */
function manejarMi(interaction, client) {
    const id = interaction.customId;
    if (id === "sonido_mi_volverfavs") {
        return interaction.update(misFavoritos.pantallaFavoritos(interaction.guildId, interaction.user.id));
    }
    if (id.startsWith("sonido_mi_menu") || id.startsWith("sonido_mi_elegir")) return opciones.abrir(interaction);
    return fuera.manejar(interaction, { client }) ?? decirAntiguo(interaction);
}

/** El formulario de proponer: la descarga puede tardar, así que primero se contesta. */
async function enviarPropuesta(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const subido = interaction.fields.getUploadedFiles("archivo")?.first?.();
    if (!subido) return interaction.editReply("❌ No llegó ningún archivo.");
    const r = await propuestas.proponer(interaction.guildId, {
        nombre: interaction.fields.getTextInputValue("nombre"),
        archivo: { nombreArchivo: subido.name, url: subido.url, tamano: subido.size },
        userId: interaction.user.id,
    });
    return interaction.editReply(
        r.ok ? `📥 **${r.propuesta.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.` : `❌ ${r.motivo}`,
    );
}

module.exports = {
    componentHandlers: [
        { types: ["button", "stringSelect"], prefixes: ["sonido_"], method: "handleButton", acl: "sonidos" },
        { types: ["modal"], prefixes: ["sonido_modal_"], method: "handleModal", acl: "sonidos" },
    ],
    data: new SlashCommandBuilder().setName("sonidos").setDescription("🔊 Panel de sonidos: pulsa uno y el bot lo reproduce"),

    async run(client, interaction) {
        // El panel es público: cualquiera lo puede pulsar, y lo que pasa al pulsar se ve solo a quien lo pulsa.
        await interaction.reply(pantallaSonidos(interaction.guildId, 0));
        await sonidoPaneles.publicado(interaction);
    },

    async handleButton(client, interaction) {
        const id = interaction.customId;
        // El botón «🔊 Sonidos» de /conectar (#643): publica el panel en el canal.
        if (id === "sonido_publicar") return this.run(client, interaction);
        if (ENTRADA.test(id)) return manejarEntrada(interaction);
        if (OIR.test(id)) return manejarEscuchar(interaction);
        if (id === "sonido_vol_bajar") return cambiarVolumen(interaction, -sonidos.PASO_VOLUMEN);
        if (id === "sonido_vol_subir") return cambiarVolumen(interaction, sonidos.PASO_VOLUMEN);
        if (id.startsWith("sonido_imp_")) return manejarImportar(interaction);
        if (id.startsWith("sonido_fav_") || id === "sonido_mi_favs") return manejarFavorito(interaction);
        if (id.startsWith("sonido_mi_")) return manejarMi(interaction, client);
        if (id === "sonido_ranking" || id.startsWith("sonido_ranking|")) {
            return interaction.reply(efimero(`🏆 ${ajustes.textoRanking(interaction.guildId)}`));
        }
        if (id === "sonido_menu" || id.startsWith("sonido_menu|")) return abrirOpciones(interaction);
        if (id === "sonido_menu_decir") return abrirDecir(interaction);
        if (id === "sonido_menu_youtube") return interaction.showModal(importar.modalYoutube());
        if (id === "sonido_menu_proponer") return interaction.showModal(modalProponer());
        if (id.startsWith("sonido_menu_")) return opciones.manejar(client, interaction);
        if (id === "sonido_opciones" || id === "sonido_top") return opciones.abrir(interaction);
        const vista = cambiarVista(interaction);
        if (vista) return vista;
        if (id === "sonido_proponer") return interaction.showModal(modalProponer());
        if (id === "sonido_parar") {
            fuera.reiniciar(client, interaction);
            return pararSonidos(interaction);
        }
        if (id === "sonido_decir" || id.startsWith("sonido_decir|")) return abrirDecir(interaction, id.slice("sonido_decir".length));
        if (id === "sonido_azar") {
            const sonido = sonidoAlAzar(interaction);
            return sonido ? pedirSonido(interaction, sonido) : interaction.reply(efimero("Todavía no hay sonidos para elegir."));
        }
        const play = /^sonido_play_(\d+)$/.exec(id);
        if (!play) return decirAntiguo(interaction);
        const sonido = sonidos.obtener(interaction.guildId, play[1]);
        if (!sonido) return interaction.reply(efimero("Ese sonido ya no existe."));
        return pedirSonido(interaction, sonido);
    },

    async handleModal(client, interaction) {
        const id = interaction.customId;
        if (id === "sonido_modal_proponer") return enviarPropuesta(interaction);
        if (id.startsWith("sonido_modal_imp_")) return importar.manejar(interaction) ?? decirAntiguo(interaction);
        if (id.startsWith("sonido_modal_mi|")) return fuera.manejar(interaction, { client }) ?? decirAntiguo(interaction);
        if (id === "sonido_modal_decir" || id.startsWith("sonido_modal_decir|")) return decirFrase(interaction);
        return decirAntiguo(interaction);
    },
};
