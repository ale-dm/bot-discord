// Botones de dinero (dinero_*) de la pestaña 💰 Economía de /perfil: ingresar, sacar, transferir y
// movimientos. No es un comando (antes era /banco): el router registra sus botones igual (src/perfil).
// Atiende también "💵 Sacar del banco" desde el casino, la tienda y la cripto (dinero_sacar_{volver}): después
// de sacar, la pantalla de la que venías se vuelve a pintar con el efectivo nuevo.
const { MessageFlags, AttachmentBuilder } = require("discord.js");
const { csvDeMovimientos, TOPE_FILAS } = require("../systems/movimientosCsv");
const dinero = require("../systems/dinero");
const economia = require("../paneles/economia");
const { EXPLICACION } = require("../paneles/economiaCampos");
const { importeElegido } = require("../paneles/importes");
const prestamos = require("../systems/prestamos");
const privacidad = require("../systems/privacidadEconomia");
const negocios = require("../systems/negocios");
const tienda = require("../systems/tienda");
const guildSettings = require("../systems/guildSettings");
const panelCasino = require("../paneles/casino");
const { edicionV2 } = require("../paneles/v2Comun");
const { enviarConImagen } = require("../paneles/perfil/imagen");
const panelTienda = require("../paneles/tienda");
const panelCripto = require("../paneles/cripto");
const panelNegocios = require("../paneles/negocios");
const panelSeguro = require("../paneles/seguroAntirrobo");
const seguroAntirrobo = require("../systems/seguroAntirrobo");
const panelDeposito = require("../paneles/deposito");
const depositos = require("../systems/depositos");
const depositosEnvios = require("../discord/envios/depositos");
const panelLimite = require("../paneles/limitePerdidas");
const limitePerdidas = require("../systems/limitePerdidas");
const { esDeMensaje, responderPrivado } = require("./respuestaV2");
const {
    avisoRapido,
    economiaPropia,
    editar,
    responderPanel,
    avisoTrasDefer,
    ownerDe,
    conSeccion,
    partirSeccion,
    seccionDeVolver,
} = require("./dineroComun");
const { createLogger } = require("../core/logger");

const log = createLogger("Dinero");

// Pantallas a las que se vuelve después de "💵 Sacar del banco" (el customId del botón que las pinta).
async function repintar(volver, interaction) {
    const userId = interaction.user.id;
    if (volver.startsWith("casino_pick_ruleta_")) {
        const [tipo, valor] = volver.replace("casino_pick_ruleta_", "").split("_");
        return panelCasino.buildPickMontoRuleta(userId, tipo, valor);
    }
    if (volver.startsWith("casino_pick_")) return panelCasino.buildPickApuesta(userId, volver.replace("casino_pick_", ""));
    if (volver.startsWith("tienda_confirmar_")) {
        const item = tienda.itemTienda(parseInt(volver.replace("tienda_confirmar_", ""), 10));
        const cfg = guildSettings.getSettings(interaction.guildId).tienda;
        if (item) return panelTienda.buildConfirmacion(item, tienda.saldoDe(userId), cfg, userId);
    }
    if (volver.startsWith("cripto_")) return panelCripto.repintar(volver, userId, interaction.guildId);
    return economiaPropia(interaction);
}

async function devolverPrestamo(interaction) {
    const { seccion } = partirSeccion(interaction.customId);
    const r = prestamos.devolver(interaction.user.id);
    if (!r.ok) return interaction.reply(avisoRapido(r.mensaje));
    log.info(`${interaction.user.tag}: ${r.mensaje.replace(/\*/g, "")}`);
    return editar(interaction, () => economiaPropia(interaction, r.mensaje, seccion));
}

function abrirSacar(interaction) {
    const volver = interaction.customId.replace(/^dinero_sacar_?/, "");
    const seccion = seccionDeVolver(volver);
    const sufijo = seccion ? `sec_${seccion}` : volver;
    return interaction.showModal(
        economia.modalCantidad(
            `dinero_modal_sacar${sufijo ? `_${sufijo}` : ""}`,
            "💵 Sacar del banco",
            dinero.cuenta(interaction.user.id).banco,
        ),
    );
}

function abrirIngresar(interaction) {
    const { seccion } = partirSeccion(interaction.customId);
    const customId = conSeccion("dinero_modal_ingresar", seccion);
    return interaction.showModal(economia.modalCantidad(customId, "🏦 Ingresar en el banco", dinero.cuenta(interaction.user.id).efectivo));
}

function abrirTransferir(interaction) {
    const { seccion } = partirSeccion(interaction.customId);
    return editar(interaction, () => economia.buildElegirDestinatario(interaction.user.id, seccion));
}

function movimientos(interaction) {
    const userId = interaction.user.id;
    const [tipo, pagina, targetId = userId] = interaction.customId.replace("dinero_mov_", "").split("_");
    // Los movimientos de quien ha ocultado su economía no se enseñan a los demás (#377).
    if (!privacidad.puedeVer(userId, targetId)) return interaction.reply(avisoRapido("🙈 Esa persona ha ocultado su economía."));
    return editar(interaction, () => economia.buildMovimientos(userId, targetId, tipo, Math.max(0, parseInt(pagina, 10) || 0)));
}

// 🙈 Ocultar (1) o enseñar (0) tu economía a los demás (#377).
function ocultarEconomia(interaction) {
    const { base, seccion } = partirSeccion(interaction.customId);
    privacidad.fijar(interaction.user.id, base === "dinero_privada_1");
    return editar(interaction, () => economiaPropia(interaction, null, seccion));
}

function mostrarInformacion(interaction) {
    return interaction.reply(avisoRapido(EXPLICACION));
}

// 📤 Exporta tus movimientos (con el filtro activo) a un CSV que solo ves tú (#411).
function exportarMovimientos(interaction) {
    const tipo = interaction.customId.replace("dinero_exportar_", "");
    const { csv, filas, truncado } = csvDeMovimientos(interaction.user.id, tipo === "todo" ? null : tipo);
    const aviso = truncado ? ` Solo se exportan los ${TOPE_FILAS.toLocaleString("es")} más recientes.` : "";
    return interaction.reply({
        content: `📤 ${filas.toLocaleString("es")} movimientos.${aviso}`,
        files: [new AttachmentBuilder(Buffer.from(csv, "utf8"), { name: "movimientos.csv" })],
        flags: MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
    });
}

// 🛡️ Límite de pérdidas (#319): quitarlo no es inmediato, así que se avisa de cuándo (la pantalla enseña lo pendiente).
function quitarLimite(interaction) {
    const r = limitePerdidas.quitar(interaction.user.id);
    return editar(interaction, () =>
        panelLimite.buildLimite(interaction.user.id, r.ok ? "⏳ El límite se quitará dentro de 24 horas." : `❌ ${r.motivo}`),
    );
}

// El formulario del límite: se guarda y se repinta la pantalla con lo que ha pasado.
async function guardarLimite(interaction) {
    const userId = interaction.user.id;
    const limite = interaction.fields
        .getTextInputValue("limite")
        .trim()
        .replace(/[\s.,]/g, "");
    const periodo = interaction.fields.getRadioGroup("periodo");
    const r = limitePerdidas.fijar(userId, limite, periodo);
    const aviso = r.ok ? panelLimite.avisoDeFijar(r, Number(limite), periodo) : `❌ ${r.motivo}`;
    if (r.ok)
        log.info(`${interaction.user.tag} puso su límite de pérdidas: ${limite} por ${periodo}${r.inmediato ? "" : " (pendiente 24 h)"}`);
    return responderPanel(interaction, () => panelLimite.buildLimite(userId, aviso));
}

// 🛡️ Seguro antirrobo (#526): comprar o renovar y repintar la pantalla con el resultado.
function comprarSeguro(interaction) {
    const r = seguroAntirrobo.comprar(interaction.user.id, interaction.guildId);
    let aviso;
    if (r.ok) {
        const hasta = Math.floor(r.vencimiento / 1000);
        aviso = `${r.extendido ? "🔁 Seguro renovado" : "✅ Seguro activo"} hasta <t:${hasta}:f>: te ha costado **${r.precio.toLocaleString("es")}** 🪙.`;
        log.info(`${interaction.user.tag}: ${r.extendido ? "renovó" : "compró"} el seguro antirrobo (${r.precio})`);
    } else if (r.motivo === "cooldown") {
        aviso = `⏳ Acabas de comprarlo. Podrás renovarlo dentro de ${Math.ceil(r.retrySeconds / 60)} min.`;
    } else if (r.motivo === "tope") {
        aviso = `🛡️ Ya tienes el máximo de seguro por delante (${Math.floor(r.restanteMs / seguroAntirrobo.DIA_MS)} días).`;
    } else {
        aviso = `❌ No te llega el dinero gastable para la prima de **${r.cfg.precio.toLocaleString("es")}** 🪙.`;
    }
    return editar(interaction, () => panelSeguro.buildSeguro(interaction.user.id, interaction.guildId, aviso));
}

// 📈 Depósito a plazo (#518): abre la pantalla, el formulario de importe, la confirmación y la cancelación.
async function abrirDeposito(interaction, aviso = null) {
    return editar(interaction, async () => {
        if (interaction.client) await depositosEnvios.procesarYAvisar(interaction.client);
        return panelDeposito.buildDeposito(interaction.user.id, interaction.guildId, aviso);
    });
}

function abrirModalDeposito(interaction) {
    const dias = Number(interaction.customId.replace("dinero_deposito_abrir_", ""));
    return interaction.showModal(
        economia.modalCantidad(`dinero_deposito_modal_${dias}`, `📈 Depósito a ${dias} días`, dinero.banco(interaction.user.id)),
    );
}

function confirmarCancelarDeposito(interaction) {
    return editar(interaction, () => panelDeposito.buildConfirmar(interaction.user.id, interaction.guildId));
}

async function cancelarDeposito(interaction) {
    const r = depositos.cancelar(interaction.user.id);
    let aviso;
    if (r.ok) {
        aviso = `✅ Depósito cancelado: vuelven **${r.deposito.importe.toLocaleString("es")}** 🪙 al banco, sin intereses.`;
        log.info(`${interaction.user.tag}: canceló su depósito de ${r.deposito.importe} a ${r.deposito.dias} días`);
    } else if (r.motivo === "vencido") {
        aviso = "⏳ El depósito ya ha vencido: vuelve solo al banco con el interés.";
    } else {
        aviso = "❌ No tienes ningún depósito activo.";
    }
    return editar(interaction, async () => {
        if (interaction.client) await depositosEnvios.procesarYAvisar(interaction.client);
        return panelDeposito.buildDeposito(interaction.user.id, interaction.guildId, aviso);
    });
}

function abrirDepositoModal(interaction, cantidad) {
    const dias = Number(interaction.customId.replace("dinero_deposito_modal_", ""));
    const r = depositos.crear(interaction.user.id, interaction.guildId, cantidad, dias);
    let aviso;
    if (r.ok) {
        const d = r.deposito;
        aviso = `✅ Depósito abierto: **${d.importe.toLocaleString("es")}** 🪙 a ${d.dias} días; al vencer vuelven **${(d.importe + d.interes).toLocaleString("es")}** 🪙.`;
        log.info(`${interaction.user.tag}: abrió un depósito de ${d.importe} a ${d.dias} días`);
    } else if (r.motivo === "activo") {
        aviso = "❌ Ya tienes un depósito activo: cancélalo o espera a que venza.";
    } else if (r.motivo === "plazo") {
        aviso = "❌ El plazo tiene que ser de 7, 30 o 90 días.";
    } else if (r.motivo === "importe") {
        const cfg = depositos.config(interaction.guildId);
        aviso = `❌ El importe va de **${cfg.min.toLocaleString("es")}** a **${cfg.max.toLocaleString("es")}** 🪙.`;
    } else {
        aviso = "❌ No tienes tanto dinero en el banco: el depósito sale del banco, no del efectivo.";
    }
    return editar(interaction, () => panelDeposito.buildDeposito(interaction.user.id, interaction.guildId, aviso));
}

// Transferencia: lo único lento es buscar el nombre de destino, así que primero se difiere la edición.
async function transferirModal(interaction, userId, destinoId, cantidad, seccion = null) {
    const desdeMensaje = esDeMensaje(interaction);
    const diferible = desdeMensaje && typeof interaction.deferUpdate === "function" && typeof interaction.editReply === "function";
    if (diferible) {
        await interaction.deferUpdate();
        const destino = await interaction.client.users.fetch(destinoId).catch(() => null);
        const r = dinero.transferir(userId, destinoId, cantidad, { de: interaction.user.username, a: destino?.username || destinoId });
        if (!r.ok) return avisoTrasDefer(interaction, r.mensaje);
        log.info(`${interaction.user.tag}: ${r.mensaje.replace(/\*/g, "")}`);
        const payload = await economiaPropia(interaction, r.mensaje, seccion);
        return enviarConImagen(interaction, "editReply", payload, {
            cuerpo: (p) => edicionV2(p, { conservarAdjuntos: true }),
        });
    }
    const destino = await interaction.client.users.fetch(destinoId).catch(() => null);
    const r = dinero.transferir(userId, destinoId, cantidad, { de: interaction.user.username, a: destino?.username || destinoId });
    if (!r.ok) return interaction.reply(avisoRapido(r.mensaje));
    log.info(`${interaction.user.tag}: ${r.mensaje.replace(/\*/g, "")}`);
    return responderPanel(interaction, () => economiaPropia(interaction, r.mensaje, seccion));
}

// Los botones de dinero_*, en orden: el primero cuyo customId encaja se atiende. Cada caso llama a su caso de uso (systems/dinero,
// prestamos, negocios) o pinta su pantalla (paneles/economia, negocios); aquí no hay reglas (#476).
const RUTAS_BOTON = [
    ["dinero_panel", async (i) => editar(i, () => economiaPropia(i))],
    ["dinero_info", mostrarInformacion],
    // 🛡️ Seguro antirrobo (#526).
    ["dinero_seguro", async (i) => editar(i, () => panelSeguro.buildSeguro(i.user.id, i.guildId))],
    ["dinero_seguro_comprar", comprarSeguro],
    // 📈 Depósito a plazo (#518).
    ["dinero_deposito", abrirDeposito],
    [(id) => id.startsWith("dinero_deposito_abrir_"), abrirModalDeposito],
    ["dinero_deposito_cancelar", confirmarCancelarDeposito],
    ["dinero_deposito_confirmar", cancelarDeposito],
    // 🧙 Devolver el préstamo del Duende (F-DU-03), todo lo que falta, del efectivo.
    [(id) => id === "dinero_prestamo_devolver" || id.startsWith("dinero_prestamo_devolver_sec_"), devolverPrestamo],
    [(id) => id === "dinero_transferir" || id.startsWith("dinero_transferir_sec_"), abrirTransferir],
    // 🛡️ Límite de pérdidas personal (#319).
    ["dinero_limite", async (i) => editar(i, () => panelLimite.buildLimite(i.user.id))],
    ["dinero_limite_editar", async (i) => i.showModal(panelLimite.modalLimite(i.user.id))],
    ["dinero_limite_quitar", quitarLimite],
    // 🏪 Negocios (F-EC-06d): comprar, vender y depositar dinero negro para limpiarlo.
    ["dinero_negocios", async (i) => editar(i, () => panelNegocios.buildNegocios(i.user.id))],
    [
        "dinero_negocio_depositar",
        async (i) =>
            i.showModal(economia.modalCantidad("dinero_modal_depositar_negocio", "🧼 Depositar dinero negro", dinero.negro(i.user.id))),
    ],
    [(id) => id === "dinero_ingresar" || id.startsWith("dinero_ingresar_sec_"), abrirIngresar],
    // dinero_sacar (desde Economía) o dinero_sacar_{volver} (desde otra pantalla).
    [(id) => id === "dinero_sacar" || id.startsWith("dinero_sacar_"), abrirSacar],
    // dinero_mov_{tipo}_{pagina}[_{de quién}] (sin "de quién", los tuyos: mensajes de antes).
    [(id) => id.startsWith("dinero_mov_"), movimientos],
    [(id) => id.startsWith("dinero_exportar_"), exportarMovimientos],
    [(id) => /^dinero_privada_[01](?:_sec_[a-z]+)?$/.test(id), ocultarEconomia],
].map(([encaja, manejador]) => [typeof encaja === "string" ? (id) => id === encaja : encaja, manejador]);

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["dinero_"], method: "handleButton", acl: "perfil" },
        { types: ["stringSelect"], prefixes: ["dinero_filtro_", "dinero_negocio_"], method: "handleSelect", acl: "perfil" },
        {
            types: ["userSelect"],
            ids: ["dinero_transferir_a"],
            prefixes: ["dinero_transferir_a_sec_"],
            method: "handleSelect",
            acl: "perfil",
        },
        { types: ["modal"], prefixes: ["dinero_modal_"], method: "handleModal", acl: "perfil" },
    ],

    async handleButton(client, interaction) {
        // Solo quien abrió el panel (el perfil, el casino, la tienda o la cripto de otro tampoco).
        const ownerId = ownerDe(interaction);
        if (ownerId && ownerId !== interaction.user.id) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        const ruta = RUTAS_BOTON.find(([encaja]) => encaja(interaction.customId));
        if (ruta) return ruta[1](interaction);
    },

    async handleSelect(client, interaction) {
        const ownerId = ownerDe(interaction);
        if (ownerId && ownerId !== interaction.user.id) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        const userId = interaction.user.id;
        if (interaction.customId === "dinero_negocio_elegir") {
            const [accion, tipo] = interaction.values[0].split("_");
            return editar(interaction, () => {
                const r =
                    accion === "comprar"
                        ? negocios.comprar(userId, interaction.guildId, tipo)
                        : accion === "mejorar"
                          ? negocios.mejorar(userId, tipo)
                          : negocios.vender(userId, tipo);
                return panelNegocios.buildNegocios(userId, r.mensaje);
            });
        }
        // dinero_filtro_{de quién}
        if (interaction.customId.startsWith("dinero_filtro_")) {
            const targetId = interaction.customId.replace("dinero_filtro_", "").replace(/_2$/, "") || userId;
            if (!privacidad.puedeVer(userId, targetId)) return interaction.reply(avisoRapido("🙈 Esa persona ha ocultado su economía."));
            return editar(interaction, () => economia.buildMovimientos(userId, targetId, interaction.values[0], 0));
        }
        if (interaction.customId === "dinero_transferir_a" || interaction.customId.startsWith("dinero_transferir_a_sec_")) {
            const seccion = interaction.customId.startsWith("dinero_transferir_a_sec_")
                ? interaction.customId.replace("dinero_transferir_a_sec_", "")
                : null;
            const destino = interaction.users?.first?.() || { id: interaction.values[0] };
            if (destino.bot) return interaction.reply(avisoRapido("❌ No se puede transferir a un bot."));
            if (destino.id === userId) return interaction.reply(avisoRapido("❌ No puedes transferirte a ti mismo."));
            const customId = conSeccion(`dinero_modal_transferir_${destino.id}`, seccion);
            return interaction.showModal(economia.modalCantidad(customId, "💸 Transferir efectivo", dinero.efectivo(userId)));
        }
    },

    async handleModal(client, interaction) {
        const ownerId = ownerDe(interaction);
        if (ownerId && ownerId !== interaction.user.id) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        const userId = interaction.user.id;
        const id = interaction.customId;
        if (id === "dinero_modal_limite") return guardarLimite(interaction);
        const cantidad = importeElegido(interaction.fields);
        if (id.startsWith("dinero_deposito_modal_")) return abrirDepositoModal(interaction, cantidad);
        if (id === "dinero_modal_depositar_negocio") {
            const r2 = negocios.depositar(userId, interaction.guildId, cantidad);
            if (!r2.ok) return interaction.reply(avisoRapido(r2.mensaje));
            return responderPanel(interaction, () => panelNegocios.buildNegocios(userId, r2.mensaje));
        }
        if (id.startsWith("dinero_modal_transferir_")) {
            const { base, seccion } = partirSeccion(id);
            return transferirModal(interaction, userId, base.replace("dinero_modal_transferir_", ""), cantidad, seccion);
        }
        const esIngreso = id === "dinero_modal_ingresar" || id.startsWith("dinero_modal_ingresar_sec_");
        let r;
        let volver = null;
        if (esIngreso) r = dinero.ingresar(userId, cantidad);
        else if (id.startsWith("dinero_modal_sacar")) {
            r = dinero.sacar(userId, cantidad);
            volver = id.replace(/^dinero_modal_sacar_?/, "") || null;
        } else return;

        if (!r.ok) return interaction.reply(avisoRapido(r.mensaje));
        log.info(`${interaction.user.tag}: ${r.mensaje.replace(/\*/g, "")}`);
        // Se repinta la pantalla de la que venía el formulario: su sección de Economía, la portada o la de
        // casino/tienda/cripto (Sacar del banco desde otra pantalla).
        const seccionSacar = seccionDeVolver(volver);
        const destino = seccionSacar ? null : volver;
        const seccion = (esIngreso ? partirSeccion(id).seccion : null) || seccionSacar;
        const payloadThunk = () =>
            seccion
                ? economiaPropia(interaction, r.mensaje, seccion)
                : destino
                  ? repintar(destino, interaction)
                  : economiaPropia(interaction, r.mensaje);
        if (esDeMensaje(interaction)) {
            await editar(interaction, payloadThunk);
            if (destino && typeof interaction.followUp === "function") await interaction.followUp(avisoRapido(r.mensaje));
        } else {
            await responderPrivado(interaction, payloadThunk, { marcar: false });
        }
    },
};
