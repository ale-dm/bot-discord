// 🔊 Sonidos en /paneladmin (#1367): subir un sonido (nombre + archivo mp3/ogg/wav de hasta 1 MB, en un formulario),
// probarlo en tu canal de voz, editarlo (nombre o archivo) y borrarlo, en V2 por filas. Las vistas están en
// sonidosVistas.js; lo que suena lo mira /sonidos (systems/sonidos.js).
const { ModalBuilder, TextInputBuilder, TextInputStyle, LabelBuilder, FileUploadBuilder } = require("discord.js");
const sonidos = require("../systems/sonidos");
const { createLogger } = require("../core/logger");
const eventos = require("../systems/sonidos/eventos");
const { registrarEspera } = require("../systems/sonidos/latencia");
const { COLOR_ERROR, COLOR_EXITO, responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const ajustesAdmin = require("./sonidosAjustes");
const { handlePropuestasButton, handlePropuestasSelect } = require("./sonidosPropuestas");
const { ID_HOME, VOLVER_HOME, limpio, buildResultadoSonidos, buildAvisoSonidos, buildSonidoNoExiste } = require("./sonidosComunVista");
const { buildSonidosHome, buildPantallaElegir, buildOpcionesEditar } = require("./sonidosVistas");

const log = createLogger("PanelAdmin").child("Sonidos");
const gremioDe = (interaction) => interaction.guild?.name || "";

const modalSubir = () =>
    new ModalBuilder()
        .setCustomId("paneladmin_sonidos_modal_subir")
        .setTitle("➕ Subir sonido")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Cómo se llama")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("nombre")
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(32)
                        .setPlaceholder("Risa de Ana")
                        .setRequired(true),
                ),
            new LabelBuilder()
                .setLabel("Archivo (mp3, ogg o wav, 1 MB)")
                .setFileUploadComponent(new FileUploadBuilder().setCustomId("archivo").setMinValues(1).setMaxValues(1).setRequired(true)),
        );

const modalRenombrar = (sonido) =>
    new ModalBuilder()
        .setCustomId(`paneladmin_sonidos_modal_renombrar_${sonido.id}`)
        .setTitle("✏️ Renombrar sonido")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Nombre nuevo")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("nombre")
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(32)
                        .setValue(sonido.nombre)
                        .setRequired(true),
                ),
        );

const modalArchivo = (sonido) =>
    new ModalBuilder()
        .setCustomId(`paneladmin_sonidos_modal_archivo_${sonido.id}`)
        .setTitle("🔁 Cambiar archivo")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Archivo nuevo (mp3, ogg o wav, 1 MB)")
                .setFileUploadComponent(new FileUploadBuilder().setCustomId("archivo").setMinValues(1).setMaxValues(1).setRequired(true)),
        );

const resultado = (interaction, datos) =>
    responderFormulario(interaction, () => buildResultadoSonidos({ ...datos, gremio: gremioDe(interaction) }));

const editando = (id) => ({ volverId: `paneladmin_sonidos_editar_${id}`, volverEtiqueta: "◀ Editar sonido" });
const volverHome = { volverId: ID_HOME, volverEtiqueta: VOLVER_HOME };

/**
 * Toca el sonido en el canal de voz del admin, sin salir del panel. No se espera a que acabe (puede durar minutos): el
 * aviso sale cuando empieza, o cuando no se puede tocar (sin canal, sin permisos, otro sonido sonando...).
 */
async function probar(interaction, sonido) {
    await interaction.deferUpdate();
    const canal = interaction.member?.voice?.channel ?? null;
    const donde = canal ? canal.name : "el canal donde estoy";
    const aviso = (titulo, detalle, color = COLOR_EXITO) =>
        interaction
            .followUp(buildAvisoSonidos({ titulo, detalle, color, gremio: gremioDe(interaction) }))
            .catch((e) => log.warn(`No pude avisar del sonido: ${e.message}`));
    const nombre = limpio(sonido.nombre);
    sonidos
        .reproducir(interaction.guildId, canal, sonido, {
            alEmpezar: (info) => {
                registrarEspera(interaction, info);
                aviso("🔊 Sonando", `**${nombre}** en ${donde}.`);
            },
        })
        .then((r) => {
            if (!r.ok) return aviso("❌ No se pudo probar", r.motivo, COLOR_ERROR);
        })
        .catch((e) => log.warn(`No se pudo probar «${sonido.nombre}»: ${e.message}`));
}

/** Abre la edición de un sonido o avisa de que ya no existe. */
async function abrirEdicion(interaction, sonido) {
    if (!sonido) {
        await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio: gremioDe(interaction) }), { edicion: true });
        return;
    }
    await responderPantallaAdmin(interaction, () => buildOpcionesEditar(sonido, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

/** Borra un sonido y vuelve a Sonidos con el aviso. */
async function borrarSonido(interaction, sonido) {
    const guildId = interaction.guildId;
    if (!sonido) {
        await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio: gremioDe(interaction) }), { edicion: true });
        return;
    }
    sonidos.borrar(guildId, sonido.id);
    log.info(`${interaction.user.tag} borró el sonido «${sonido.nombre}» en ${guildId}`);
    const aviso = `🗑️ Borrado **${limpio(sonido.nombre)}**.`;
    await responderPantallaAdmin(interaction, () => buildSonidosHome(guildId, 0, { aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

/** Atiende un botón de fila de elegir sonido (probar, editar o borrar). */
async function atenderFilaSonido(interaction, accion, id) {
    const sonido = sonidos.obtener(interaction.guildId, id);
    if (accion === "probar") {
        if (!sonido) {
            await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio: gremioDe(interaction) }), { edicion: true });
            return true;
        }
        await probar(interaction, sonido);
        return true;
    }
    if (accion === "editar") await abrirEdicion(interaction, sonido);
    else await borrarSonido(interaction, sonido);
    return true;
}

/** Los botones del panel de sonidos. Devuelve true si era de este panel. */
async function handleSonidosButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith("paneladmin_sonidos_")) return false;
    if (await handlePropuestasButton(interaction)) return true;
    const guildId = interaction.guildId;
    const gremio = gremioDe(interaction);
    const inicio = /^paneladmin_sonidos_home(?:_p_(\d+))?$/.exec(id);
    if (inicio) {
        const pagina = Number(inicio[1] || 0);
        await responderPantallaAdmin(interaction, () => buildSonidosHome(guildId, pagina, { gremio }), { edicion: true });
        return true;
    }
    if (id === "paneladmin_sonidos_subir") {
        await interaction.showModal(modalSubir());
        return true;
    }
    const elegir = /^paneladmin_sonidos_(borrar|probar|editar)(?:_p_(\d+))?$/.exec(id);
    if (elegir) {
        const pagina = Number(elegir[2] || 0);
        await responderPantallaAdmin(interaction, () => buildPantallaElegir(guildId, elegir[1], pagina, { gremio }), {
            edicion: true,
        });
        return true;
    }
    const fila = /^paneladmin_sonidos_(probar|editar|borrar)_(\d+)$/.exec(id);
    if (fila) return atenderFilaSonido(interaction, fila[1], fila[2]);
    const cambio = /^paneladmin_sonidos_(renombrar|archivo)_(\d+)$/.exec(id);
    if (cambio) {
        const sonido = sonidos.obtener(guildId, cambio[2]);
        if (!sonido) {
            await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio }), { edicion: true });
            return true;
        }
        await interaction.showModal(cambio[1] === "renombrar" ? modalRenombrar(sonido) : modalArchivo(sonido));
        return true;
    }
    return ajustesAdmin.handleAjustesButton(interaction);
}

/** Guarda el sonido subido desde el formulario. */
async function guardarSubida(interaction) {
    const guildId = interaction.guildId;
    const subido = interaction.fields.getUploadedFiles("archivo")?.first?.() || null;
    if (!subido) {
        await resultado(interaction, {
            titulo: "❌ No llegó ningún archivo",
            detalle: "Vuelve a intentarlo con un archivo mp3, ogg o wav.",
            color: COLOR_ERROR,
            ...volverHome,
        });
        return;
    }
    const r = await sonidos.guardar(guildId, {
        nombre: interaction.fields.getTextInputValue("nombre"),
        archivo: { nombreArchivo: subido.name, url: subido.url, tamano: subido.size },
        userId: interaction.user.id,
    });
    if (!r.ok) {
        await resultado(interaction, {
            titulo: "❌ No se pudo subir el sonido",
            detalle: r.motivo,
            color: COLOR_ERROR,
            ...volverHome,
        });
        return;
    }
    log.info(`${interaction.user.tag} añadió el sonido «${r.sonido.nombre}» en ${guildId}`);
    await resultado(interaction, {
        titulo: "✅ Sonido añadido",
        detalle: `**${limpio(r.sonido.nombre)}** ya sale en /sonidos.`,
        ...volverHome,
    });
}

/** Cambia el nombre de un sonido. */
async function guardarRenombre(interaction, id) {
    const guildId = interaction.guildId;
    const sonido = sonidos.obtener(guildId, id);
    if (!sonido) {
        await resultado(interaction, {
            titulo: "❌ Ese sonido ya no existe",
            detalle: "Vuelve a Sonidos para ver la lista actual.",
            color: COLOR_ERROR,
            ...volverHome,
        });
        return;
    }
    const r = sonidos.renombrar(guildId, id, interaction.fields.getTextInputValue("nombre"));
    if (!r.ok) {
        await resultado(interaction, {
            titulo: "❌ No se pudo renombrar el sonido",
            detalle: r.motivo,
            color: COLOR_ERROR,
            ...editando(id),
        });
        return;
    }
    log.info(`${interaction.user.tag} renombró un sonido a «${r.sonido.nombre}» en ${guildId}`);
    await resultado(interaction, {
        titulo: "✅ Sonido renombrado",
        detalle: `Ahora se llama **${limpio(r.sonido.nombre)}**.`,
        ...editando(id),
    });
}

/** Cambia el archivo de un sonido. */
async function guardarArchivo(interaction, id) {
    const guildId = interaction.guildId;
    const sonido = sonidos.obtener(guildId, id);
    if (!sonido) {
        await resultado(interaction, {
            titulo: "❌ Ese sonido ya no existe",
            detalle: "Vuelve a Sonidos para ver la lista actual.",
            color: COLOR_ERROR,
            ...volverHome,
        });
        return;
    }
    const subido = interaction.fields.getUploadedFiles("archivo")?.first?.() || null;
    if (!subido) {
        await resultado(interaction, {
            titulo: "❌ No llegó ningún archivo",
            detalle: "Vuelve a intentarlo con un archivo mp3, ogg o wav.",
            color: COLOR_ERROR,
            ...editando(id),
        });
        return;
    }
    const r = await sonidos.reemplazarArchivo(guildId, id, {
        nombreArchivo: subido.name,
        url: subido.url,
        tamano: subido.size,
    });
    if (!r.ok) {
        await resultado(interaction, {
            titulo: "❌ No se pudo cambiar el archivo",
            detalle: r.motivo,
            color: COLOR_ERROR,
            ...editando(id),
        });
        return;
    }
    log.info(`${interaction.user.tag} cambió el archivo de «${r.sonido.nombre}» en ${guildId}`);
    await resultado(interaction, {
        titulo: "✅ Archivo cambiado",
        detalle: `Archivo de **${limpio(r.sonido.nombre)}** cambiado.`,
        ...editando(id),
    });
}

/** Los formularios de subir, renombrar y cambiar el archivo. Devuelve true si era de este panel. */
async function handleSonidosModal(interaction) {
    if (await ajustesAdmin.handleAjustesModal(interaction)) return true;
    const id = interaction.customId;
    const renombrar = /^paneladmin_sonidos_modal_renombrar_(\d+)$/.exec(id);
    const archivo = /^paneladmin_sonidos_modal_archivo_(\d+)$/.exec(id);
    if (id !== "paneladmin_sonidos_modal_subir" && !renombrar && !archivo) return false;
    if (id === "paneladmin_sonidos_modal_subir") await guardarSubida(interaction);
    else if (renombrar) await guardarRenombre(interaction, renombrar[1]);
    else await guardarArchivo(interaction, archivo[1]);
    return true;
}

/** Los menús de borrar, probar y editar de antes (siguen funcionando en V2). Devuelve true si era de este panel. */
async function handleSonidosStringSelect(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    if (await handlePropuestasSelect(interaction)) return true;
    if (id === "paneladmin_sonidos_probar_select") {
        const sonido = sonidos.obtener(guildId, interaction.values[0]);
        if (!sonido) {
            await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio: gremioDe(interaction) }), { edicion: true });
        } else await probar(interaction, sonido);
        return true;
    }
    if (id === "paneladmin_sonidos_editar_select") {
        await abrirEdicion(interaction, sonidos.obtener(guildId, interaction.values[0]));
        return true;
    }
    const evento = /^paneladmin_sonidos_evento_(\w+)_select$/.exec(id);
    if (evento && eventos.EVENTOS[evento[1]]) {
        await ajustesAdmin.asignarEvento(interaction, evento[1], interaction.values[0]);
        return true;
    }
    if (id !== "paneladmin_sonidos_borrar_select") return false;
    const sonido = sonidos.obtener(guildId, interaction.values[0]);
    if (!sonido) {
        await responderPantallaAdmin(interaction, () => buildSonidoNoExiste({ gremio: gremioDe(interaction) }), { edicion: true });
        return true;
    }
    await borrarSonido(interaction, sonido);
    return true;
}

module.exports = { buildSonidosHome, modalSubir, handleSonidosButton, handleSonidosModal, handleSonidosStringSelect };
