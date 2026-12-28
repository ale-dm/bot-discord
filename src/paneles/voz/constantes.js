// 🎙️ Constantes del panel /voz (#965, #969): colores, ids propios (voz_*) y límites del mensaje privado de la cola.
const COLOR_AZUL = 0x3498db;
const PREFIJO_BOTON = "voz_";
const PREFIJO_MODAL = "voz_modal_";
const MAX_COLA = 15;
const MAX_AUTOR = 32;
const MAX_TEXTO_COLA = 70;
const PANEL_ANTIGUO = "Este panel de /voz es antiguo. Abre /voz de nuevo.";
const IDS = {
    decir: "voz_decir",
    probar: "voz_probar",
    probarSoltar: "voz_probar_soltar_",
    repetir: "voz_repetir",
    cola: "voz_cola",
    sonidos: "voz_sonidos",
    saltar: "voz_saltar_",
    modalDecir: "voz_modal_decir",
    modalProbar: "voz_modal_probar",
    entrar: "voz_entrar",
    elegir: "voz_elegir",
    salir: "voz_salir",
    mas: "voz_mas_",
    modalElegir: "voz_modal_elegir",
    guardia: "voz_guardia",
    miVoz: "voz_mi_voz",
    modalMiVoz: "voz_modal_mi_voz",
    frases: "voz_frases",
    frasesMenu: "voz_frases_menu",
    frasesGuardar: "voz_frases_guardar",
    frasesLanzar: "voz_frases_lanzar_",
    frasesBorrar: "voz_frases_borrar_",
    modalFrases: "voz_modal_frases",
    sonidoGuardar: "voz_guardar_sonido_",
    modalSonido: "voz_modal_guardar_sonido_",
    guardiaMover: "voz_guardia_mover",
    guardiaElegir: "voz_guardia_elegir",
    guardiaDejar: "voz_guardia_dejar",
    modalGuardia: "voz_modal_guardia",
    escuchar: "voz_escuchar",
    escucharOtro: "voz_escuchar_otro",
    conversacion: "voz_conversacion",
    modalEscuchar: "voz_modal_escuchar",
    modalConversacion: "voz_modal_conversacion",
};

module.exports = {
    COLOR_AZUL,
    PREFIJO_BOTON,
    PREFIJO_MODAL,
    MAX_COLA,
    MAX_AUTOR,
    MAX_TEXTO_COLA,
    PANEL_ANTIGUO,
    IDS,
};
