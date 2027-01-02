// Panel admin → 🛒 Catálogo, parte 2: 🏷️ ofertas temporales (#413), 💱 precios de la tienda (recompra y precio dinámico,
// #379 y #412) y 🎟️ códigos canjeables (#409). Además avisa por DM a quien sigue un objeto cuando cambia (#404).
// La presentación V2 vive en catalogoExtrasVistas.js (#1361); aquí están las reglas, los formularios, los ids de
// siempre, los permisos y la auditoría. Lo llama adminPanel/catalogo.
const repo = require("../repositorios/catalogo");
const tienda = require("../systems/tienda");
const deseos = require("../systems/tiendaDeseos");
const codigos = require("../systems/codigos");
const guildSettings = require("../systems/guildSettings");
const { enviarAviso } = require("../systems/avisosDm");
const { mensajeDeseo } = require("../discord/mensajes/tiendaDeseos");
const { fechaMadridAMs } = require("../core/zonaMadrid");
const { simpleModal, auditar } = require("./common");
const { paginaDeId } = require("../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const vistas = require("./catalogoExtrasVistas");
const catalogoVistas = require("./catalogoVistas");

const { PAGINAS_OFERTAS, PAGINAS_CODIGOS, PREFIJO_PRECIOS_EDIT, PREFIJO_CODIGO_OFF } = vistas;

const campo = (interaction, id) => {
    try {
        return interaction.fields.getTextInputValue(id).trim();
    } catch {
        return "";
    }
};
const fecha = (ms) => new Date(ms).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" });
const gremioDe = (interaction) => interaction.guild?.name || "";

/** Avisa por DM a quien sigue un objeto de la tienda si ha vuelto a tener stock o ha bajado de precio. @returns {number} DMs enviados */
async function avisarSeguidores(client, antes, despues) {
    const motivo = deseos.motivoDeAviso(antes, despues);
    if (!motivo) return 0;
    let enviados = 0;
    for (const userId of deseos.seguidores(despues.tiendaId)) {
        if (await enviarAviso(client, userId, "tienda_deseos", mensajeDeseo(despues, motivo))) enviados++;
    }
    return enviados;
}

// --- Pantallas V2 ---------------------------------------------------------------------------------------------------

async function mostrarOfertas(interaction, pagina = 0, aviso = "") {
    await responderPantallaAdmin(interaction, () => vistas.buildOfertas({ pagina, aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

async function mostrarPrecios(interaction, aviso = "") {
    await responderPantallaAdmin(
        interaction,
        () => vistas.buildPrecios({ guildId: interaction.guildId, aviso, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
    return true;
}

async function mostrarCodigos(interaction, pagina = 0, aviso = "") {
    await responderPantallaAdmin(interaction, () => vistas.buildCodigos({ pagina, aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

// --- Formularios ----------------------------------------------------------------------------------------------------

function modalOferta(objetoId = null) {
    return simpleModal("paneladmin_cat_oferta_modal", "Oferta temporal", [
        { id: "id", label: "ID del objeto (a la venta)", ...(objetoId ? { value: String(objetoId) } : {}) },
        { id: "descuento", label: "Descuento en % (0 = quitar la oferta)" },
        { id: "inicio", label: "Empieza (DD/MM/AAAA HH:MM, Madrid)", placeholder: "vacío = ya", required: false },
        { id: "fin", label: "Termina (DD/MM/AAAA HH:MM, Madrid)", placeholder: "vacío = sin fin", required: false },
    ]);
}

function modalPrecios(guildId) {
    const t = guildSettings.getSettings(guildId).tienda;
    return simpleModal("paneladmin_cat_precios_modal", "Precios de la tienda", [
        { id: "recompra", label: "Recompra: % del precio (0 = no recompra)", value: String(t.recompra_pct) },
        { id: "subida", label: "Subida por compra: % (0 = precio fijo)", value: String(t.subida_pct) },
        { id: "recuperacion", label: "Bajada cada hora: % del precio base", value: String(t.recuperacion_pct) },
        { id: "tope", label: "Tope sobre el precio base: %", value: String(t.tope_pct) },
    ]);
}

const modalCrearCodigo = () =>
    simpleModal("paneladmin_cat_codigo_crear_modal", "Crear código", [
        { id: "codigo", label: "Código", placeholder: "BIENVENIDA" },
        { id: "monedas", label: "Monedas (0 = ninguna)", value: "0" },
        { id: "objeto", label: "ID del objeto (vacío = ninguno)", required: false },
        { id: "usos", label: "Usos máximos", value: "1" },
        { id: "caduca", label: "Caduca (DD/MM/AAAA HH:MM, Madrid)", placeholder: "vacío = no caduca", required: false },
    ]);

const modalOffCodigo = (codigo = null) =>
    simpleModal("paneladmin_cat_codigo_off_modal", "Desactivar código", [
        { id: "codigo", label: "Código", ...(codigo ? { value: codigo } : {}) },
    ]);

// --- Botones --------------------------------------------------------------------------------------------------------

async function abrirModalOferta(interaction, objetoId) {
    if (repo.ventaDeObjeto(objetoId)) {
        await interaction.showModal(modalOferta(objetoId));
        return true;
    }
    const obj = catalogoVistas.objetoVista(objetoId);
    const volverId = obj ? catalogoVistas.idFicha(obj.id) : `${PAGINAS_OFERTAS}0`;
    const volverEtiqueta = obj ? "◀ Ficha" : "◀ Ofertas";
    await responderPantallaAdmin(
        interaction,
        () =>
            catalogoVistas.buildErrorCatalogo("❌ Ese objeto no está a la venta.", {
                volverId,
                volverEtiqueta,
                gremio: gremioDe(interaction),
            }),
        { edicion: true },
    );
    return true;
}

async function abrirModalOffCodigo(interaction, codigo) {
    const normalizado = codigos.normalizar(codigo);
    const activo = codigos.listar(-1).some((c) => c.codigo === normalizado && c.activo === 1);
    if (activo) {
        await interaction.showModal(modalOffCodigo(normalizado));
        return true;
    }
    const pagina = vistas.paginaDeCodigo(normalizado);
    await mostrarCodigos(interaction, pagina, "❌ Ese código no existe o ya estaba desactivado.");
    return true;
}

async function boton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_cat_codigos") return mostrarCodigos(interaction, 0);
    const paginaCodigos = paginaDeId(PAGINAS_CODIGOS, id);
    if (paginaCodigos !== null) return mostrarCodigos(interaction, paginaCodigos);
    if (id === "paneladmin_cat_precios") return mostrarPrecios(interaction);
    if (id.startsWith(PREFIJO_PRECIOS_EDIT)) {
        await interaction.showModal(modalPrecios(interaction.guildId));
        return true;
    }
    if (id === "paneladmin_cat_oferta") return mostrarOfertas(interaction, 0);
    const paginaOfertas = paginaDeId(PAGINAS_OFERTAS, id);
    if (paginaOfertas !== null) return mostrarOfertas(interaction, paginaOfertas);
    const objetoOferta = paginaDeId(catalogoVistas.PREFIJO_OFERTA, id);
    if (objetoOferta !== null) return abrirModalOferta(interaction, objetoOferta);
    if (id === "paneladmin_cat_codigo_crear") {
        await interaction.showModal(modalCrearCodigo());
        return true;
    }
    if (id === "paneladmin_cat_codigo_off") {
        await interaction.showModal(modalOffCodigo());
        return true;
    }
    if (id.startsWith(PREFIJO_CODIGO_OFF)) {
        return abrirModalOffCodigo(interaction, id.slice(PREFIJO_CODIGO_OFF.length));
    }
    return false;
}

// --- Formularios enviados -------------------------------------------------------------------------------------------

async function responderErrorOferta(interaction, objetoId, mensaje) {
    const obj = Number.isInteger(objetoId) ? catalogoVistas.objetoVista(objetoId) : null;
    const volverId = obj ? catalogoVistas.idFicha(obj.id) : `${PAGINAS_OFERTAS}0`;
    const volverEtiqueta = obj ? "◀ Ficha" : "◀ Ofertas";
    return responderFormulario(interaction, () =>
        catalogoVistas.buildErrorCatalogo(mensaje, { volverId, volverEtiqueta, gremio: gremioDe(interaction) }),
    );
}

async function guardarOferta(interaction) {
    const objetoId = parseInt(campo(interaction, "id"), 10);
    const venta = repo.ventaDeObjeto(objetoId);
    if (!venta) return responderErrorOferta(interaction, objetoId, "❌ Ese objeto no está a la venta.");
    const descuento = Number(campo(interaction, "descuento"));
    if (!Number.isInteger(descuento) || descuento < 0 || descuento > 100)
        return responderErrorOferta(interaction, objetoId, "❌ El descuento es un entero entre 0 y 100.");
    const inicioTxt = campo(interaction, "inicio");
    const finTxt = campo(interaction, "fin");
    const inicio = inicioTxt ? fechaMadridAMs(inicioTxt) : null;
    const fin = finTxt ? fechaMadridAMs(finTxt) : null;
    if ((inicioTxt && inicio === null) || (finTxt && fin === null)) {
        return responderErrorOferta(interaction, objetoId, "❌ Las fechas son DD/MM/AAAA o DD/MM/AAAA HH:MM, en hora de Madrid.");
    }
    if (descuento > 0 && fin !== null && fin <= (inicio ?? Date.now()))
        return responderErrorOferta(interaction, objetoId, "❌ El final tiene que ser posterior al inicio.");
    const antes = tienda.itemTienda(venta.id);
    repo.ponerOferta(descuento, descuento ? inicio : null, descuento ? fin : null, venta.id);
    auditar(interaction, "tienda.oferta", { tiendaId: venta.id, descuento, inicio, fin });
    await avisarSeguidores(interaction.client, antes, tienda.itemTienda(venta.id));
    const resumen = descuento
        ? `🏷️ Oferta del **${descuento} %** en **${antes.nombre}** (${inicio ? `desde ${fecha(inicio)}` : "ya"}${fin ? `, hasta ${fecha(fin)}` : ", sin fecha de fin"}).`
        : `🏷️ Oferta de **${antes.nombre}** quitada.`;
    const obj = catalogoVistas.objetoVista(venta.objetoId);
    if (!obj) {
        return responderFormulario(interaction, () =>
            catalogoVistas.buildCatalogo({ pagina: 0, aviso: resumen, gremio: gremioDe(interaction) }),
        );
    }
    return responderFormulario(interaction, () => catalogoVistas.buildFicha(obj, { aviso: resumen, gremio: gremioDe(interaction) }));
}

async function guardarPrecios(interaction) {
    const valores = ["recompra", "subida", "recuperacion", "tope"].map((c) => Number(campo(interaction, c)));
    const responder = (aviso) =>
        responderFormulario(interaction, () => vistas.buildPrecios({ guildId: interaction.guildId, aviso, gremio: gremioDe(interaction) }));
    if (valores.some((v) => !Number.isFinite(v) || v < 0 || v > 1000)) {
        return responder("❌ Los cuatro son números entre 0 y 1000.");
    }
    const [recompra, subida, recuperacion, tope] = valores;
    guildSettings.setManySettings(interaction.guildId, {
        "tienda.recompra_pct": recompra,
        "tienda.subida_pct": subida,
        "tienda.recuperacion_pct": recuperacion,
        "tienda.tope_pct": tope,
    });
    auditar(interaction, "tienda.precios", { recompra, subida, recuperacion, tope });
    return responder(
        `✅ Recompra ${recompra} % · subida ${subida} % por compra (${subida ? "activa" : "apagada"}) · bajada ${recuperacion} % por hora · tope +${tope} % sobre el base.`,
    );
}

async function crearCodigo(interaction) {
    const ahora = Date.now();
    const caducaTxt = campo(interaction, "caduca");
    const caduca = caducaTxt ? fechaMadridAMs(caducaTxt) : null;
    const responder = (aviso) =>
        responderFormulario(interaction, () => vistas.buildCodigos({ pagina: 0, aviso, gremio: gremioDe(interaction) }));
    if (caducaTxt && caduca === null) {
        return responder("❌ La fecha es DD/MM/AAAA o DD/MM/AAAA HH:MM, en hora de Madrid.");
    }
    const objetoTxt = campo(interaction, "objeto");
    const r = codigos.crear(
        {
            codigo: campo(interaction, "codigo"),
            monedas: Number(campo(interaction, "monedas") || 0),
            objetoId: objetoTxt ? parseInt(objetoTxt, 10) : null,
            usosMax: Number(campo(interaction, "usos")),
            caduca,
        },
        ahora,
    );
    if (r.ok) auditar(interaction, "codigo.crear", { codigo: r.codigo });
    return responder(r.mensaje);
}

async function desactivarCodigo(interaction) {
    const codigo = campo(interaction, "codigo");
    const ok = codigos.desactivar(codigo);
    if (ok) auditar(interaction, "codigo.desactivar", { codigo });
    const aviso = ok ? "🚫 Código desactivado." : "❌ Ese código no existe o ya estaba desactivado.";
    const pagina = vistas.paginaDeCodigo(codigo);
    await responderFormulario(interaction, () => vistas.buildCodigos({ pagina, aviso, gremio: gremioDe(interaction) }));
}

async function modal(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_cat_oferta_modal") {
        await guardarOferta(interaction);
        return true;
    }
    if (id === "paneladmin_cat_precios_modal") {
        await guardarPrecios(interaction);
        return true;
    }
    if (id === "paneladmin_cat_codigo_crear_modal") {
        await crearCodigo(interaction);
        return true;
    }
    if (id === "paneladmin_cat_codigo_off_modal") {
        await desactivarCodigo(interaction);
        return true;
    }
    return false;
}

module.exports = { avisarSeguidores, buildCodigos: vistas.buildCodigos, boton, modal };
