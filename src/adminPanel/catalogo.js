// Panel admin → 🛒 Catálogo: los objetos (con si están a la venta, a qué precio y con cuánto stock), y crear,
// editar, eliminar, poner a la venta y quitar de la venta. Antes eran /objeto y los subcomandos de admin de
// /tienda (añadir, editar, eliminar). La configuración de la tienda (activa, límites, canal) está en Config Global.
// La presentación V2 (lista por filas y ficha dibujada) vive en catalogoVistas.js; aquí están la lógica, los
// formularios, los ids de siempre, los permisos y la auditoría.
const repo = require("../repositorios/catalogo");
const tienda = require("../systems/tienda");
const extras = require("./catalogoExtras");
const vistas = require("./catalogoVistas");
const { simpleModal, modalConCampos, opcionElegida, auditar } = require("./common");
const { paginaDeId } = require("../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const { efectoProteccion } = require("../systems/robar");

const TIPOS = ["rol", "consumible", "coleccionable"];
const CAMPOS = ["nombre", "descripcion", "tipo", "efecto", "rol", "imagen", "categoria", "rareza", "unico"];

// Efectos que entiende "Usar" (tienda → Inventario, systems/objetos) para los consumibles, y los de los coleccionables
// que protegen de /robar con solo tenerlos (F-EC-06c, systems/robar).
function validarEfecto(efecto) {
    if (!efecto) return null;
    if (/^monedas:-?\d+$/.test(efecto) || /^mensaje:.+/.test(efecto) || efectoProteccion(efecto)) return null;
    return (
        "El efecto debe ser `monedas:N` (da N monedas) o `mensaje:texto` en un consumible, o `antirrobo:N` (1-100: quita N " +
        "puntos de probabilidad al que intente robar) o `trampa:N` (2-10: multiplica su multa si falla) en un coleccionable."
    );
}

const idRol = (texto) => String(texto || "").replace(/[<@&>\s]/g, "") || null;
const gremioDe = (interaction) => interaction.guild?.name || "";

function campoId(valor = null) {
    return { id: "id", label: "ID del objeto", placeholder: "12", ...(valor ? { value: String(valor) } : {}) };
}

function modalCrear() {
    return modalConCampos("paneladmin_cat_crear_modal", "Crear objeto", [
        { id: "nombre", label: "Nombre", maxLength: 100 },
        { id: "descripcion", label: "Descripción", paragraph: true, maxLength: 1000 },
        {
            id: "tipo",
            label: "Tipo del objeto",
            tipo: "opciones",
            opciones: TIPOS.map((t) => ({ label: t, value: t })),
            valor: "consumible",
        },
        {
            id: "extra",
            label: "Efecto o rol (ID o mención)",
            placeholder: "monedas:500 · mensaje:texto · antirrobo:30 · trampa:3 · <@&123…>",
            required: false,
        },
        { id: "imagen", label: "Imagen (URL)", required: false },
    ]);
}

function modalEditar(id = null) {
    return modalConCampos("paneladmin_cat_editar_modal", "Editar objeto", [
        campoId(id),
        { id: "campo", label: "Campo a cambiar", tipo: "opciones", opciones: CAMPOS.map((c) => ({ label: c, value: c })) },
        { id: "valor", label: "Valor nuevo (vacío = borrarlo)", paragraph: true, required: false },
    ]);
}

function modalVender(id = null) {
    return simpleModal("paneladmin_cat_vender_modal", "Poner a la venta (o cambiar precio)", [
        campoId(id),
        { id: "precio", label: "Precio en monedas" },
        { id: "stock", label: "Stock (vacío = ilimitado)", required: false },
    ]);
}

const modalQuitar = (id = null) => simpleModal("paneladmin_cat_quitar_modal", "Quitar de la venta", [campoId(id)]);

const MODALES = {
    paneladmin_cat_crear: modalCrear,
    paneladmin_cat_editar: () => modalEditar(),
    paneladmin_cat_eliminar: () => simpleModal("paneladmin_cat_eliminar_modal", "Eliminar objeto", [{ id: "id", label: "ID del objeto" }]),
    paneladmin_cat_vender: () => modalVender(),
    paneladmin_cat_quitar: () => modalQuitar(),
};

async function mostrarLista(interaction, pagina = 0, aviso = "") {
    await responderPantallaAdmin(interaction, () => vistas.buildCatalogo({ pagina, aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

async function mostrarFicha(interaction, obj, { aviso = null, pagina = 0 } = {}) {
    await responderPantallaAdmin(interaction, () => vistas.buildFicha(obj, { aviso, pagina, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

async function noExiste(interaction) {
    await responderPantallaAdmin(
        interaction,
        () =>
            vistas.buildErrorCatalogo("❌ Ese objeto ya no existe.", {
                volverId: `${vistas.PAGINAS}0`,
                volverEtiqueta: "◀ Catálogo",
                gremio: gremioDe(interaction),
            }),
        { edicion: true },
    );
}

async function abrirFicha(interaction, objetoId) {
    const obj = vistas.objetoVista(objetoId);
    if (!obj) return noExiste(interaction);
    return mostrarFicha(interaction, obj);
}

async function modalDeObjeto(interaction, objetoId, construir) {
    const obj = vistas.objetoVista(objetoId);
    if (!obj) return noExiste(interaction);
    return interaction.showModal(construir(obj.id));
}

async function confirmarEliminar(interaction, objetoId) {
    const obj = vistas.objetoVista(objetoId);
    if (!obj) return noExiste(interaction);
    const pagina = vistas.paginaDeObjeto(obj.id);
    return responderPantallaAdmin(interaction, () => vistas.buildConfirmarEliminar(obj, { pagina, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

async function eliminarConfirmado(interaction, objetoId) {
    const obj = vistas.objetoVista(objetoId);
    if (!obj) return noExiste(interaction);
    const pagina = vistas.paginaDeObjeto(obj.id);
    const r = eliminarObjeto(interaction, obj);
    if (r.error) {
        return responderPantallaAdmin(
            interaction,
            () =>
                vistas.buildErrorCatalogo(`❌ ${r.error}`, {
                    volverId: vistas.idFicha(obj.id),
                    volverEtiqueta: "◀ Ficha",
                    gremio: gremioDe(interaction),
                }),
            { edicion: true },
        );
    }
    return mostrarLista(interaction, pagina, r.aviso);
}

async function atenderFicha(interaction, id) {
    const verId = paginaDeId(vistas.PREFIJO_VER, id);
    if (verId !== null) {
        await abrirFicha(interaction, verId);
        return true;
    }
    const paginaFicha = new RegExp(`^${vistas.PREFIJO_FICHA}(\\d+)_(\\d+)$`).exec(id);
    if (paginaFicha) {
        const obj = vistas.objetoVista(paginaFicha[1]);
        if (!obj) await noExiste(interaction);
        else await mostrarFicha(interaction, obj, { pagina: Number(paginaFicha[2]) });
        return true;
    }
    const editar = paginaDeId(vistas.PREFIJO_EDITAR, id);
    if (editar !== null) {
        await modalDeObjeto(interaction, editar, modalEditar);
        return true;
    }
    const vender = paginaDeId(vistas.PREFIJO_VENDER, id);
    if (vender !== null) {
        await modalDeObjeto(interaction, vender, modalVender);
        return true;
    }
    const quitar = paginaDeId(vistas.PREFIJO_QUITAR, id);
    if (quitar !== null) {
        await modalDeObjeto(interaction, quitar, modalQuitar);
        return true;
    }
    const eliminar = paginaDeId(vistas.PREFIJO_ELIMINAR, id);
    if (eliminar !== null) {
        await confirmarEliminar(interaction, eliminar);
        return true;
    }
    const eliminarOk = paginaDeId(vistas.PREFIJO_ELIMINAR_OK, id);
    if (eliminarOk !== null) {
        await eliminarConfirmado(interaction, eliminarOk);
        return true;
    }
    const eliminarNo = paginaDeId(vistas.PREFIJO_ELIMINAR_NO, id);
    if (eliminarNo !== null) {
        await abrirFicha(interaction, eliminarNo);
        return true;
    }
    return false;
}

async function atenderLista(interaction, id) {
    if (id === "paneladmin_cat_home") {
        await mostrarLista(interaction, 0);
        return true;
    }
    const pagina = paginaDeId(vistas.PAGINAS, id);
    if (pagina !== null) {
        await mostrarLista(interaction, pagina);
        return true;
    }
    if (id.startsWith(vistas.PAGINAS_LEGACY)) {
        const n = parseInt(id.slice(vistas.PAGINAS_LEGACY.length), 10);
        await mostrarLista(interaction, Number.isFinite(n) && n > 1 ? n - 1 : 0);
        return true;
    }
    return false;
}

async function handleCatalogoButton(interaction) {
    const id = interaction.customId;
    if (await atenderLista(interaction, id)) return true;
    if (await atenderFicha(interaction, id)) return true;
    if (MODALES[id]) {
        await interaction.showModal(MODALES[id]());
        return true;
    }
    return extras.boton(interaction);
}

// Lee un campo del formulario; si el modal no lo tiene, devuelve cadena vacía.
function leerCampo(interaction, campo) {
    try {
        return interaction.fields.getTextInputValue(campo).trim();
    } catch {
        return "";
    }
}

function crearObjeto(interaction) {
    const v = (campo) => leerCampo(interaction, campo);
    const tipo = opcionElegida(interaction.fields, "tipo").toLowerCase();
    if (!TIPOS.includes(tipo)) return { error: `El tipo tiene que ser ${TIPOS.join(", ")}.` };
    const extra = v("extra");
    // Los consumibles hacen su efecto al usarlos; los coleccionables, con solo tenerlos (antirrobo/trampa).
    const efecto = tipo === "consumible" || tipo === "coleccionable" ? extra || null : null;
    const rolId = tipo === "rol" ? idRol(extra) : null;
    const errorEfecto = validarEfecto(efecto);
    if (errorEfecto) return { error: errorEfecto };
    const r = repo.crearObjeto(v("nombre"), v("descripcion"), v("imagen") || null, tipo, rolId, efecto);
    auditar(interaction, "objeto.create", { id: r.lastInsertRowid, nombre: v("nombre"), tipo, rolId, efecto });
    return {
        aviso: `✅ Objeto **#${r.lastInsertRowid} ${v("nombre")}** creado. Ponlo a la venta con 🏷️.`,
        objetoId: Number(r.lastInsertRowid),
    };
}

function editarObjeto(interaction, obj) {
    const v = (campo) => leerCampo(interaction, campo);
    const campo = opcionElegida(interaction.fields, "campo").toLowerCase();
    if (!CAMPOS.includes(campo)) return { error: `Campo desconocido. Puede ser: ${CAMPOS.join(", ")}.` };
    let valor = v("valor") || null;
    if (campo === "tipo" && valor && !TIPOS.includes(valor.toLowerCase())) return { error: `El tipo tiene que ser ${TIPOS.join(", ")}.` };
    if (campo === "efecto" && validarEfecto(valor)) return { error: validarEfecto(valor) };
    if ((campo === "nombre" || campo === "descripcion") && !valor) return { error: `El ${campo} no puede quedar vacío.` };
    if (campo === "unico") valor = ["si", "sí", "1", "true"].includes(String(valor).toLowerCase()) ? 1 : 0;
    if (campo === "rol") valor = idRol(valor);
    const columna = campo === "rol" ? "rolId" : campo;
    repo.editarCampoObjeto(columna, valor, obj.id);
    auditar(interaction, "objeto.edit", { id: obj.id, campo, antes: obj[columna], valor });
    return { aviso: `✏️ **#${obj.id} ${obj.nombre}**: ${campo} actualizado.` };
}

function eliminarObjeto(interaction, obj) {
    if (repo.alguienTieneObjeto(obj.id)) return { error: "No se puede eliminar: alguien lo tiene en su inventario." };
    if (repo.objetoEstaEnVenta(obj.id)) return { error: "No se puede eliminar: está a la venta (quítalo antes con ❌)." };
    repo.borrarObjeto(obj.id);
    auditar(interaction, "objeto.delete", { id: obj.id, nombre: obj.nombre });
    return { aviso: `🗑️ Objeto **${obj.nombre}** eliminado.` };
}

function venderObjeto(interaction, obj) {
    const v = (campo) => leerCampo(interaction, campo);
    const precio = parseInt(v("precio"), 10);
    const stockTxt = v("stock");
    const stock = stockTxt === "" ? null : parseInt(stockTxt, 10);
    if (!Number.isInteger(precio) || precio < 0) return { error: "El precio tiene que ser un número (0 o más)." };
    if (stock !== null && (!Number.isInteger(stock) || stock < 0))
        return { error: "El stock tiene que ser un número, o vacío para ilimitado." };
    const enVenta = repo.ventaDeObjeto(obj.id);
    if (enVenta) {
        repo.cambiarVenta(precio, stock, enVenta.id);
        auditar(interaction, "tienda.item.edit", {
            tiendaId: enVenta.id,
            antes: { precio: enVenta.precio, stock: enVenta.stock },
            precio,
            stock,
        });
    } else {
        repo.ponerEnVenta(obj.id, precio, stock);
        auditar(interaction, "tienda.item.add", { objetoId: obj.id, nombre: obj.nombre, precio, stock });
    }
    return { aviso: `🏷️ **${obj.nombre}** a la venta por ${precio} 🪙 (stock ${stock ?? "ilimitado"}).` };
}

function quitarDeVenta(interaction, obj) {
    const r = repo.quitarDeVenta(obj.id);
    if (!r.changes) return { error: "Ese objeto no estaba a la venta." };
    auditar(interaction, "tienda.item.remove", { objetoId: obj.id, nombre: obj.nombre });
    return { aviso: `❌ **${obj.nombre}** ya no está a la venta.` };
}

// Aplica el formulario y devuelve el aviso para el panel (o { error }).
function aplicar(interaction) {
    const id = interaction.customId;
    const objetoId = parseInt(leerCampo(interaction, "id"), 10);
    const obj = Number.isInteger(objetoId) ? repo.objetoPorId(objetoId) : null;

    if (id === "paneladmin_cat_crear_modal") return crearObjeto(interaction);
    if (!obj) return { error: "No existe un objeto con ese ID." };
    if (id === "paneladmin_cat_editar_modal") return editarObjeto(interaction, obj);
    if (id === "paneladmin_cat_eliminar_modal") return eliminarObjeto(interaction, obj);
    if (id === "paneladmin_cat_vender_modal") return venderObjeto(interaction, obj);
    if (id === "paneladmin_cat_quitar_modal") return quitarDeVenta(interaction, obj);
    return null;
}

async function responderErrorModal(interaction, customId, objAntes, error) {
    const gremio = gremioDe(interaction);
    const desdeFicha = customId !== "paneladmin_cat_crear_modal" && Boolean(objAntes);
    const volverId = desdeFicha ? vistas.idFicha(objAntes.id) : `${vistas.PAGINAS}0`;
    const volverEtiqueta = desdeFicha ? "◀ Ficha" : "◀ Catálogo";
    await responderFormulario(interaction, () => vistas.buildErrorCatalogo(`❌ ${error}`, { volverId, volverEtiqueta, gremio }));
}

async function responderResultadoModal(interaction, customId, objAntes, paginaAntes, r) {
    if (customId === "paneladmin_cat_eliminar_modal") {
        await responderFormulario(interaction, () =>
            vistas.buildCatalogo({ pagina: paginaAntes, aviso: r.aviso, gremio: gremioDe(interaction) }),
        );
        return;
    }
    const objetoId = r.objetoId ?? objAntes?.id;
    const objDespues = objetoId ? vistas.objetoVista(objetoId) : null;
    if (!objDespues) {
        await responderFormulario(interaction, () => vistas.buildCatalogo({ pagina: 0, aviso: r.aviso, gremio: gremioDe(interaction) }));
        return;
    }
    await responderFormulario(interaction, () => vistas.buildFicha(objDespues, { aviso: r.aviso, gremio: gremioDe(interaction) }));
}

async function handleCatalogoModal(interaction) {
    const id = interaction.customId;
    if (!id.startsWith("paneladmin_cat_")) return false;
    if (await extras.modal(interaction)) return true;
    const objetoId = parseInt(leerCampo(interaction, "id"), 10);
    const objAntes = Number.isInteger(objetoId) ? repo.objetoPorId(objetoId) : null;
    // Lo que cambia un objeto a la venta (precio, stock): se mira antes y después para avisar a quien lo sigue (#404).
    const venta = id === "paneladmin_cat_vender_modal" ? repo.ventaDeObjeto(objetoId) : null;
    const antes = venta ? tienda.itemTienda(venta.id) : null;
    const paginaAntes = id === "paneladmin_cat_eliminar_modal" && objAntes ? vistas.paginaDeObjeto(objAntes.id) : 0;
    const r = aplicar(interaction);
    if (!r) return false;
    if (r.error) {
        await responderErrorModal(interaction, id, objAntes, r.error);
        return true;
    }
    if (antes) await extras.avisarSeguidores(interaction.client, antes, tienda.itemTienda(antes.tiendaId));
    await responderResultadoModal(interaction, id, objAntes, paginaAntes, r);
    return true;
}

module.exports = { handleCatalogoButton, handleCatalogoModal };
