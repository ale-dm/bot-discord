# Tareas

Cosas que hay que **hacer a mano** (no son cambios de código): desplegar y comprobar en Discord. Los errores pendientes están en [ERRORES.md](ERRORES.md), la deuda técnica en [DEUDA_TECNICA.md](DEUDA_TECNICA.md) y
las ideas en [FEATURES.md](FEATURES.md).

La reorganización de paneles y las fases 1 a 12 del [plan de issues](PLAN_ISSUES.md) ya están hechas y probadas;
las pruebas del panel clásico de sonidos se quitaron al retirarse (#856). Lo que queda aquí son las pruebas
manuales pendientes de lo desplegado y de lo que entra en cada release.

| ID | Tarea | Prioridad |
|---|---|---|
| [T-02](#t-02-desplegar-y-probar-en-discord) | Desplegar y probar en Discord | 🔴 Alta |
| [T-03](#t-03-comprobar-en-discord-los-refactors-de-la-auditoría) | Comprobar en Discord los refactors de la auditoría (#243, #244). ✅ Confirmada por el usuario y liberada a `main` | ✅ Hecha |
| [T-04](#t-04-comprobar-en-discord-los-refactors-de-tamaño-y-el-resumen-del-ranking) | Comprobar en Discord los refactors de tamaño y el resumen del ranking | 🔴 Alta |
| [T-05](#t-05-revisar-modelos-de-gemini-y-dependencias) | Revisar modelos de Gemini y dependencias | 🟡 Media |
| [T-06](#t-06-probar-en-discord-las-fases-1-a-12-del-plan-restante) | Probar en Discord lo hecho en las fases 1 a 12 del plan restante. ✅ Probado por el usuario y liberado a `main` (fases 1-12, #496/#497 y voz #499/#500); issues cerradas | ✅ Hecha |
| [T-07](#t-07-probar-en-discord-los-equipos-favoritos) | Probar en Discord los equipos favoritos | 🟡 Media |
| [T-08](#t-08-probar-en-discord-el-seguro-antirrobo) | Probar en Discord el seguro antirrobo | 🟡 Media |
| [T-09](#t-09-probar-en-discord-el-depósito-a-plazo) | Probar en Discord el depósito a plazo | 🟡 Media |
| [T-10](#t-10-probar-en-discord-los-autoroles) | Probar en Discord los autoroles | 🟡 Media |
| [T-11](#t-11-probar-en-discord-los-sorteos-programados) | Probar en Discord los sorteos programados | 🟡 Media |
| [T-12](#t-12-probar-en-discord-la-guardia-del-duende) | Probar en Discord la guardia del Duende | 🟡 Media |
| [T-13](#t-13-probar-en-discord-el-feed-de-reseñas) | Probar en Discord el feed de reseñas | 🟡 Media |
| [T-14](#t-14-probar-en-discord-mi-cine) | Probar en Discord Mi cine | 🟡 Media |
| [T-15](#t-15-probar-en-discord-la-ruleta-de-películas) | Probar en Discord la ruleta de películas | 🟡 Media |
| [T-16](#t-16-probar-en-discord-los-tickets-de-soporte) | Probar en Discord los tickets de soporte | 🟡 Media |
| [T-17](#t-17-probar-en-discord-ambos-marcan-y-doble-oportunidad) | Probar en Discord ambos marcan y doble oportunidad | 🟡 Media |
| [T-18](#t-18-probar-en-discord-los-roles-temporales) | Probar en Discord los roles temporales | 🟡 Media |
| [T-21](#t-21-probar-en-discord-las-estadísticas-del-servidor) | Probar en Discord las estadísticas del servidor | 🟡 Media |
| [T-19](#t-19-probar-en-discord-los-avisos-y-strikes) | Probar en Discord los avisos y strikes | 🟡 Media |
| [T-20](#t-20-probar-en-discord-el-calendario) | Probar en Discord el calendario | 🟡 Media |
| [T-22](#t-22-probar-en-discord-el-cash-out) | Probar en Discord el cash-out | 🟡 Media |
| [T-23](#t-23-probar-en-discord-las-apuestas-de-sistema) | Probar en Discord las apuestas de sistema | 🟡 Media |
| [T-24](#t-24-probar-en-discord-el-exchange-de-apuestas) | Probar en Discord el exchange de apuestas | 🟡 Media |
| [T-25](#t-25-probar-en-discord-las-elecciones-a-la-presidencia) | Probar en Discord las elecciones a la presidencia | 🟡 Media |
| [T-26](#t-26-probar-en-discord-las-listas-de-películas) | Probar en Discord las listas de películas | 🟡 Media |
| [T-27](#t-27-probar-en-discord-la-lotería-semanal) | Probar en Discord la lotería semanal | 🟡 Media |
| [T-28](#t-28-probar-en-discord-las-subastas) | Probar en Discord las subastas | 🟡 Media |
| [T-29](#t-29-probar-en-discord-los-préstamos-entre-jugadores) | Probar en Discord los préstamos entre jugadores | 🟡 Media |
| [T-30](#t-30-probar-en-discord-los-encargos-semanales) | Probar en Discord los encargos semanales | 🟡 Media |
| [T-31](#t-31-probar-en-discord-los-torneos-de-casino) | Probar en Discord los torneos de casino | 🟡 Media |
| [T-32](#t-32-probar-en-discord-las-carreras) | Probar en Discord las carreras | 🟡 Media |
| [T-33](#t-33-probar-en-discord-el-bingo) | Probar en Discord el bingo | 🟡 Media |
| [T-34](#t-34-probar-en-discord-la-recompensa-por-invitar) | Probar en Discord la recompensa por invitar | 🟡 Media |
| [T-35](#t-35-probar-en-discord-el-póker) | Probar en Discord el póker | 🟡 Media |
| [T-36](#t-36-probar-la-ia-híbrida-gemini--opencode-de-fondo) | Probar la IA híbrida: Gemini + OpenCode de fondo | 🔴 Alta |
| [T-37](#t-37-probar-en-discord-el-sonido-de-entrada) | Probar en Discord el sonido de entrada | 🟡 Media |
| [T-39](#t-39-probar-en-discord-los-sonidos-a-la-vez) | Probar en Discord los sonidos a la vez | 🟡 Media |
| [T-44](#t-44-probar-en-discord-los-botones-de-conectar) | Probar en Discord los botones de conectar del panel /voz | 🟡 Media |
| [T-45](#t-45-probar-en-discord-la-xp-por-sonidos) | Probar en Discord la XP por sonidos | 🟡 Media |
| [T-46](#t-46-probar-en-discord-el-color-de-nombre--en-perfil) | Probar en Discord el color de nombre (🎨 en /perfil) | 🟡 Media |
| [T-47](#t-47-probar-en-discord-conectar-aviso-gente-y-ventajas-650-651-797) | Probar en Discord conectar desde /voz: aviso, gente y ventajas (#650, #651, #797) | 🟡 Media |
| [T-48](#t-48-probar-en-discord-las-ventajas-por-nivel-y-el-panel-admin) | Probar en Discord las ventajas por nivel y el panel admin | 🟡 Media |
| [T-49](#t-49-probar-en-discord-escuchar-en-privado-757) | Probar en Discord escuchar en privado (#757) | 🟡 Media |
| [T-56](#t-56-probar-en-discord-el-volumen-general-guardado-857) | Probar en Discord el volumen general guardado (#857) | 🟡 Media |
| [T-57](#t-57-probar-en-discord-sonidos-en-móvil-y-escritorio-858) | Probar en Discord /sonidos en móvil y escritorio (#858) | 🟡 Media |
| [T-58](#t-58-probar-en-discord-myinstants-en-el-panel-de-sonidos-859) | Probar en Discord MyInstants en el panel de sonidos (#859) | 🟡 Media |
| [T-59](#t-59-probar-en-discord--opciones-del-panel-de-sonidos-en-v2-860) | Probar en Discord ⚙️ Opciones del panel de sonidos en V2 (#860) | 🟡 Media |
| [T-60](#t-60-probar-en-discord-mi-entrada-favoritos-y-escuchar-en-privado-en-el-panel-de-sonidos-861) | Probar en Discord Mi entrada, Favoritos y Escuchar en privado en el panel de sonidos (#861) | 🟡 Media |
| [T-61](#t-61-probar-en-discord-sonidos-como-panel-nuevo-y-los-paneles-anteriores-891) | Probar en Discord /sonidos como panel nuevo y los paneles anteriores (#891) | 🟡 Media |
| [T-62](#t-62-probar-en-discord-tu-puesto-al-final-de-los-rankings-de-perfil-693) | Probar en Discord tu puesto al final de los rankings de /perfil (#693) | 🟡 Media |
| [T-63](#t-63-probar-en-discord-el-ranking-de-horas-en-voz-en-perfil-695) | Probar en Discord el ranking de horas en voz en /perfil (#695) | 🟡 Media |
| [T-64](#t-64-probar-en-discord-navegar-por-los-logros-de-perfil-665) | Probar en Discord navegar por los logros de /perfil (#665) | 🟡 Media |
| [T-65](#t-65-probar-en-discord-la-búsqueda-de-logros-por-nombre-688) | Probar en Discord la búsqueda de logros por nombre (#688) | 🟡 Media |
| [T-66](#t-66-probar-en-discord-las-horas-de-voz-del-mes-en-perfil-686) | Probar en Discord las horas de voz del mes en /perfil (#686) | 🟡 Media |
| [T-67](#t-67-probar-en-discord-el-resumen-mensual-de-actividad-697) | Probar en Discord el resumen mensual de actividad (#697) | 🟡 Media |
| [T-68](#t-68-probar-en-discord-el-porcentaje-de-rareza-de-los-logros-689) | Probar en Discord el porcentaje de rareza de los logros (#689) | 🟡 Media |
| [T-69](#t-69-probar-en-discord-la-estimación-para-subir-de-nivel-en-perfil-687) | Probar en Discord la estimación para subir de nivel en /perfil (#687) | 🟡 Media |
| [T-70](#t-70-probar-en-discord-comparar-dos-perfiles-en-perfil-683) | Probar en Discord comparar dos perfiles en /perfil (#683) | 🟡 Media |
| [T-71](#t-71-probar-en-discord-la-gráfica-de-xp-de-30-días-en-perfil-685) | Probar en Discord la gráfica de XP de 30 días en /perfil (#685) | 🟡 Media |
| [T-72](#t-72-probar-en-discord-la-vitrina-de-logros-de-perfil-690) | Probar en Discord la vitrina de logros de /perfil (#690) | 🟡 Media |
| [T-73](#t-73-probar-en-discord-el-límite-de-memoria-y-la-espera-de-los-sonidos-881) | Probar en Discord el límite de memoria y la espera de los sonidos (#881) | 🟡 Media |
| [T-75](#t-75-probar-en-discord-el-volumen-exacto-en--opciones-852) | Probar en Discord el volumen exacto en ⚙️ Opciones (#852) | 🟡 Media |
| [T-76](#t-76-probar-en-discord--buscar-sonido-en--opciones-853) | Probar en Discord 🔍 Buscar sonido en ⚙️ Opciones (#853) | 🟡 Media |
| [T-77](#t-77-probar-en-discord-el-sonido-de-salida-854) | Probar en Discord el sonido de salida (#854) | 🟡 Media |
| [T-78](#t-78-probar-en-discord--historial-en--opciones-758) | Probar en Discord 🕘 Historial en ⚙️ Opciones (#758) | 🟡 Media |
| [T-79](#t-79-probar-en-discord--efecto-del-siguiente-sonido-en--opciones-761-656) | Probar en Discord 🎚️ Efecto del siguiente sonido en ⚙️ Opciones (#761, #656) | 🟡 Media |
| [T-80](#t-80-probar-en-discord--modo-caos-en-sonidos-754) | Probar en Discord 🎲 Modo caos en /sonidos (#754) | 🟡 Media |
| [T-81](#t-81-probar-en-discord--que-venga-el-bot-en--opciones-653) | Probar en Discord 🤖 Que venga el bot en ⚙️ Opciones (#653) | 🟡 Media |
| [T-82](#t-82-probar-en-discord-el-duende-cita-el-mensaje-671) | Probar en Discord el Duende cita el mensaje (#671) | 🟡 Media |
| [T-83](#t-83-probar-en-discord-el-duende-usa-el-mensaje-citado-672) | Probar en Discord el Duende usa el mensaje citado (#672) | 🟡 Media |
| [T-84](#t-84-probar-en-discord-el-duende-pone-sonidos-del-panel-673) | Probar en Discord el Duende pone sonidos del panel (#673) | 🟡 Media |
| [T-85](#t-85-probar-en-discord-el-duende-entra-y-sale-del-canal-de-voz-674) | Probar en Discord el Duende entra y sale del canal de voz (#674) | 🟡 Media |
| [T-86](#t-86-probar-en-discord-las-respuestas-del-duende-no-notifican-roles-ni-everyone) | Probar en Discord las respuestas del Duende no notifican roles ni @everyone | 🟡 Media |
| [T-87](#t-87-probar-en-discord-el-cupo-personal-de-respuestas-del-duende-661) | Probar en Discord el cupo personal de respuestas del Duende (#661) | 🟡 Media |
| [T-88](#t-88-probar-en-discord-callar-al-duende-en-un-canal-668) | Probar en Discord callar al Duende en un canal (#668) | 🟡 Media |
| [T-89](#t-89-probar-en-discord-la-probabilidad-del-duende-por-canal-670) | Probar en Discord la probabilidad del Duende por canal (#670) | 🟡 Media |
| [T-90](#t-90-probar-en-discord-borrar-una-respuesta-del-duende-con--669) | Probar en Discord borrar una respuesta del Duende con 👎 (#669) | 🟡 Media |
| [T-91](#t-91-probar-en-discord-que-las-devoluciones-vuelven-al-dinero-negro) | Probar en Discord que las devoluciones vuelven al dinero negro | 🟡 Media |
| [T-92](#t-92-probar-en-discord-los-premios-automáticos-de-logros-encargos-y-pase-961) | Probar en Discord los premios automáticos de logros, encargos y pase (#961) | 🟡 Media |
| [T-93](#t-93-probar-en-discord-tts-en-una-cola-mezclada-con-los-sonidos-963) | Probar en Discord `/voz` en una cola mezclada con los sonidos (#963) | 🟡 Media |
| [T-94](#t-94-probar-en-discord-decir-en-la-cola-de-lecturas-964) | Probar en Discord 🗣️ Decir en la cola de lecturas (#964) | 🟡 Media |
| [T-95](#t-95-probar-en-discord-el-panel-voz-965) | Probar en Discord el panel `/voz` (#965) | 🟡 Media |
| [T-96](#t-96-probar-en-discord-conectar-desde-el-panel-voz-969) | Probar en Discord conectar desde el panel `/voz` (#969) | 🟡 Media |
| [T-97](#t-97-probar-en-discord-la-guardia-desde-el-panel-voz-970) | Probar en Discord la guardia desde el panel `/voz` (#970) | 🟡 Media |
| [T-98](#t-98-probar-en-discord-escuchar-y-conversación-desde-el-panel-voz-971) | Probar en Discord escuchar y conversación desde el panel `/voz` (#971) | 🟡 Media |
| [T-99](#t-99-probar-en-discord-la-velocidad-en-cada-lectura-de-voz-699) | Probar en Discord la velocidad en cada lectura de `/voz` (#699) | 🟡 Media |
| [T-100](#t-100-probar-en-discord-mi-voz-favorita-698) | Probar en Discord ⚙️ Mi voz y la voz favorita (#698) | 🟡 Media |
| [T-101](#t-101-probar-en-discord-repetir-una-lectura-de-voz-663) | Probar en Discord 🔁 Repetir una lectura de `/voz` (#663) | 🟡 Media |
| [T-102](#t-102-probar-en-discord--probar-una-frase-en-privado-702) | Probar en Discord 🎧 Probar una frase en privado (#702) | 🟡 Media |
| [T-103](#t-103-probar-en-discord--frases-guardadas-en-voz-705) | Probar en Discord ⭐ Frases guardadas en `/voz` (#705) | 🟡 Media |
| [T-104](#t-104-probar-en-discord--guardar-una-lectura-de-voz-como-sonido-706) | Probar en Discord 💾 Guardar una lectura de `/voz` como sonido (#706) | 🟡 Media |
| [T-106](#t-106-probar-en-discord-los-efectos-en-las-lecturas-de-voz-710) | Probar en Discord 🎚️ Efectos en las lecturas de `/voz` (#710) | 🟡 Media |
| [T-107](#t-107-probar-en-discord-el-sonido-delante-de-la-frase-en-voz-711) | Probar en Discord el sonido delante de la frase en `/voz` (#711) | 🟡 Media |
| [T-108](#t-108-probar-en-discord-la-conversación-gratis-por-turnos-en-voz-713) | Probar en Discord la conversación gratis por turnos en `/voz` (#713) | 🟡 Media |
| [T-109](#t-109-probar-en-discord-quién-puede-colgar-la-conversación-de-voz-715) | Probar en Discord quién puede colgar la conversación de `/voz` (#715) | 🟡 Media |
| [T-110](#t-110-probar-en-discord-los-avisos-públicos-de-la-conversación-de-voz-714) | Probar en Discord los avisos públicos de la conversación de `/voz` (#714) | 🟡 Media |
| [T-111](#t-111-probar-en-discord-elegir-personalidad-al-empezar-la-conversación-de-voz-716) | Probar en Discord elegir personalidad al empezar la conversación de `/voz` (#716) | 🟡 Media |
| [T-112](#t-112-probar-en-discord-el-aviso-antes-del-tope-de-duración-de-la-conversación-de-voz-717) | Probar en Discord el aviso antes del tope de duración de la conversación de `/voz` (#717) | 🟡 Media |
| [T-113](#t-113-probar-en-discord-el-perfil-privado-992) | Probar en Discord el perfil privado (#992) | 🟡 Media |
| [T-114](#t-114-probar-en-discord-el-menú-contextual-ver-perfil-990) | Probar en Discord el menú contextual «Ver perfil» (#990) | 🟡 Media |
| [T-115](#t-115-probar-en-discord--últimos-conseguidos-en--logros-993) | Probar en Discord 🕒 Últimos conseguidos en 🏅 Logros (#993) | 🟡 Media |
| [T-116](#t-116-probar-en-discord-rankings-sin-quien-ya-no-está-en-el-servidor-991) | Probar en Discord rankings sin quien ya no está en el servidor (#991) | 🟡 Media |
| [T-117](#t-117-probar-en-discord-juegos-pasa-a-casino-1015) | Probar en Discord `/juegos` pasa a `/casino` (#1015) | 🟡 Media |
| [T-118](#t-118-probar-en-discord-casino-en-components-v2-1005) | Probar en Discord `/casino` en Components V2 (#1005) | 🟡 Media |
| [T-119](#t-119-probar-en-discord-salas-dentro-de-casino-1016) | Probar en Discord salas dentro de `/casino` (#1016) | 🟡 Media |
| [T-120](#t-120-probar-en-discord-el-blackjack-con-la-mesa-dibujada-1006) | Probar en Discord el blackjack con la mesa dibujada (#1006) | 🟡 Media |
| [T-121](#t-121-probar-en-discord-la-ruleta-con-la-rueda-dibujada-1007) | Probar en Discord la ruleta con la rueda dibujada (#1007) | 🟡 Media |
| [T-122](#t-122-probar-en-discord-la-tragaperras-con-carretes-dibujados-1008) | Probar en Discord la tragaperras con carretes dibujados (#1008) | 🟡 Media |
| [T-123](#t-123-probar-en-discord-adivinar-rasca-ppt-y-doble-o-nada-dibujados-1009) | Probar en Discord adivinar, rasca, PPT y doble o nada dibujados (#1009) | 🟡 Media |
| [T-124](#t-124-probar-en-discord-la-portada-y-las-pantallas-nuevas-del-casino-1010) | Probar en Discord la portada y las pantallas nuevas del casino (#1010) | 🟡 Media |
| [T-125](#t-125-probar-en-discord-las-apuestas-y-la-quiniela-con-el-panel-nuevo-1011) | Probar en Discord las apuestas y la quiniela con el panel nuevo (#1011) | 🟡 Media |
| [T-126](#t-126-probar-en-discord-retos-y-lo-mío-con-el-panel-nuevo-1012) | Probar en Discord retos y Lo mío con el panel nuevo (#1012) | 🟡 Media |
| [T-127](#t-127-probar-en-discord-bingo-y-carreras-dibujados-1018) | Probar en Discord bingo y carreras dibujados (#1018) | 🟡 Media |
| [T-128](#t-128-probar-en-discord-póker-y-torneo-dibujados-1019) | Probar en Discord póker y torneo dibujados (#1019) | 🟡 Media |
| [T-129](#t-129-probar-en-discord-devoluciones-de-retos-y-entradas-bloqueadas-1043-1047) | Probar en Discord devoluciones de retos y entradas bloqueadas (#1043, #1047) | 🟡 Media |
| [T-130](#t-130-probar-en-discord-el-seguro-del-blackjack-y-la-respuesta-inicial-1044-1046) | Probar en Discord el seguro del blackjack y la respuesta inicial (#1044, #1046) | 🟡 Media |
| [T-131](#t-131-probar-en-discord-el-doble-clic-en-rasca-ppt-y-ppt-al-mejor-de-3-1045-1048) | Probar en Discord el doble clic en rasca, PPT y PPT al mejor de 3 (#1045, #1048) | 🟡 Media |
| [T-132](#t-132-probar-en-discord--perfil-desde-la-portada-del-casino-1041) | Probar en Discord ◄ Perfil desde la portada del casino (#1041) | 🟡 Media |

| [T-133](#t-133-probar-en-discord-la-tragaperras-con-gif-por-tirada-1040) | Probar en Discord la tragaperras con GIF por tirada (#1040) | 🟡 Media |
| [T-134](#t-134-probar-en-discord-que-apuestas-póker-bingo-y-la-portada-responden-a-tiempo-1049) | Probar en Discord que apuestas, póker, bingo y la portada responden a tiempo (#1049) | 🟡 Media |
| [T-135](#t-135-probar-en-discord-una-carrera-con-muchos-ganadores-1050) | Probar en Discord una carrera con muchos ganadores (#1050) | 🟡 Media |
| [T-137](#t-137-probar-en-discord-el-límite-de-pérdidas-y-los-retos-1058) | Probar en Discord el límite de pérdidas y los retos (#1058) | 🟡 Media |
| [T-138](#t-138-probar-en-discord-que-no-queda-pensando-al-fallar-tras-diferir-1059) | Probar en Discord que no queda «pensando…» al fallar tras diferir (#1059) | 🟡 Media |
| [T-139](#t-139-probar-en-discord-un-blackjack-natural-si-falla-la-respuesta-1060) | Probar en Discord un blackjack natural si falla la respuesta (#1060) | 🟡 Media |
| [T-140](#t-140-probar-en-discord-que-un-botón-antiguo-de-ppt-al-mejor-de-3-no-juega-dos-manos-1061) | Probar en Discord que un botón antiguo de PPT al mejor de 3 no juega dos manos (#1061) | 🟢 Baja |
| [T-141](#t-141-probar-en-discord-perfil-en-components-v2-1071) | Probar en Discord `/perfil` en Components V2 (#1071) | 🟡 Media |
| [T-142](#t-142-probar-en-discord-mis-ajustes-en-perfil-998) | Probar en Discord ⚙️ Mis ajustes en `/perfil` (#998) | 🟡 Media |
| [T-143](#t-143-probar-en-discord-presentación-cumpleaños-y-equipos-en-mis-ajustes-1072) | Probar en Discord presentación, cumpleaños y equipos en Mis ajustes (#1072) | 🟡 Media |
| [T-144](#t-144-probar-en-discord-el-pase-y-las-invitaciones-dentro-de-perfil-1073) | Probar en Discord el pase y las invitaciones dentro de `/perfil` (#1073) | 🟡 Media |
| [T-145](#t-145-probar-en-discord-el-ranking-xp-del-mes-de-perfil-996) | Probar en Discord el ranking XP del mes de `/perfil` (#996) | 🟡 Media |
| [T-146](#t-146-probar-en-discord-ocultar-la-economía-en-los-rankings-de-dinero-997) | Probar en Discord ocultar la economía en los rankings de dinero (#997) | 🟡 Media |
| [T-147](#t-147-probar-en-discord-pendiente-en-perfil-999) | Probar en Discord 📌 Pendiente en `/perfil` (#999) | 🟡 Media |
| [T-148](#t-148-probar-en-discord-la-tarjeta-y-las-cabeceras-de-perfil-684) | Probar en Discord la tarjeta y las cabeceras de `/perfil` (#684) | 🟡 Media |
| [T-150](#t-150-probar-en-discord-logros-economía-y-movimientos-dibujados-1075) | Probar en Discord logros, economía y movimientos dibujados (#1075) | 🟡 Media |
| [T-151](#t-151-probar-en-discord-recompensas-comparación-plex-y-vitrina-dibujados-1077) | Probar en Discord recompensas, comparación, Plex y vitrina dibujados (#1077) | 🟡 Media |
| [T-152](#t-152-probar-en-discord-la-tarjeta-según-el-rango-692) | Probar en Discord la tarjeta según el rango (#692) | 🟡 Media |
| [T-153](#t-153-probar-en-discord-los-récords-personales-de-perfil-995) | Probar en Discord los récords personales de `/perfil` (#995) | 🟡 Media |
| [T-154](#t-154-probar-en-discord-comparar-logros-en-perfil-994) | Probar en Discord comparar logros en `/perfil` (#994) | 🟡 Media |
| [T-155](#t-155-probar-en-discord-las-flechas-de-los-rankings-de-perfil-694) | Probar en Discord las flechas de los rankings de `/perfil` (#694) | 🟡 Media |
| [T-156](#t-156-probar-en-discord-que-los-canales-ignorados-no-suman-voz-1095) | Probar en Discord que los canales ignorados no suman voz (#1095) | 🟡 Media |
| [T-157](#t-157-probar-en-discord-perfil-sin-voz-registrada-1096) | Probar en Discord `/perfil` sin voz registrada (#1096) | 🟡 Media |
| [T-158](#t-158-probar-en-discord-economía-por-secciones-y-donut-animado-1257) | Probar en Discord economía por secciones y donut animado (#1257) | 🟡 Media |
| [T-159](#t-159-probar-en-discord-la-ficha-por-secciones-y-el-barrido-de-luz-1148) | Probar en Discord la ficha por secciones y el barrido de luz (#1148) | 🟡 Media |
| [T-160](#t-160-probar-en-discord-logros-logros-de-plex-vitrina-y-comparar-logros-1258) | Probar en Discord Logros, Logros de Plex, Vitrina y Comparar logros (#1258) | 🟡 Media |
| [T-161](#t-161-probar-en-discord-rankings-por-bloques-1259) | Probar en Discord Rankings por bloques (#1259) | 🟡 Media |
| [T-162](#t-162-probar-en-discord-el-pase-por-secciones-1260) | Probar en Discord el Pase por secciones (#1260) | 🟡 Media |
| [T-163](#t-163-probar-en-discord-el-menú-más-en-filas-1261) | Probar en Discord el menú Más en filas (#1261) | 🟡 Media |
| [T-164](#t-164-probar-en-discord-las-subpantallas-del-perfil-1262) | Probar en Discord las subpantallas del perfil (#1262) | 🟡 Media |
| [T-165](#t-165-probar-en-discord-las-subpantallas-de-economía-1263) | Probar en Discord las subpantallas de Economía (#1263) | 🟡 Media |
| [T-166](#t-166-probar-en-discord-la-tienda-en-components-v2-1312) | Probar en Discord la tienda en Components V2 (#1312) | 🟡 Media |
| [T-167](#t-167-probar-en-discord-las-subastas-en-components-v2-1313) | Probar en Discord las subastas en Components V2 (#1313) | 🟡 Media |
| [T-168](#t-168-probar-en-discord-los-préstamos-en-components-v2-1314) | Probar en Discord los préstamos en Components V2 (#1314) | 🟡 Media |
| [T-169](#t-169-probar-en-discord-la-propuesta-de-préstamo-del-duende-en-components-v2-1315) | Probar en Discord la propuesta de préstamo del Duende en Components V2 (#1315) | 🟡 Media |
| [T-171](#t-171-probar-en-discord-el-catálogo-de-la-tienda-por-filas-1317) | Probar en Discord el catálogo de la tienda por filas (#1317) | 🟡 Media |
| [T-172](#t-172-probar-en-discord-el-inventario-de-la-tienda-por-filas-1318) | Probar en Discord el inventario de la tienda por filas (#1318) | 🟡 Media |
| [T-173](#t-173-probar-en-discord-la-confirmación-de-compra-con-la-ficha-dibujada-1319) | Probar en Discord la confirmación de compra con la ficha dibujada (#1319) | 🟡 Media |
| [T-174](#t-174-probar-en-discord-el-mercado-y-gestionar-objetos-de-la-tienda-1320) | Probar en Discord el mercado y gestionar objetos de la tienda (#1320) | 🟡 Media |
| [T-175](#t-175-probar-en-discord-mis-compras-mis-deseos-y-su-aviso-1321) | Probar en Discord Mis compras, Mis deseos y su aviso (#1321) | 🟡 Media |
| [T-176](#t-176-probar-en-discord-la-lista-de-subastas-por-filas-1322) | Probar en Discord la lista de subastas por filas (#1322) | 🟡 Media |
| [T-177](#t-177-probar-en-discord-la-ficha-de-subastas-con-el-lote-dibujado-1323) | Probar en Discord la ficha de subastas con el lote dibujado (#1323) | 🟡 Media |
| [T-178](#t-178-probar-en-discord-la-portada-y-la-lista-de-préstamos-1324) | Probar en Discord la portada y la lista de préstamos (#1324) | 🟡 Media |
| [T-179](#t-179-probar-en-discord-la-ficha-y-el-dm-de-préstamo-con-dibujo-1325) | Probar en Discord la ficha y el DM de préstamo con dibujo (#1325) | 🟡 Media |
| [T-180](#t-180-probar-en-discord-el-barrido-de-luz-de-tienda-subastas-y-préstamos-1326) | Probar en Discord el barrido de luz de tienda, subastas y préstamos (#1326) | 🟡 Media |
| [T-181](#t-181-probar-en-discord-paneladmin-en-components-v2-1343) | Probar en Discord /paneladmin en Components V2 (#1343) | 🟡 Media |
| [T-182](#t-182-probar-en-discord-las-listas-y-textos-largos-del-paneladmin-1344) | Probar en Discord las listas y textos largos del /paneladmin (#1344) | 🟡 Media |
| [T-183](#t-183-probar-en-discord-la-portada-por-secciones-del-paneladmin-1346) | Probar en Discord la portada por secciones del /paneladmin (#1346) | 🟡 Media |
| [T-184](#t-184-probar-en-discord-el-banco-por-filas-del-paneladmin-1347) | Probar en Discord el banco por filas del /paneladmin (#1347) | 🟡 Media |
| [T-185](#t-185-probar-en-discord-el-historial-la-auditoría-y-las-confirmaciones-del-paneladmin-1348) | Probar en Discord historial, auditoría y confirmaciones del /paneladmin (#1348) | 🟡 Media |
| [T-186](#t-186-probar-en-discord-economía-y-más-economía-por-filas-del-paneladmin-1349) | Probar en Discord Economía y Más economía por filas del /paneladmin (#1349) | 🟡 Media |
| [T-187](#t-187-probar-en-discord-impuestos-patrimonio-meta-y-sueldos-del-paneladmin-1350) | Probar en Discord Impuestos, patrimonio, meta y sueldos del /paneladmin (#1350) | 🟡 Media |
| [T-188](#t-188-probar-en-discord-niveles-y-xp-por-secciones-y-filas-del-paneladmin-1351) | Probar en Discord Niveles y XP por secciones y filas del /paneladmin (#1351) | 🟡 Media |
| [T-189](#t-189-probar-en-discord-recompensas-y-ventajas-por-filas-del-paneladmin-1352) | Probar en Discord Recompensas y Ventajas por filas del /paneladmin (#1352) | 🟡 Media |
| [T-190](#t-190-probar-en-discord-config-global-mantenimiento-y-eventos-del-paneladmin-1353) | Probar en Discord Config Global, mantenimiento y eventos del /paneladmin (#1353) | 🟡 Media |
| [T-191](#t-191-probar-en-discord-duende-ia-tono-voz-y-probabilidad-por-canal-del-paneladmin-1354) | Probar en Discord Duende IA, tono, voz y probabilidad por canal del /paneladmin (#1354) | 🟡 Media |
| [T-192](#t-192-probar-en-discord-apodos-perfiles-y-pronunciación-del-paneladmin-1355) | Probar en Discord Apodos, Perfiles y Pronunciación del /paneladmin (#1355) | 🟡 Media |
| [T-193](#t-193-probar-en-discord-cripto-casino-tienda-acl-y-logros-del-paneladmin-1356) | Probar en Discord Cripto, Casino, Tienda, ACL y Logros del /paneladmin (#1356) | 🟡 Media |
| [T-194](#t-194-probar-en-discord-sugerencias-tickets-autoroles-y-sorteos-del-paneladmin-1357) | Probar en Discord Sugerencias, Tickets, Autoroles y Sorteos del /paneladmin (#1357) | 🟡 Media |
| [T-195](#t-195-probar-en-discord-moderación-roles-temporales-calendario-y-elecciones-del-paneladmin-1358) | Probar en Discord Moderación, Roles temporales, Calendario y Elecciones del /paneladmin (#1358) | 🟡 Media |
| [T-196](#t-196-probar-en-discord-estadísticas-del-servidor-con-el-diseño-nuevo-1359) | Probar en Discord Estadísticas del servidor con el diseño nuevo (#1359) | 🟡 Media |
| [T-197](#t-197-probar-en-discord-catálogo-por-filas-y-ficha-dibujada-del-paneladmin-1360) | Probar en Discord Catálogo por filas y ficha dibujada del /paneladmin (#1360) | 🟡 Media |
| [T-198](#t-198-probar-en-discord-ofertas-precios-y-códigos-del-paneladmin-1361) | Probar en Discord Ofertas, precios y códigos del /paneladmin (#1361) | 🟡 Media |
| [T-199](#t-199-probar-en-discord-apuestas-por-secciones-del-paneladmin-1362) | Probar en Discord Apuestas por secciones del /paneladmin (#1362) | 🟡 Media |
| [T-200](#t-200-probar-en-discord-plex-por-secciones-del-paneladmin-1363) | Probar en Discord Plex por secciones del /paneladmin (#1363) | 🟡 Media |
| [T-201](#t-201-probar-en-discord-seerr-por-filas-del-paneladmin-1364) | Probar en Discord Seerr por filas del /paneladmin (#1364) | 🟡 Media |
| [T-202](#t-202-probar-en-discord-diagnóstico-ttcl-latencias-y-alertas-del-paneladmin-1365) | Probar en Discord Diagnóstico, TTCL, latencias y alertas del /paneladmin (#1365) | 🟡 Media |
| [T-203](#t-203-probar-en-discord-copias-tareas-y-mensajes-programados-del-paneladmin-1366) | Probar en Discord Copias, tareas y mensajes programados del /paneladmin (#1366) | 🟡 Media |
| [T-204](#t-204-probar-en-discord-sonidos-y-propuestas-por-filas-del-paneladmin-1367) | Probar en Discord Sonidos y propuestas por filas del /paneladmin (#1367) | 🟡 Media |
| [T-205](#t-205-probar-en-discord-pase-de-batalla-por-filas-del-paneladmin-1368) | Probar en Discord Pase de batalla por filas del /paneladmin (#1368) | 🟡 Media |
| [T-206](#t-206-probar-en-discord-las-cabeceras-dibujadas-de-todas-las-secciones-1345) | Probar en Discord las cabeceras dibujadas de todas las secciones (#1345) | 🟡 Media |
| [T-207](#t-207-probar-en-discord-el-remate-del-paneladmin-1369) | Probar en Discord el remate del /paneladmin (#1369) | 🟡 Media |

---

## T-02 Desplegar y probar en Discord

Desde el último despliegue ha cambiado casi todo (estructura, logger, migraciones, Gemini, casino,
apuestas...). Solo se ha probado con tests y arranques sin conexión a Discord. Pasos detallados en
[DEPLOY.md](../DEPLOY.md).

**Antes**
- [x] Copia de seguridad de `/compose/duende-bot/data/banco.db`.
- [x] Copiar `data/duende-apodos.seed.json.importado` del repo local a `/compose/duende-bot/data/duende-apodos.seed.json`
      (sin `.importado`) para que el servidor importe los apodos.
- [x] Copia **limpia** del código en el servidor, `docker build`, actualizar el stack.

**Al arrancar, en `docker logs` / `logs/app-log.txt`**
- [x] Las migraciones pendientes aplicadas (`[Migraciones] Aplicada 00N_...`, hasta la 009) y la 009 diciendo cuántas
      apuestas antiguas ha añadido al historial.
- [x] `Importados 33 apodos de 12 personas`.
- [x] `Importadas 6 personalidades y 9 perfiles` y, al conectar, `Perfiles del Duende: N vinculados`.
- [x] Que exista `data/backups/tablas-antiguas-AAAA-MM-DD.json`.
- [x] `✓ Conectado como El Duende#...`, sin el aviso de `ready` obsoleto ni "opcode 8 was rate limited".
- [x] En el registro de comandos (`N comandos: ...`) está `juegos` y ya no están `blackjack`, `ruleta`,
      `tragaperras`, `adivinar`, `ppt`, `apuestas`, `quiniela` ni `misapuestas`; en Discord tampoco aparecen.
- [x] Si había reglas de canales/roles (ACL) para esos comandos o para `perfil` pensando en el casino,
      ponerlas sobre `juegos` (Panel admin → Config Global → 🔐 Comandos).

**En Discord**
- [x] Hablar con el Duende y que reconozca apodos ("¿qué ha visto el perro?").
- [x] `/perfil` → 💰 Economía (ganado/perdido del casino y todas las criptos con valor); `/ayuda` (secciones
      Casino y Apuestas hablan de `/juegos`).
- [x] Algún mensaje privado (p. ej. un error al sacar del banco) sigue saliendo solo para quien lo pide.

**`/juegos` (partes 2 a 4 de paneles)**
- [x] `/juegos` sin opciones abre 🎰 Casino; `/juegos seccion:` abre cada pestaña. Las pestañas de abajo
      llevan de una a otra en el mismo mensaje, con la actual resaltada.
- [x] 🎰 Casino: una partida de cada juego (blackjack normal, doblando y separando; ruleta a color, docena y
      número exacto; tragaperras; adivinar; PPT) y los botones del final (🔄 Repetir, 🎲 Otra apuesta,
      📊 Stats, ◀ Casino). Intentar apostar más de lo que tienes: el aviso sale aparte y el panel sigue.
      Ranking, Historial y Mis stats del casino.
- [x] `/perfil` → 🎰 Casino abre la pestaña Casino y se puede jugar desde ahí.
- [x] ⚽ Apuestas: cambiar de competición y de página (la segunda vez sin gastar crédito, ver log); apostar a
      un partido y pulsar 📋 Mis jugadas y ⚽ Más partidos; que la apuesta salga en `/perfil` → 💰 Economía → 📜 Movimientos (filtro Apuestas).
- [x] 🧾 Quiniela: 🔄 Refrescar; que salga el mínimo de aciertos para cobrar; después de apostar, tus
      pronósticos con ✅/❌ y el botón 📋 Mis jugadas.
- [x] 📋 Mis jugadas: ⏳ En juego y 📋 Resueltas (cambian en el mismo mensaje), y el botón 🧾 Quiniela.
- [x] 📊 Stats: casino, apuestas a partidos, quinielas y el total.
- [x] Que otra persona no pueda usar los botones de tu `/juegos`.

**Dinero (parte 5 de paneles)**
- [x] Al arrancar, `[Migraciones] Aplicada 010_historial_tipo` con cuántos movimientos ha clasificado.
- [x] `/perfil` → 💰 Economía: efectivo, banco y total; 🏦 Ingresar y 💵 Sacar; 💸 Transferir a alguien;
      📜 Movimientos con el filtro; 🏆 Rankings → Riqueza.
- [x] Con todo el dinero en el banco, intentar jugar en el casino: los importes salen desactivados y está
      💵 Sacar del banco; sacar y ver que la pantalla se actualiza. Lo mismo en la tienda y en la compra de cripto.
- [x] Ganar algo en el casino y comprobar que el premio llega al efectivo.
- [x] Avisar en el servidor: desde ahora se juega y se compra con el efectivo, y el banco es para guardar.

**Perfil (parte 6 de paneles)**
- [x] En el registro de comandos ya no están `nivel`, `logros` ni `banco` (21 comandos).
- [x] `/perfil`: las cinco pestañas; 🎭 Recompensas de nivel; en 🏅 Logros, reclamar uno y todos, y ver secretos;
      en 🏆 Rankings, los cinco del menú y pasar páginas en el de nivel.
- [x] `/perfil usuario:X`: se ve todo lo suyo (también economía y movimientos) sin botones de acción, y las
      pestañas no llevan a tu perfil.
- [x] 💰 Economía: ingresar, sacar, transferir y movimientos desde el perfil.

**Tienda (parte 7 de paneles)**
- [x] En el registro de comandos ya no están `inventario` ni `usar` (19 comandos).
- [x] `/tienda ver`: comprar un consumible y usar 🔮 Usar ya; 🎒 Ver en inventario; las tres pestañas.
- [x] `/tienda inventario`: usar un objeto de rol y uno consumible (el resultado sale en el panel).
- [x] Que otra persona no pueda pulsar los botones de tu tienda.

**Admin (parte 8 de paneles)**
- [x] En el registro de comandos quedan 14: ayuda, bola8, cripto, duende, escuchar, ia, imagen, javier, juegos,
      paneladmin, perfil, ping, tienda y tts.
- [x] `/paneladmin` → ⚽ Apuestas: lo pendiente, 💸 Liquidar ahora y crear una quiniela.
- [x] `/paneladmin` → 🛒 Catálogo: crear un objeto, editarle un campo, ponerlo a la venta, cambiarle el precio,
      quitarlo y eliminarlo.
- [x] `/paneladmin` → 🩺 Sistema: diagnóstico, 💎 TTCL y cambiar el nivel de log.

**Ayuda y público (parte 9 de paneles)**
- [x] `/ayuda` → cada sección: los botones verdes abren su panel en un mensaje nuevo, y sus botones funcionan.
- [x] Con `/juegos` limitado a un canal (ACL), el botón de la ayuda en otro canal avisa y no lo abre.
- [x] La tienda, los partidos y la quiniela salen públicos; el editor de pronósticos, privado.

**Mejoras del 2026-10-02 (rama `feature/elduendejavier`)**
- [x] Al arrancar: `[Migraciones] Aplicada 011_diario_avisos_recordatorios` y `Modelo de Gemini ...: funciona y usa
      herramientas` (si no, te llega una alerta por DM).
- [x] `/perfil` → 💰 Economía: 🎁 Diario cobra, el panel dice cuánto y el botón pasa a "🎁 Mañana"; sale en
      📜 Movimientos con el filtro 🎁 Diario. En el perfil de otro no hay botón. Con racha de varios días, da más.
- [x] `/paneladmin` → ⚙️ Config Global → 🎁 Diario: cambiar base/tope y ver que la Economía lo refleja.
- [x] `/paneladmin` → ⚽ Apuestas → 📢 Canal de resultados: elegir un canal, 💸 Liquidar ahora con algún partido
      terminado y ver el resumen en el canal (con nombres, sin pings).
- [x] Apostar a un partido que empiece en menos de una hora: llega el DM ⏰ unos 30 min antes, una sola vez.
- [x] Seerr: pedir algo que no esté y, cuando llegue, ver "🍿 @tú, lo que pediste ya está en Plex" en el canal de
      novedades. (Si Seerr ya avisa por su cuenta en Discord, decidir si se deja uno de los dos: 🍿 Seerr →
      🔕 No avisar al llegar.)
- [x] `/paneladmin` → 🩺 Sistema: se ven los créditos de la Odds API; 🔔 Alertas → 📨 Probar te llega por DM;
      poner los IDs de los admins que deben recibirlas; 🤖 Probar Gemini dice ✅.
- [x] Config Global → 🤖 Duende → ✏️ Editar IA con un modelo inventado: avisa de que no existe (y volver a dejarlo).
- [x] Preguntar al Duende "¿qué hay en la tienda?", "¿qué tengo en el inventario?", "¿cómo van mis apuestas?",
      "¿cuánto llevo perdido en el casino?" y "¿puedo cobrar el diario?": que use las herramientas (en el log,
      `Herramienta usada: consultar_...`).

**⚔️ Retos (2026-10-02, rama `feature/elduendejavier`)**
- [x] Al arrancar: `[Migraciones] Aplicada 012_retos`; en `/juegos` sale la pestaña ⚔️ Retos (cinco pestañas) y
      `/juegos seccion: ⚔️ Retos` la abre.
- [x] ⚽ Retar a un partido: elegir partido, resultado, rival y cantidad. Sale un mensaje nuevo que menciona al rival;
      otra persona no puede aceptarlo; el rival acepta. Cuando acabe el partido, la liquidación paga al que acertó,
      llega el DM, se edita el mensaje del reto y sale en el canal de resultados.
- [x] 🎲 Duelo de piedra, papel o tijera: cada uno elige (el mensaje solo dice quién ha elegido), un empate pide otra
      ronda y al final paga al ganador. Duelo de dados (se resuelve al aceptar) y de blackjack (🃏 Mi mano en privado,
      Pedir y Plantarse; el mensaje se actualiza y al final enseña las dos manos).
- [x] ❌ Rechazar y 🚫 Cancelar devuelven el dinero; un reto sin aceptar en 24 h se devuelve solo (con DM).
- [x] 🗳️ Porra: crearla con 3 opciones, entrar desde dos cuentas, 🔒 Cerrar apuestas, ⚖️ Resolver (sin ser admin
      no deja; como admin, menú privado) y ver que el bote se reparte. 🚫 Anular devuelve a todos.
- [x] Movimientos con el filtro ⚔️ Retos; 📊 Stats con la línea de retos; la pestaña ⚔️ Retos con los enlaces a
      cada reto; `/ayuda` → Apuestas con el botón Abrir Retos.

**🍿 Logros de Plex, fase 1 (2026-10-02, rama `feature/elduendejavier`)**
- [x] Al arrancar: `[Migraciones] Aplicada 013_plex_historial`.
- [x] Panel admin → Plex: la línea 📼 Historial para los logros y el botón 📼 Sincronizar historial. La primera vez
      importa el historial entero (en el log, `(primera importación)`): comprobar que el número de reproducciones
      cuadra más o menos con Tautulli y cuánto tarda.
- [x] Los logros de Plex que ya tenía cada vinculado salen en el canal de logros, un solo mensaje por persona.
- [x] Al arrancar: `[Migraciones] Aplicada 014_canal_logros` y `...: los logros se anuncian en 874776941000020018`.
      Completar un logro cualquiera (p. ej. la primera apuesta en el casino con una cuenta nueva) y ver que en ese
      canal sale "🎉 @persona desbloqueó logros" con la mención.
- [x] `/perfil` → 🏅 Logros: los de categoría `plex`, con su progreso, y reclamar uno.
- [x] Ver algo en Plex y, en la siguiente media hora, que se actualice el progreso (y que un logro nuevo sí se anuncie).
- [x] Mirar que las horas de alguien se parezcan a las de Tautulli (sus estadísticas de usuario, "All Time").

**🍿 Trofeos de Plex, fases 2 y 3 (2026-10-02, rama `feature/elduendejavier`)**
- [x] Al arrancar: `[Migraciones] Aplicada 015_plex_trofeos`.
- [x] Panel admin → Plex → 🏆 Trofeos: 🎌 Anime coge las bibliotecas de anime de verdad (si no, 🎌 Bibliotecas de anime).
- [x] 📼 Sincronizar ahora unas cuantas veces hasta que "pendientes" llegue a 0 (en el log, `Fichas de Plex de ...`):
      mirar cuánto tarda la primera (la lista de películas) y que "Todas las de…" y sagas pase a ✅ activos.
- [x] En el canal de logros, los trofeos con su nombre de Gemini, de qué son y la rareza; que no salgan cortados raros.
      Si muchos se quedan con el nombre por defecto ("X: completada"), mirar en el log el aviso de Gemini.
- [x] Comprobar con alguien que ha terminado una serie que la tiene, y que una de anime sale con 🎌 (y cuenta en
      "Sayonara", no en "Créditos finales").
- [x] ➕ Crear trofeo con `director:Nolan` (o alguno que alguien ya cumpla): sale enseguida a quien lo cumple y en el
      panel pone cuántos lo tienen. Uno con una condición mal escrita avisa. 🗑️ Borrarlo.
- [x] `/perfil` → 🏅 Logros: la rareza en los de Plex; 🍿 Ocultar mis logros de Plex y, desde otra cuenta,
      `/perfil usuario:` sin los de Plex. Volver a enseñarlos.
- [x] Mirar que las recompensas de la primera importación no desequilibran la economía (si sí, bajar
      `logros.reward_multiplier` antes de que se reclamen).

**🍿 Logros de Plex por idioma y dificultad (2026-10-03, rama `feature/elduendejavier`)**
- [x] Al arrancar: `[Migraciones] Aplicada 016_plex_idiomas_dificultad`.
- [x] Panel admin → Plex → 🏆 Trofeos: la línea 🗣️ Idiomas (revisadas y pendientes) y "Por dificultad". 📼 Sincronizar
      ahora hasta que los idiomas pendientes lleguen a 0.
- [x] Comprobar con algo que se sepa en qué idioma se vio (una serie en VOSE, un anime en japonés con subtítulos) que
      cuenta en su versión: en `/perfil` → 🏅 Logros, el progreso de "Leyendo abajo", "Itadakimasu"...
- [x] Si alguien ve en latino: que no cuente como castellano (y, si la pista no dice "Latino", avisarme con lo que pone).
- [x] `/perfil` → 🏅 Logros: "(plex · 🟢 Fácil)" en cada logro de Plex y el campo 🍿 Plex por dificultad. Un anuncio con
      la dificultad al final de cada línea.
- [x] ➕ Crear trofeo con dificultad "gordo" y condición `idioma-episodios:vose 10`: sale con 🎰 en el panel.

**📣 Ranking semanal de Plex (2026-10-03, rama `feature/elduendejavier`)**
- [x] Al arrancar: `[Migraciones] Aplicada 017_ranking_semanal_plex` y `...: el ranking semanal de Plex se publica en
      874776941000020018`.
- [x] Panel admin → Plex: la línea "📣 Ranking semanal: #canal (los lunes a las 10:00)". 📣 Ranking semanal: que la vista
      previa tenga sentido (las horas de cada uno se parecen a las de Tautulli de esa semana).
- [x] El lunes a las 10:00: el mensaje en el canal, con el aviso solo al primero. (O antes, con 📣 Publicar ahora, sabiendo
      que entonces el lunes no saldrá otro de esa semana).

**🍿 Lo pendiente de la gamificación de Plex (2026-10-06, rama `feature/elduendejavier`)**
- [x] Antes de desplegar: `npm run plex:check` (en el servidor, `docker exec -it duende-bot npm run plex:check`). Todo con
      ✓; si sale ⚠ o ✗, mirar la línea (y la tabla de [SIGUIENTES_PASOS](../SIGUIENTES_PASOS.md)).
- [x] Al arrancar: `[Migraciones] Aplicada 018_plex_importacion_y_sociales` y, en la primera sincronización, `Importación
      de Plex de …: empieza` por cada vinculado; horas después, `…: terminada`.
- [x] Panel admin → Plex → 🏆 Trofeos: las líneas 📼 Importación (50 %, N importando) y 🎰 Roles de Gordos, y los
      botones 🪙 % de la importación, 🎰 Roles de Gordos y 🔍 Idiomas. Decidir el % antes de que la gente reclame.
- [x] 🔍 Idiomas: el reparto tiene sentido (mucho castellano e inglés, algo de japonés) y los "no reconocidos" son pocos.
- [x] Reclamar un logro de Plex de la importación: el menú dice "+N 🪙 (📼 de la importación)" y cobra ese N.
- [x] 🎰 Roles de Gordos: elegir un rol para 1 y ver que quien ya tiene un 🎰 lo recibe (y nadie que oculte sus logros).
- [x] `/perfil` → 🏅 Logros: el menú "Qué logros ver" (una categoría, 🏆 solo trofeos, 🟢/🟡/🎰); pasar página y reclamar
      sin perder el filtro. Con una cuenta sin Plex vinculado: no salen los logros de Plex y el total de logros baja.
- [x] `/perfil` → 👤 Perfil → 🍿 Plex (y `/perfil seccion:🍿 Plex`): horas, idiomas y "Te falta poco" con sentido; en el de
      otro se ve, salvo si lo oculta.
- [x] `/perfil` → 🏆 Rankings → 🍿 Plex: los cinco rankings; las horas de siempre se parecen a las de Tautulli.
- [x] Preguntar al Duende (en un canal de Plex) "¿qué trofeos de Plex tiene X?" y "¿quién ha terminado <una serie>?":
      en el log, `Herramienta usada: consultar_trofeos_plex`.
- [x] ➕ Crear trofeo con fechas (`genero:Terror 5 desde:2026-10-01 hasta:2026-10-31`): la descripción dice las fechas y
      solo cuenta lo de esos días.
- [x] Los trofeos de series en un idioma que ya había ("Breaking Bad en inglés") van cogiendo nombre de Gemini en las
      siguientes sincronizaciones (en el log, `Trofeos de Plex renombrados con Gemini`).
- [x] Unos días después: alguien con "Sin spoilers" o "Primero del servidor" (hace falta que las fichas tengan ya la fecha
      de llegada; las de antes se vuelven a pedir cada 3 días si la serie se ve) y con "Cine compartido".

**🧙 El Duende en la economía (F-DU-03, #14)**
- [x] Al arrancar: `[Migraciones] Aplicada 024_prestamos_duende`.
- [x] En el chat del Duende, "te reto a piedra, papel o tijera por 100": sale su respuesta y debajo la propuesta con
      ✅ Acepto / ❌ No. Que otra persona no la pueda aceptar, que ❌ la cierre sin mover nada y que con ✅ se convierta en
      el duelo y se resuelva al elegir (en Movimientos, "contra el Duende" y el impuesto si ganas).
- [x] "Te apuesto 100 a que gana …" con un partido de los próximos de ⚽ Apuestas: la propuesta dice bien el partido y
      el resultado; al aceptar sale el reto, y al acabar el partido se paga (o no) y sale en el canal de resultados con
      "🧙 el Duende".
- [x] "Préstame 200": al aceptar llegan las 200 y en `/perfil` → 💰 Economía sale lo que se debe (220) con 🧙 Devolver.
      Devolverlo; y otro, dejarlo vencer (o adelantar `vence_en` en la BD) y ver el cobro, el DM y, si no llega, la deuda.
- [x] Por voz (`/escuchar` o `/conversación`) el Duende no ofrece retos ni préstamos.
- [x] Si `/juegos` tiene canales restringidos (ACL), los botones del duelo no funcionan fuera de ellos: comprobar que el
      canal del Duende está permitido para `/juegos`.

**🤖 /duende como panel único (F-DU-06, #113)**
- [x] `/duende` abre un panel privado con 💬 Hablar, 🧠 Recuerdos y 🎭 Personalidad (y, si eres admin, añadir y quitar).
- [x] 💬 Hablar: escribir algo y que el Duende conteste en el canal con la personalidad del canal.
- [x] 🧠 Recuerdos: anotar algo sobre ti y verlo; 🧹 Olvidar lo borra y no toca el perfil base.
- [x] Como no admin, no puedes anotar ni olvidar lo de otra persona (sale el aviso).
- [x] Como admin, eliges a otra persona con el selector y ves o cambias sus recuerdos.
- [x] 🎭 Personalidad: como admin, eliges la del canal y se nota en la siguiente respuesta. Añadir y quitar funcionan.
- [x] Los mensajes de texto al Duende y `/escuchar` siguen respondiendo como antes.

**🗂️ /cripto con pestañas (F-EC-12e, #121)**
- [x] `/cripto` abre 📈 Mercado con la gráfica; los botones 24 h / 7 días / 30 días / Todo cambian el rango.
- [x] 🛒 Comprar: elegir 1.000 monedas → sale la vista previa (pagas, recibes, precio) y no se ha cobrado nada. Confirmar → aviso ✅ y el efectivo baja.
- [x] 🛒 Comprar sin efectivo: el botón de confirmar sale apagado; con dinero en el banco aparece 💵 Sacar del banco y vuelve a la vista previa.
- [x] 🛒 ✏️ Otra cantidad: escribir un número abre la vista previa; escribir texto muestra el aviso.
- [x] 💸 Vender: 25 / 50 / 100 % → vista previa sin impuestos; confirmar → aviso ✅ y el efectivo sube.
- [x] 💸 Vender sin TTCL: sale el aviso, sin porcentajes.
- [x] 💼 Cartera: cantidad, valor, coste medio y ganancia; sin TTCL, lo dice.
- [x] 🧾 Historial: compras y ventas, más recientes primero; los botones de página funcionan.
- [x] 🏆 `/perfil` → Rankings → 💎 TTCL sigue saliendo.

**📰 Eventos diarios de TTCL (F-EC-12d, #120)**
- [x] Al arrancar: `[Migraciones] Aplicada 029_eventos_ttcl`.
- [x] Durante el día, a la hora del evento: el precio de TTCL en `/cripto` sube o baja un 5 % y aparece en el historial del gráfico.
- [x] Quien tiene TTCL recibe un DM con el evento; quien no tiene TTCL no recibe nada.
- [x] Al día siguiente hay otro evento, a otra hora (aleatoria).

**💸 Ventas de cripto sin impuesto (F-EC-12c, #119)**
- [x] Con el impuesto de ingresos activo, vender TTCL: el efectivo sube lo que sale en la previsión, sin línea de 🏛️ Impuesto.
- [x] Con un préstamo del Duende vencido o en deuda, vender TTCL: la deuda se descuenta de lo que entra.

**📊 Gráficas de /cripto (F-EC-12f, #122)**
- [x] `/cripto` → 📈 gráfico de TTCL: se ve la gráfica nítida, con la fuente Outfit, precio y % en el título.
- [x] 💼 Cartera: el donut sale con la leyenda y el total en monedas.
- [x] El bot arranca sin errores de `canvas` (la dependencia se ha quitado) y la imagen de Docker se construye.

**🧹 Solo TTCL (F-EC-12b, #118)**
- [x] Al arrancar: `[Migraciones] Aplicada 028_liquidar_criptos_reales`.
- [x] En `/cripto` no sale BTC, ETH, SOL, BNB, XRP ni DOGE (ni en compra, venta, gráficos ni precios).
- [x] Quien tenía de esas criptos ve el saldo en su efectivo y una línea de tipo cripto en Movimientos, sin 🏛️ Impuesto.

**💧 TTCL como pool de liquidez (F-EC-12a, #117)**
- [x] Al arrancar: `[Migraciones] Aplicada 027_ttcl_pool`. El precio de TTCL en `/cripto` ha vuelto a 100.
- [x] Comprar 500.000 monedas de TTCL: sale una cantidad de TTCL y se cobra la comisión (1 %). El precio sube.
- [x] Vender esas unidades en varios trozos: no sale más de lo que se pagó (la comisión queda en el pool).
- [x] 🩺 Sistema → 💎 TTCL muestra el pool (monedas y TTCL) y las unidades en carteras.
- [x] Config Global → 📈 Cripto ya no tiene precio base ni volatilidad, solo comisiones.

**🛒 /tienda como panel único (F-EC-11, #110)**
- [x] `/tienda` sin opciones abre el 🛒 Catálogo con los menús de categoría y rareza y el botón 🔍 Buscar.
- [x] Elegir una categoría deja solo sus objetos; elegir "todas" los vuelve a mostrar.
- [x] 🔍 Buscar "espada": solo los que tienen ese nombre; ✖ Quitar búsqueda los devuelve.
- [x] Un filtro sin resultados muestra el aviso y los menús siguen ahí.
- [x] 🎒 Inventario con los mismos filtros; 🧾 Mis compras sigue como pestaña.
- [x] En 📚 /ayuda → 💰 Economía, el botón "Abrir Tienda" abre el panel.

**🏦 Patrimonio (F-EC-10, #81)**
- [x] Al arrancar: `[Migraciones] Aplicada 026_patrimonio`.
- [x] En Config Global → 🏛️ Impuestos → 🏦 Patrimonio se ve la configuración (50.000, 1 %, 0,5 %, cada 7 días, bote). Editarla con un valor inválido (p. ej. 150 % de impuesto) sale el aviso y no cambia nada.
- [x] Al cumplirse el primer ciclo de alguien con más de 50.000 en el banco: sale 🏦 Patrimonio (interés) y 🏛️ Impuesto en Movimientos, y el saldo del banco baja lo justo.
- [x] La subida del bote aparece en Config Global → 🏛️ Impuestos.

**🏪 Negocios y blanqueo (F-EC-06d, #80)**
- [x] Al arrancar: `[Migraciones] Aplicada 025_negocios_blanqueo`.
- [x] Ingresar al banco y comprar 🧺 Lavandería en /perfil → 💰 Economía → 🏪 Negocios: se resta del banco, no del efectivo.
- [x] Intentar comprarla sin dinero en el banco: sale el aviso y no se cobra nada.
- [x] 🧼 Depositar más de lo que queda de capacidad hoy: sale el aviso con lo que queda.
- [x] Depositar dinero negro: baja el 🥷 negro, no cambia el efectivo, aparece 🧼 En limpieza.
- [x] Al cabo de unas horas (cron cada 5 min): sube el efectivo poco a poco, con 🧼 Blanqueo y 🏛️ Impuesto en Movimientos.
- [x] Al día siguiente (00:00, hora de Madrid): vuelve la capacidad y llega el ingreso diario (🏪 Negocios).
- [x] Vender el negocio: vuelve el 50 % del precio al banco.

**🛡️ Objetos antirrobo (F-EC-06c, #79)**
- [x] Al arrancar: `[Migraciones] Aplicada 023_objetos_antirrobo`; en la tienda salen el Candado y la Trampa para ladrones.
      Decidir si los precios (150 y 100) valen o cambiarlos en 🛒 Catálogo.
- [x] Con dos cuentas: una compra el candado y la trampa y la otra le hace `/robar` — el mensaje lo dice y se le gastan
      del inventario como toca.

**🤖 Cambio automático de modelo de Gemini (F-AD-03, #39)**
- [x] Revisar `GEMINI_FALLBACK_MODELS` en el stack (por defecto `gemini-2.5-flash,gemini-2.5-pro`): que sean modelos que existan.
- [x] Poner en Config Global → 🤖 Duende un modelo que no exista y reiniciar: en el log `Modelo de Gemini cambiado solo de …
      a …`, llega la alerta "🤖 He cambiado el modelo de Gemini" y el panel ya enseña el nuevo.

**📊 Resumen semanal para admins (F-AD-02, #38)**
- [x] `/paneladmin` → 🩺 Sistema → 🔔 Alertas → 📊 Resumen semanal: los errores y comandos cuadran con los logs.
- [x] El lunes a las 09:00 llega por DM a quien recibe las alertas (en el log, `Resumen semanal enviado a N/N admins`).

**🎉 Eventos temporales (F-EC-02, #34)**
- [x] `/paneladmin` → ⚙️ Config Global → 🎉 Eventos: activar la happy hour con las horas de ahora mismo; en `/perfil` sale
      "⚡ Happy hour" y un mensaje da el doble de XP (mirarlo en el log de XP o en la barra).
- [x] Activar el fin de semana del casino un sábado o domingo: 🎰 Casino lo dice arriba y una victoria paga más.

**🕐 Tono del Duende (F-DU-02, #13)**
- [x] Config Global → 🤖 Duende → 🕐 Tono: poner un canal formal y hablarle allí: contesta sin tacos.
- [x] Activar la madrugada con una franja que incluya la hora actual (p. ej. de la hora de ahora a una más) y hablarle:
      más borde. Dejarlo después como se quiera (00 a 07 por defecto).

**⭐ Partido destacado del día (F-AP-07, #5)**
- [x] Con canal de resultados puesto, un día con partidos: a las 10:00 (o al arrancar si es más tarde) sale el ⭐ en el
      canal, con un partido de hoy (`Partido destacado del … en …` en el log). Pulsar un resultado abre el formulario.
- [x] `/paneladmin` → ⚽ Apuestas → ⭐ Quitar el destacado: al día siguiente no sale.

**🎯 Marcador exacto (F-AP-10, #7)**
- [x] `/juegos` → ⚽ Apuestas → un partido → 🎯 Marcador exacto: el formulario pide los goles de cada equipo y la cantidad.
- [x] Apostar a un marcador y verlo en 📋 Mis jugadas ("Marcador exacto 2-1 · … @8"); cuando se liquide, que pague ×8 si
      se acertó (y que el resto de apuestas a ese partido se paguen como siempre).

**🚦 Límites de apuestas (F-AP-09, #6)**
- [x] `/paneladmin` → ⚽ Apuestas → 🚦 Límites: poner un tope diario y un máximo por partido; salen en la línea 🚦 del panel.
- [x] Apostar a un partido más del máximo (en una o en dos apuestas a distintos resultados): no deja y dice cuánto queda.
- [x] Apostar en partidos y en la quiniela hasta el tope diario: la siguiente no deja hasta el día siguiente.

**↩️ Cancelar una apuesta (F-AP-05, #4)**
- [x] Apostar 100 a un partido que aún no ha empezado; en 📋 Mis jugadas → ↩️ Cancelar una apuesta, elegirla: dice que
      devuelve 90. Confirmar: llegan 90 al efectivo y en 📜 Movimientos sale "Apuesta cancelada: … (comisión de 10)".
- [x] Con un mensaje de Mis jugadas abierto desde antes de que empiece un partido, intentar cancelarla ya empezado: no deja.

**💼 Cartera de apuestas (F-AP-04, #3)**
- [x] `/juegos` → 📋 Mis jugadas: arriba, lo que tienes en juego, el posible premio y el beneficio del mes, y que cuadren
      con las apuestas de debajo y con 📋 Resueltas.

**⚽ Ranking de apostadores (F-AP-03, #2)**
- [x] `/perfil` → 🏆 Rankings → ⚽ Apostadores: salen quienes tienen al menos 5 apuestas resueltas, y el beneficio de
      cada uno cuadra con el "Apuestas" de su `/juegos` → 📊 Stats.

**🏆 Clasificación semanal (F-EC-03, #35)**
- [x] Al arrancar: `[Migraciones] Aplicada 022_clasificacion_semanal`.
- [x] `/paneladmin` → ⚙️ Config Global → 🏆 Semanal: elegir el canal y el premio; "Si fuera ahora" tiene sentido.
- [x] El lunes a las 10:00: el mensaje en el canal, con aviso solo a los premiados, y en sus 📜 Movimientos el premio
      (🏆 Premios) y su impuesto.

**Voz del Duende (2026-10-02, después del arreglo de DAVE)**
- [x] Quitar `GEMINI_TTS_MODEL` de las variables del stack si vale `gemini-2.5-flash-preview-tts`.
- [x] `/paneladmin` → 🩺 Sistema → 🔊 Probar voz: que diga "✅ Voz generada con **gemini-3.8-flash-tts**" y que el
      audio adjunto se oiga bien. Si sale ❌, pasarme el mensaje entero (dice qué le pasó a cada modelo).
- [x] En `/voz`, ✍️ Decir «hola» en un canal de voz: se oye.
- [x] `/escuchar`, decir algo y que el Duende conteste por voz (y, si no puede, por texto con "🗣️").
- [x] Con el nivel de log en `debug`, el paso a paso: `[TTS] Audio sintetizado con …` y `[Duende:Voz] Reproducción
      iniciada`.

**Arreglos tras desplegar (2026-10-02)**
- [x] Reconstruir la imagen (pasa a Node 22) y, en un canal de voz, ✍️ Decir «hola» en `/voz`, `/escuchar` y que el Duende conteste
      por voz: ya no debe salir "Error al unirse al canal de voz: AbortError".
- [x] `/perfil` → 🏅 Logros: ▶ a la página 2, ◀ de vuelta, 👁️ Ver secretos y 🙈 Ocultar secretos. 🏆 Rankings →
      ⏭️ y ⏮️ en el de nivel. `/tienda inventario` con más de 5 objetos: ➡️ y ⬅️. Ninguno debe dar error.
- [x] Añadir el apodo "coneyo" (y los que falten) en `/paneladmin` → Duende → Apodos, o importar el fichero de apodos
      (ver T-02 "Antes"): el Duende no supo quién era "el coneyo" porque ese apodo no está en la BD de producción.

**Resto**
- [x] `/cripto`: comprar y vender algo y ver un gráfico (el comando se ha partido en paneles); vender el 100 %
      con doble clic rápido: solo debe venderse una vez.
- [x] `/tienda historial` (🧾 Mis compras): solo compras de la tienda.
- [x] `/escuchar` y ✍️ Decir de `/voz` en un canal de voz: que transcriba (el audio ahora se decodifica con `opusscript`).
- [x] `/paneladmin`: Duende → Apodos, Duende → 🧠 Perfiles (ver la ficha de alguien, cambiar nombre, descripción
      y notas con "Editar todo", y que el Duende lo use; vincular un perfil sin vincular poniéndole el Discord ID),
      Niveles → las cuatro pantallas, buscar un rol en Recompensas (pasar de página) y Recompensas → Descripción.
- [x] `/duende recuerda` sobre otro sin ser admin (debe negarse) y sobre uno mismo; `/duende personas` sin
      ser admin (solo lo tuyo, en privado) y como admin (todos).
- [x] Al día siguiente, que exista `data/backups/banco-AAAA-MM-DD.db`.

---

## T-03 Comprobar en Discord los refactors de la auditoría

Los cambios de #243 (Duende y voz en directo) y #244 (perfil, ajustes, quiniela y liquidación) son traslados de código sin
cambio de comportamiento, pero los tests no cubren la voz ni los botones de la quiniela tal como se ven en Discord. Están en
`developer` y **no se liberan a `main` hasta que esta lista esté marcada.**

**Voz en directo (#243)**
- [x] `/conversación` une al bot al canal, responde por voz y sale tras el corte por inactividad.
- [x] Tertulia: con varias personas hablando, el Duende recibe turnos y contesta.
- [x] Tope de duración: la conexión se cierra al llegar al máximo (`DUENDE_LIVE_MAX_DURATION_MS`, 30 min por defecto).
- [x] `/duende` → 💬 Hablar responde en el canal, con GIF y propuestas de reto cuando toca.

**Quiniela, perfil, rankings y ajustes (#244)**
- [x] `/juegos` → ⚽ Apuestas → quiniela: crear, pronosticar, 🔄 Refrescar (vuelve a mostrar la jornada), cancelar y confirmar.
- [x] `/perfil` → 🏅 Logros: páginas, filtro y reclamar.
- [x] `/perfil` → 🏆 Rankings: cambiar de tipo y de página.
- [x] `/paneladmin` → configuración: cambiar un ajuste, guardarlo y comprobar que se aplica.

Confirmada por el usuario el 2026-10-10. La liberación a `main` se hizo con el release de #284.

---

## T-04 Comprobar en Discord los refactors de tamaño y el resumen del ranking

Son cambios sin cambio de comportamiento previsto (#278, #279, #280 y #286), la eliminación de `/ia` y el ranking con
resumen (#285). Los tests cubren la lógica, no lo que se ve en Discord. Conviene probar esto tras el release a `main`.

**Voz y Duende**
- [ ] 👂 Escuchar y 💬 Conversación de `/voz` siguen uniendo al bot al canal, respondiendo y saliendo.
- [ ] ✍️ Decir de `/voz` reproduce en el canal.
- [ ] `/imagen` genera la imagen. Si la API tarda, el aviso dice el plazo.
- [ ] `/duende` → 💬 Hablar responde, con GIF cuando toca. Su panel abre sus pantallas (acciones, modales y recuerdos).
- [ ] `/ia` ya no aparece en la lista de comandos.

**Casino y apuestas**
- [ ] Ruleta, tragaperras, adivinar, ppt y blackjack: cada juego arranca, cobra y paga igual que antes.
- [ ] `/casino` → apuestas: apostar a un partido, ver el listado, la ficha y la confirmación.
- [ ] La liquidación (`/pagarapuestas`) reparte premios y, después, `/perfil` → 🏆 Rankings → ⚽ Apostadores muestra el resultado nuevo.

**Perfil, pase, tienda, retos y Plex**
- [ ] `/perfil`: logros, rankings y ficha se ven igual.
- [ ] `/pase`: cada vista (resumen, niveles, misiones, top e historial) y los niveles alcanzados se cobran solos (sin botón de reclamar).
- [ ] `/tienda`: catálogo, inventario (con Usar) y compras.
- [ ] Retos: crear, aceptar y ver el mensaje público.
- [ ] `/plex`: pantallas de cine, para ti, Wrapped y perfil.

**Paneles de admin** (`/paneladmin`)
- [ ] Apuestas, niveles (usuarios y recompensas), Plex, Seerr, ajustes y sistema abren y guardan.

---

## T-05 Revisar modelos de Gemini y dependencias

> **2026-12-12:** la migración a OpenCode queda descartada. Los modelos recomendados y el complemento de
> OpenCode para tareas de fondo están en [IA-GEMINI-OPENCODE.md](IA-GEMINI-OPENCODE.md).

Revisión del 2026-10-10, completada el 2026-10-18. Fuentes: [página de retiradas de Gemini](https://ai.google.dev/gemini-api/docs/deprecations),
[página de modelos](https://ai.google.dev/gemini-api/docs/models), `npm outdated` y `npm audit --omit=dev`.

**Modelos**
- [ ] `gemini-2.5-flash` y `gemini-2.5-pro` (valores por defecto del Duende y sus respaldos): **no están retirados** y se
  sirven «until further notice», pero Google limita el acceso a quien ya los usaba; para proyectos nuevos recomienda
  `gemini-3.5-flash-lite` o `gemini-3.8-flash`. No es urgente; vigilar y plantear el salto a 3.8 si aparece aviso.
- [x] `gemini-2.5-flash-preview-tts`: se retira el 17 de noviembre de 2026. Quitado de `GEMINI_TTS_FALLBACK_MODELS`
  (`src/services/geminiTts.js` y `.env.example`); quedan `gemini-3.8-flash-tts` (por defecto) y `gemini-3.8-flash-lite-tts`.
- [x] `/imagen`: el valor por defecto, `gemini-2.0-flash-exp-image-generation`, **se apagó el 14 de noviembre de 2025**, así
  que `/imagen` estaba roto. Cambiado a `gemini-nano-banana-2.1` (el sustituto que recomienda Google) en
  `src/services/duende/imagenGemini.js`. Falta probar `/imagen` en Discord tras desplegar; si fallara, fijar
  `IMAGE_GEN_MODEL` con `gemini-3.1-flash-lite-image`.
- [x] Voz en directo: `gemini-3.8-live`, el modelo que usa el código. El 2.5 native-audio se retira el 17 de noviembre de 2026
  y el código no lo usa.

**Dependencias**
- [x] Sin vulnerabilidades en producción (`npm audit --omit=dev`). Las 32 que salen en `npm audit` son de desarrollo.
- [x] Actualizado dentro del rango ya fijado: `@google/genai` (2.24 → 2.30), `libsodium-wrappers` (0.8.2 → 0.8.4),
  `dotenv` (16.4.5 → 16.6.1), `globals` (17.12 → 17.13), `jest` (30.1.3 → 30.5.2) y `prettier` (3.9.9 → 3.9.10).
  `npm run check` en verde (2858 tests). Probar la voz y el Duende en Discord tras desplegar.
- [!] `better-sqlite3` **no** se sube de 12.2.0: las 12.x nuevas (probado 12.11.1) cambian el manejo de claves foráneas
  al `DROP TABLE` y hacen fallar la migración 007 (`tests/migrations.test.js` → `FOREIGN KEY constraint failed`). Como no
  se puede editar una migración ya aplicada, se queda en 12.2.0; revisar al decidir el salto a la 13 (quizá arreglando el
  orden de borrado o desactivando las FK en el motor de migraciones).
- [ ] Decidir los saltos de versión mayor: `better-sqlite3` 13 (empaquetado N-API), `dotenv` 18, `eslint` 10 y `opusscript` 0.1.
  Ninguno es urgente.
- [ ] `discord.js` 14 sigue; la 15 está en prerelease según [su guía](https://discordjs.guide/v15). Cambios que afectan
  al bot: `webhookUpdate` pasa a `webhooksUpdate`, `ClientEvents` pasa a `ClientEventTypes`, y `ActionRow.from()` pasa a
  `ActionRowBuilder.from()`. Revisar cuando salga la versión estable.

---

## T-06 Probar en Discord las fases 1 a 12 del plan restante

✅ **Hecha**: probado en Discord y en `main` desde las releases #497 y #502. La lista de abajo se conserva como registro.

Lo que cambia en cada fase, para probarlo a mano antes de cerrar sus issues. Orden y contenido: [PLAN_ISSUES](PLAN_ISSUES.md).

**Fase 2: sonidos (#297, #301, #323 a #330)**
- [x] `/sonidos` con sonidos con categoría: el menú filtra; 🔍 Buscar «gol» deja solo los que lo contienen y ❌ quita la búsqueda.
- [x] 🎲 Aleatorio toca uno; con el servidor sin sonidos avisa. Dos sonidos seguidos tuyos en menos de 10 s: el segundo avisa de cuánto falta (un admin no tiene cooldown).
- [x] Pulsar un sonido con otro sonando: «en cola, puesto N»; suenan en orden y, con 5 esperando, el sexto se rechaza.
- [x] `/paneladmin` → 🔊 Sonidos → ✏️ Editar: 🔉 volumen (un sonido a 200 % suena más fuerte), 🏷️ categoría y 👥 roles (el botón sale con 🔒 y quien no tiene el rol recibe el aviso).
- [x] 🌙 Horario: con un tramo que incluya la hora actual no suena nada y avisa; con 📴 apagado también. Fuera del tramo vuelve a sonar.
- [x] 🔔 Eventos: con `/voz` conectado, desbloquear un logro hace sonar su sonido; una segunda vez dentro del intervalo, no.
- [x] 📊 Más usados (en `/sonidos` y en el panel admin) lista los sonidos por veces sonadas.

**Fase 3: juego responsable, blackjack, tragaperras y revancha (#318, #319, #333, #337, #343, #354)**
- [x] `/perfil` → 💰 Economía → 🛡️ Límite de pérdidas: poner 100 por día; tras perder 100 en el casino, `/casino` no deja apostar y lo explica; las apuestas deportivas tampoco. Bajarlo vale ya; subirlo dice que tarda 24 h.
- [x] Blackjack con un as visible: sale «¿Seguro?»; con seguro y blackjack del crupier no pierdes nada; sin blackjack pierdes el seguro y sigues. Se paga la mitad de la apuesta.
- [x] Blackjack: 🏳️ Rendirse recupera la mitad en la primera decisión y desaparece después de pedir carta; 💡 Consejo responde solo a ti.
- [x] Tragaperras: el desplegable 🔁 Auto x10 hace 10 tiradas y un solo resumen; ⏹️ Parar la corta; con cooldown global puesto, se corta y lo dice.
- [x] Duelo resuelto: 🔁 Revancha propone el mismo duelo al otro jugador y el botón desaparece del original.

**Fase 4: apuestas y quinielas (#296, #340, #345, #349, #356, #361, #366, #370, #375, #380, #384)**
- [x] Ficha de un partido y partido destacado: porcentaje junto a cada cuota y «Margen de la casa».
- [x] 📋 Mis jugadas → ⏳ En juego: «apostado a X · ahora Y ↑/↓/=»; el menú ↩️ cancela también una combinada (devuelta entera) y una 🔔 alerta.
- [x] 🔁 Repetir última: elegir partido → confirmar → se cobra solo al confirmar. 📤 CSV: llega el fichero en privado y se abre en Excel con las tildes bien.
- [x] Quiniela: 🎯 Rellenar favoritos no toca lo ya elegido; reiniciar el bot y volver a pulsar Apostar recupera los pronósticos («📝 borrador recuperado»).
- [x] 🏅 Liga: el menú de competición cambia la clasificación; la general sigue igual.
- [x] `/paneladmin` → ⚽ Apuestas → ⏰ Recordatorio: con horas > 0, quien suele jugar y no ha enviado la quiniela recibe el DM antes del cierre (una sola vez).
- [x] Lunes tras las 10:00: DM del resumen semanal de apuestas, una sola vez por semana. 🔔 en la ficha de un partido: crear una alerta y comprobar que llega el DM al cruzar la cuota.

**Fase 5: pase de batalla (#300, #331, #332, #334, #335, #338, #344, #348, #353, #359, #364)**
- [x] `/pase` → 📊 Topes: lo usado hoy por categoría; 🏆 Top: tu puesto y lo que falta si no estás entre los 10; 🕰️ Historial tras cambiar de temporada.
- [x] Completar las tres misiones del día: +100 XP una vez; tres días seguidos: +100 XP más (racha). Las misiones de tienda y de logro aparecen algún día.
- [x] `/paneladmin` → 🛡️ Pase: cambiar un tope y comprobar que el siguiente mensaje ya lo respeta; elegir canal de anuncios y subir de nivel; poner un objeto en un nivel y reclamarlo; desactivar el pase.
- [x] Último día de la temporada: DM con las recompensas sin cobrar (una sola vez). Ganar un reto: +15 XP de pase.

**Fase 6: niveles, XP y logros (#336, #339, #342, #346, #352, #358, #362, #369, #373, #378, #383)**
- [x] Subir la racha a 3 días: sale el logro «Constante». `/perfil` → 🏆 Rankings → 🔥 Rachas: top con mejor y actual, y tu puesto.
- [x] Un día sin XP con una racha de 3 o más: a las 00:30 llega el DM «Has perdido tu racha» (una sola vez). Con `/paneladmin` → Niveles → ⚙️ Config → 🔥 Racha → 1 día de gracia, faltar un día mantiene la racha.
- [x] 🧢 Tope diario: poner uno bajo, llegar a él y comprobar que no sube más hasta mañana. Ganar 1.000 XP en un día: logro «Tarde intensa».
- [x] Reaccionar al mensaje de otra persona: su XP sube (3 por defecto, una vez por minuto). Comprobar que el bot recibe reacciones en mensajes viejos.
- [x] 🚫 Ignorados: poner un rol sin XP y un canal ×2; comprobar mensajes, reacciones y voz.
- [x] `/perfil` → 👤 Perfil → 📢 Anunciar mis niveles: «no» y subir de nivel: no se anuncia pero se da el rol.
- [x] Domingo 18:00: DM de logros sin reclamar, una vez por semana. `/perfil` → ⚙️ Mis ajustes tiene los tipos «Racha perdida» y «Logros sin reclamar».

**Fase 7: economía, tienda e impuestos (#302, #374, #379, #387, #392, #404, #409, #411, #412, #413, #415, #416)**
- [x] `/tienda` → 🎒 Inventario → 🎁 Gestionar: regalar un objeto (comprobar que sale en Movimientos de los dos y que un candado no se puede), vender a la tienda y poner en el mercado; comprar desde 🏷️ Mercado con otra cuenta.
- [x] ⭐ Seguir un objeto agotado; `/paneladmin` → Catálogo → A la venta con stock: llega el DM. Lo mismo bajando el precio o con 🏷️ Oferta.
- [x] 🏷️ Oferta temporal: el catálogo enseña el precio rebajado y la fecha de fin, la compra cobra ese precio, y al pasar el fin vuelve el normal. 💱 Precios: subida 10 % y comprobar que sube con cada compra.
- [x] 🎟️ Crear un código de 1 uso y canjearlo con dos cuentas (la segunda dice «agotado»).
- [x] 📜 Movimientos → 📤 Exportar: abrir el CSV en Excel y ver las tildes y las columnas.
- [x] 🏪 Negocios: mejorar un negocio, ver el nuevo blanqueo/ingreso y vender (50 % de todo lo pagado).
- [x] Impuestos: 📊 un tramo en una regla de ingreso; 🎯 una meta pequeña del bote; 💼 sueldo a un rol y comprobar el pago (una sola vez al día).

**Fase 8: perfil, clasificación y patrimonio (#347, #350, #355, #360, #368, #372, #377, #388, #391, #394, #397, #401)**
- [x] 💰 Economía: «Próximo cobro de patrimonio» con su estimación, resumen 🏦 Patrimonio y barras de los últimos 30 días (al día siguiente de arrancar con la migración ya hay una fila). 🙈 Ocultar mi economía y mirarlo con otra cuenta (perfil, economía y movimientos).
- [x] Clasificación: 🏆 Rankings → 📅 Esta semana (con y sin canal configurado) y 🗓️ Semanas tras la primera publicación; el lunes, premios distintos por categoría (🪙 Por categoría) y la nueva categoría 📆 El más constante.
- [x] 👤 Perfil: «Premios semanales» tras ganar uno y 🔔 Aviso del domingo (activarlo con otra cuenta que vaya primera y comprobar el DM el domingo a las 20:00).
- [x] Impuestos → 🏦 Patrimonio → 🎭 Roles exentos con un rol de prueba; 🏆 Rankings → 🏦 Patrimonio neto (comprobar que cuenta cripto y negocios).

**Fase 9: cripto y recordatorios (#298, #341, #351, #365, #320)**
- [x] `/cripto` → 💸 Vender → ✏️ Otra cantidad: pedir unas monedas y comprobar que recibes eso (o un poco menos); pedir más de lo que vale tu cartera y ver que no vende.
- [x] 📈 Mercado → 🔔 Alertas y órdenes: una alerta por encima y otra por debajo; mover el precio con compras/ventas y comprobar el DM (una sola vez). Un stop-loss justo por debajo y vender de otra cuenta para bajarlo.
- [x] 🛒 Comprar → 🔁 Compra recurrente (cada 1 h): ver la compra en 🧾 Historial; vaciar el efectivo y ver el DM de ciclo saltado.
- [x] `/recordar nuevo` («en 2 min») y `/recordar lista`: llega el DM; con los DMs cerrados no pasa nada.

**Fase 10: Plex (#299, #381, #385, #389, #393, #399, #403, #406, #410)**
- [x] `/plex` → 🗓️ Estrenos (con el Seerr real: comprobar que `discover/…/upcoming` responde en tu versión) y pedir uno con 📥; 📡 Ahora con y sin nadie viendo algo; 🏆 Campeones tras la próxima publicación del ranking.
- [x] 🎬 Sesión de cine con varias películas (`Dune | Alien`), votar con dos cuentas, 🎯 Sugerir, y ver que el recordatorio nombra la ganadora. Repetir cada semana: comprobar que al empezar la sesión aparece la siguiente.
- [x] 📥 Mis pedidos: pedir algo, cancelarlo desde `/plex`; rechazar una petición en Seerr y ver el aviso (en el canal de novedades o por DM).
- [x] 🎞️ Wrapped → «Ver el del año pasado»; el 1 de enero llegan dos DM (mes y año).

**Fase 11: Duende e IA (#357, #363, #367, #371, #376, #382, #386, #390, #395, #396, #400, #405, #408)**
- [x] `/imagen` y 🔁 Otra versión (con otra cuenta no deja); `/imagenes`; pedirle al Duende «dibújame un gato» en el chat y comprobar el cooldown compartido y la cuota (`IMAGE_GEN_DAILY_LIMIT` bajo).
- [x] Gastar el tope de respuestas por persona (`DUENDE_DAILY_LIMIT_USER` bajo): el resto sigue; reiniciar el bot y ver que el contador se mantiene.
- [x] Mandar una nota de voz de Discord en el canal del Duende (el reconocedor local de `/escuchar` tiene que estar arrancado); `/resumen` con 30 mensajes.
- [x] Recuerdo propuesto por DM: ✏️ Editar (texto corto y texto bueno); con `DUENDE_RECUERDOS_CADUCA_DIAS=0` ver cómo caduca y pierde los botones a las 04:00.
- [x] `/conversación` hablando un rato y terminando: resumen en el canal. `/duende` → Personalidad → voz, y una respuesta por voz; 🧠 Recuerdos → olvidar una nota.

**Fase 12: administración (#398, #402, #407, #417-#425)**
- [x] 🧾 Auditoría: elegir una familia en el menú, pasar de página y refrescar (el filtro se mantiene); «Todas las acciones» lo quita.
- [x] Abrir el historial global del banco, buscar un usuario y abrir una ficha de 🧠 Perfiles: tres filas `consulta.*` en la auditoría; pasar de página no añade filas.
- [x] Cambiar un formulario de Config Global (RTP, tienda, una regla de comandos) y ver en la auditoría el antes y el después; reenviarlo igual → «sin cambios».
- [x] 🩺 Sistema → 💾 Copias: ver la lista, hacer copia ahora (con la de hoy existente pide confirmación) y comprobar `backup.manual`; arrancar el bot pasadas las 04:30 sin la copia de hoy → la crea.
- [x] 🩺 Sistema → 🕒 Tareas: ver «sin ejecutar»/última ejecución, reiniciar y comprobar que se conserva; lanzar una tarea a mano, comprobar `tarea.manual` y 📄 Exportar.
- [x] 🔔 Alertas: apagar una categoría y probar; poner un canal de respaldo, cerrar los DMs al bot y provocar una alerta.
- [x] `/mensaje usuario cuando:` con una hora a 10 minutos: llega con margen de 5 min; cancelar otro desde ✉️ Mensajes; apagar el bot pasada la hora y arrancarlo → llega con el aviso.
- [x] ⚙️ Config Global → 🛠️ Modo mantenimiento: con otra cuenta no admin, comandos y botones dan el mensaje; con admin todo sigue; apagarlo.

---

## T-07 Probar en Discord los equipos favoritos

Issue #530. Se prueba con los partidos que ya haya sincronizados el bot; no hace falta esperar a que salga uno nuevo.

- [ ] `/favoritos seguir equipo:Betis` confirma el equipo y, si tiene un partido próximo, lo menciona. Repetirlo dice que ya lo sigues.
- [ ] `/favoritos lista` enseña el equipo y sus próximos partidos con la hora y las cuotas 1X2.
- [ ] En el siguiente refresco de cuotas (`[APUESTAS]`/log de la Odds API, o `/casino` → ⚽ Apuestas para forzarlo), llega **un DM** con los partidos nuevos del equipo (o varios si hay muchos), sin repetirse en el siguiente refresco.
- [ ] `/perfil` → ⚙️ Mis ajustes → 🔔 Avisos por DM → ⭐ **Equipos favoritos** → apagarlo. Con otro partido nuevo (o borrando su fila de `equipos_favoritos_avisos` en una BD de pruebas) no llega el DM.
- [ ] `/favoritos dejar equipo:Betis` lo quita y `/favoritos lista` vuelve a explicar cómo empezar.

## T-08 Probar en Discord el seguro antirrobo

Issue #526. Con dos cuentas de prueba en el mismo servidor (una víctima y un ladrón) y el cooldown de `/robar` de 2 h.

- [ ] `/perfil` → 💰 Economía → 🛡️ **Seguro antirrobo** enseña la prima, la duración y los límites; al comprarlo descuenta el importe del dinero gastable y muestra hasta cuándo está activo.
- [ ] Con el seguro activo, `/robar` contra esa persona unas cuantas veces: unas falla (multa normal, sin mencionar el seguro) y otras roba la mitad de lo habitual. El ladrón nunca ve el seguro; la víctima sí lo lee en su DM.
- [ ] Intentar comprarlo dos veces seguidas: la segunda avisa del cooldown. Renovar tras la hora extiende desde el vencimiento, y no deja pasar del tope de días.
- [ ] `/paneladmin` → ⚙️ Config Global → 🛡️ Economía → ✏️ Editar seguro: cambiar prima y duración, guardar, y comprobar que `/perfil` ya enseña los valores nuevos; el cambio queda en Auditoría.
- [ ] Dejar vencer el seguro (`UPDATE seguros_antirrobo SET vencimiento = ... WHERE userId = ...` en una BD de pruebas) y comprobar que `/robar` vuelve a comportarse como siempre.

## T-09 Probar en Discord el depósito a plazo

Issue #518. Con una cuenta con dinero en el banco y otra sin él.

- [ ] `/perfil` → 💰 Economía → 📈 **Depósito** enseña los tres plazos con su interés y el dinero que hay en el banco. Sin banco suficiente, los botones salen desactivados.
- [ ] Abrir un depósito a 7 días: el importe sale del banco (no del efectivo), la pantalla muestra el interés y la fecha de vencimiento, y en Movimientos aparece 🏦 Banco.
- [ ] Intentar abrir otro: avisa de que ya hay uno activo. Cancelar el primero: vuelve el principal al banco, sin interés, y el depósito desaparece.
- [ ] Abrir uno a 7 días y adelantar su vencimiento en una BD de pruebas; antes de 5 minutos (o al abrir 📈 Depósito) vuelve al banco con el interés y llega un DM. No se paga dos veces.
- [ ] `/paneladmin` → ⚙️ Config Global → 🛡️ Economía → ✏️ Editar depósito: cambiar mínimo, máximo e intereses; se ven en `/perfil` y queda en Auditoría.

## T-10 Probar en Discord los autoroles

Issue #539. Con roles de prueba por debajo del rol del bot (y uno por encima, para el caso malo).

- [ ] `/paneladmin` → ⚙️ Config Global → 🎭 Autoroles → ➕ Añadir rol: elegir un rol, poner etiqueta y emoji, y guardar. Aparece en la lista.
- [ ] `/autoroles` muestra el rol con ✅/▫️ según lo tenga quien mira; al pulsarlo se lo pone y al volver a pulsarlo se lo quita (la respuesta se actualiza en el sitio).
- [ ] Con dos roles del mismo grupo (por ejemplo, colores), ponerse uno quita el otro.
- [ ] Intentar añadir un rol por encima del bot o gestionado por una integración: lo rechaza con el motivo.
- [ ] Activar el modo mantenimiento: `/autoroles` avisa y no cambia roles.
- [ ] Cada cambio queda en `/paneladmin` → 🩺 Sistema → Auditoría (acción `autoroles.toggle`).

## T-11 Probar en Discord los sorteos programados

Issue #541. Con un canal de pruebas y, si se quiere, un rol y un nivel concretos.

- [ ] `/paneladmin` → ⚙️ Config Global → 🎁 Sorteos → ➕ Nuevo sorteo: elegir canal, premio en dinero y duración; publicar sin requisitos. El mensaje aparece en el canal con el botón 🎟️.
- [ ] Con otra cuenta, pulsar el botón: responde en privado que está dentro y el contador del mensaje sube; volver a pulsarlo lo saca.
- [ ] Crear otro con requisito de rol y nivel: quien no los cumple recibe el motivo y no entra.
- [ ] Esperar al vencimiento (o adelantar `fin` en una BD de pruebas): el bot elige ganadores entre los que siguen cumpliendo, reparte el premio, edita el mensaje con 🏆 y avisa por DM. No se paga dos veces si se reinicia.
- [ ] Probar un premio de objeto del catálogo (único y normal): el único entrega una sola unidad; el normal, una por ganador.
- [ ] Cancelar un sorteo desde el panel: se marca como cancelado, el mensaje se actualiza y queda en Auditoría.

## T-12 Probar en Discord la guardia del Duende

Issue #553. Con un canal de voz de pruebas y dos cuentas (una sin permisos de admin).

- [ ] Desde un canal de voz, `/duende` → 🛡️ Guardia y `/voz` → 🛡️ Guardia: el bot entra a tu canal y el panel de `/duende` enseña «De guardia» con el canal, quién la puso y desde cuándo; en `/voz` la respuesta es privada y el estado enseña «de guardia en…».
- [ ] Sin estar en voz, pulsar 🛡️ Guardia en `/duende` o en `/voz`: se abre el formulario con solo canales de voz; cerrarlo sin elegir no conecta; elegir uno conecta ahí.
- [ ] En un canal sin permiso de Hablar para el bot: avisa en privado de que faltan permisos y no entra.
- [ ] Con la guardia puesta, `/sonidos` y `/voz` suenan en ese canal; las acciones de conexión del panel `/voz` (Entrar, Elegir, +30/+2 h y Salir) avisan de que está de guardia y no la tocan; 💬 Conversación responde que está de guardia y 👂 Escuchar avisa sin escuchar; la guardia sigue.
- [ ] Con la otra cuenta, `/duende`: los botones 🛡️ Guardia y 🚪 Dejar la guardia salen deshabilitados.
- [ ] Esperar más de 2 horas: el bot sigue en el canal.
- [ ] Reiniciar el contenedor: el bot vuelve al mismo canal (y en el log, `Guardias al arrancar: 1 recuperadas`) y el panel `/voz` lo enseña.
- [ ] Borrar el canal (o quitar el permiso de Conectar) y reiniciar: no entra y el log avisa de que descarta la guardia.
- [ ] Desconectar al bot a mano desde Discord: la guardia se acaba y al reiniciar no vuelve.
- [ ] 🚪 Dejar la guardia (quien la puso o un admin): se sale al momento y al reiniciar no vuelve.

## T-13 Probar en Discord el feed de reseñas

Issue #573. Con un canal de texto de pruebas y dos cuentas vinculadas a Plex que hayan terminado alguna película.

- [ ] `/paneladmin` → 🎬 Plex → ⭐ Reseñas: sin canal, la pantalla dice «sin canal» y 🚫 Quitar canal del feed sale deshabilitado. Elegir el canal en el selector: la pantalla lo enseña y queda en Auditoría (`plex.resenas.canal`).
- [ ] Reseñar una película (desde el DM o desde la ficha de `/plex` → ⭐ Reseñas): en el canal sale el título, las estrellas, el extracto y la mención del autor, sin que le llegue aviso.
- [ ] Cambiar esa misma reseña: no sale otro mensaje.
- [ ] Reseñar con «Contiene spoilers» marcado: sale «⚠️ contiene spoilers» y nada del texto.
- [ ] Con la otra cuenta, ocultar sus reseñas en `/plex` → ⭐ Reseñas y reseñar algo: no sale nada en el canal.
- [ ] 🚫 Quitar canal del feed y reseñar otra: no se publica; queda en Auditoría.
- [ ] Borrar el canal del feed (o quitar al bot el permiso de enviar) y reseñar: la reseña se guarda y el log avisa.

## T-14 Probar en Discord Mi cine

Issue #574. Con una cuenta vinculada a Plex que tenga reseñas e historial, y otra sin vincular.

- [ ] `/plex` → ⭐ Reseñas: la primera fila tiene 5 botones, el último 📊 Mi cine.
- [ ] Pulsar 📊 Mi cine: la pantalla (solo la ves tú) enseña tus reseñas (cuántas, la media que das y la del servidor), tu película mejor y peor valorada, el género y la década que más ves, tu racha actual y la mejor frente a la media del servidor, y «Tu 2026 hasta hoy».
- [ ] Comprobar a mano un par de cifras con la BD o con lo que recuerdas (número de reseñas, mejor película, horas del año).
- [ ] Con otra cuenta, ocultar sus reseñas (🙈 Ocultar) y volver a Mi cine: la media del servidor cambia y ya no cuenta las suyas.
- [ ] 🖼️ Imagen del año: llega aparte, solo para ti, la imagen del Wrapped con tus series del año. Sin series este año, el botón no sale.
- [ ] Con la cuenta sin vincular: Mi cine solo enseña las reseñas y explica que falta vincular Plex.
- [ ] ⬅️ Reseñas vuelve a la lista de tus reseñas.

## T-15 Probar en Discord la ruleta de películas

Issue #576. Con una cuenta vinculada a Plex que haya visto algunas películas, y otra sin vincular.

- [ ] `/plex` → ⭐ Reseñas: la primera fila sigue con 5 botones y 🎲 Ruleta sale en la última fila, junto a ⬅️ Plex.
- [ ] Pulsar 🎲 Ruleta: sale la ficha de una película que **no has visto** (comprobar con tu historial de Plex), con géneros, director, biblioteca y, si tiene reseñas, la media del servidor.
- [ ] ⭐ Puntuar al verla sale desactivado y el pie explica que se puntúa al verla.
- [ ] 🎬 Otra varias veces: nunca repite la que había en pantalla y nunca propone algo ya visto.
- [ ] Elegir un género en el menú: la película es de ese género. Elegir una década: es de esa década. «Cualquier género» / «Cualquier década» quitan el filtro.
- [ ] Tras desplegar (migración 078), cuando se hayan pedido o refrescado fichas de películas (las nuevas, o las de más de 30 días; en el log de Plex): sale el menú ⏱️ Duración máxima; elegir «Hasta 2 h»: la película dura 2 h o menos (comprobarlo en Plex).
- [ ] Combinar filtros hasta que no quede nada: dice «No queda ninguna…» y 🧹 Quitar filtros vuelve a tirar sin filtros.
- [ ] Con un género que solo tenga una película sin ver: 🎬 Otra sale desactivado y dice que es la única.
- [ ] 📝 Quiero ver: la ficha dice «apuntada» y el botón pasa a ✅ En tu lista; en `/plex` → 📝 Quiero ver sale con «ya está en Plex» y no llega ningún DM de aviso.
- [ ] Con la cuenta sin vincular: 🎲 Ruleta explica que falta vincular Plex y solo ofrece ⬅️ Reseñas.
- [ ] ⬅️ Reseñas vuelve a la lista de tus reseñas.

## T-16 Probar en Discord los tickets de soporte

Issue #537. Con un canal de texto para los tickets, otro para las transcripciones, un rol de staff y dos cuentas (una sin
el rol ni permisos de admin).

- [ ] `/paneladmin` → ⚙️ Config Global → 📣 Comunidad → 🎫 Tickets: sin configurar dice lo que falta y 📤 Publicar panel sale deshabilitado. Elegir canal, rol y canal de transcripciones: «✅ Guardado» y queda en Auditoría (`tickets.config`, familia 🎫 Tickets).
- [ ] Quitar al bot «Crear hilos privados» en el canal de tickets y guardar otra vez: avisa de lo que le falta; 📤 Publicar panel no publica y dice por qué. Devolver el permiso.
- [ ] 🏷️ Categorías: poner «Duda», «Reporte» y «Apelación» (una por línea) y guardar; vaciarlo deja solo «General».
- [ ] 📤 Publicar panel: el panel 🎫 Soporte aparece en el canal de tickets con el botón 🎫 Abrir ticket (enlace en el aviso y fila `tickets.publicar` en Auditoría).
- [ ] Con la cuenta sin rol: 🎫 Abrir ticket → formulario con las categorías → enviar. Se crea un hilo privado con su nombre, la cuenta está dentro, el rol de staff recibe la mención y el resto del servidor no ve el hilo.
- [ ] El staff entra en el hilo (por la mención) y contesta; el autor ve la respuesta.
- [ ] Con el ticket abierto, volver a pulsar 🎫 Abrir ticket: responde que ya tienes uno y enlaza el hilo.
- [ ] Otra cuenta sin rol que no es el autor pulsa 🔒 Cerrar ticket en ese hilo (si consigue verlo): «Solo quien abrió el ticket o el staff».
- [ ] El autor pulsa 🔒 Cerrar ticket → Cancelar: sigue abierto. Otra vez → ✅ Sí, cerrar: el hilo recibe el aviso con mención al staff, el botón queda desactivado y el hilo bloqueado y archivado.
- [ ] En el canal de transcripciones sale el registro (abierto por, cerrado por, fechas, duración, mensajes) con `ticket-N.txt`, y el .txt tiene toda la conversación en orden con la hora de Madrid.
- [ ] Justo después, el autor pulsa 🎫 Abrir ticket: le dice que espere (unos 60 minutos). Pasada la hora, puede abrir otro.
- [ ] Abrir otro y cerrarlo desde la cuenta del staff: el aviso de cierre no menciona al rol.
- [ ] Borrar a mano el hilo de un ticket abierto y volver a pulsar 🎫 Abrir ticket: deja abrir uno nuevo.
- [ ] Quitar al bot «Adjuntar archivos» en el canal de transcripciones y cerrar un ticket: se cierra igual y avisa de que no pudo guardar la transcripción.

## T-17 Probar en Discord ambos marcan y doble oportunidad

Issue #532. Con `ODDS_MERCADOS_EXTRA=btts,double_chance` en `.env` y créditos de la Odds API.

- [ ] Tras actualizar las cuotas, en el log aparece «Mercados adicionales de …: N partidos».
- [ ] La ficha de un partido con esas cuotas muestra una fila con ⚽ Ambos marcan: Sí/No y 🔀 Doble oportunidad 1X/12/X2, y la leyenda.
- [ ] Un partido sin esas cuotas se ve como antes.
- [ ] Apostar a «Doble oportunidad: X2»: se cobra una vez y sale en 🧾 Mis jugadas con su nombre completo.
- [ ] Sumar «Ambos marcan: Sí» a una combinada con otro partido.
- [ ] Con un partido ya empezado (y `ODDS_DIRECTO=1`), los botones nuevos no salen y no se puede apostar.
- [ ] Al liquidar, comprobar el pago con un empate (1X y X2 cobran, 12 no).

## T-18 Probar en Discord los roles temporales

Issue #543. Con un rol de pruebas por debajo del bot y otra cuenta.

- [ ] `/paneladmin` → ⚙️ Config Global → ⏳ Roles temporales → ➕ Dar rol temporal: elegir persona, rol, 1 día y aviso «Sí». El rol aparece al momento y llega el DM.
- [ ] La lista muestra persona, rol, quién lo dio y cuándo vence.
- [ ] Elegirlo → 🔁 Renovar 2 días: el vencimiento pasa a 3 días desde el principio.
- [ ] ➖ Quitar ya → ✅ Sí: el rol desaparece, llega el DM y la lista queda vacía.
- [ ] Intentar dar un rol de una integración o por encima del bot: explica el motivo y no lo da.
- [ ] Dar uno de 1 día, apagar el bot, adelantar `vence` en una BD de pruebas y arrancar: el rol se quita al arrancar.
- [ ] Borrar el rol en Discord: su asignación desaparece de la lista.
- [ ] 🧾 Auditoría → filtro ⏳ Roles temporales: están todos los cambios.

## T-21 Probar en Discord las estadísticas del servidor

Issue #538. Tras un día de uso con el bot nuevo.

- [ ] `/paneladmin` → ⚙️ Config Global → 📊 Estadísticas: sale la gráfica de mensajes de 7 días, con total, media, mejor día y variación.
- [ ] Cambiar a 30 y 90 días y a cada métrica del desplegable: la gráfica y los números cambian y el botón del rango actual queda marcado.
- [ ] 🔄 Actualizar está deshabilitado los primeros 5 minutos y luego recalcula.
- [ ] Con 90 días de economía el panel responde sin que el bot se quede colgado.
- [ ] Con una cuenta sin admin no se puede abrir; en 🧾 Auditoría aparece quién lo abrió (`consulta.estadisticas`).

## T-19 Probar en Discord los avisos y strikes

Issue #542. Con una cuenta de staff (sin ser admin) y otra normal.

- [ ] `/paneladmin` → ⚙️ Config Global → ⚠️ Moderación → 🛡️ Staff y canal: elegir el rol de staff y un canal de log.
- [ ] Con la cuenta de staff, `/avisar usuario motivo`: el avisado recibe el DM con el motivo y en el canal de log sale la línea (sin notificar a nadie).
- [ ] Con una cuenta sin permisos, `/avisar` responde que solo el staff puede.
- [ ] Avisar tres veces a la misma persona: a los admins les llega «Medida sugerida: ⚠️ Aviso serio» y el bot no hace nada más.
- [ ] 🔎 Consultar a esa persona: salen los tres avisos con motivo, quién y cuándo; retirar uno y limpiar el resto con confirmación.
- [ ] 📏 Umbrales y caducidad: poner umbrales desordenados da error; unos válidos se guardan.
- [ ] 🧾 Auditoría → filtro ⚠️ Moderación: están todos los cambios.

## T-20 Probar en Discord el calendario

Issue #540. Con alguna sesión de cine, un cumpleaños guardado y partidos sincronizados.

- [ ] `/calendario`: sale la semana actual agrupada por día, con las horas en tu zona; la sesión de cine enlaza a su mensaje.
- [ ] ◀ ▶ cambia de semana; 🗓️ Por meses enseña el mes y navega por meses. Una semana vacía lo explica.
- [ ] El desplegable enseña el detalle de un evento con la fecha completa y la cuenta atrás.
- [ ] `/paneladmin` → ⚙️ Config Global → 📅 Calendario → ➕ Añadir evento con una fecha en 10 minutos: aparece en `/calendario`.
- [ ] ⚙️ Ajustes: canal de pruebas y 15 minutos. A los 5 minutos del evento llega un solo recordatorio al canal.
- [ ] Reiniciar el bot antes de que empiece: no se repite el recordatorio.
- [ ] Borrar el evento desde el desplegable: desaparece del calendario y queda en 🧾 Auditoría.

## T-22 Probar en Discord el cash-out

Issue #529. Con apuestas a partidos con cuotas recién actualizadas (abrir la lista de partidos las refresca).

- [ ] /casino → 📋 Mis jugadas → ⏳ En juego: sale el menú 💸 Retirar ya con el valor de cada apuesta.
- [ ] Elegir una: la confirmación enseña el valor y hasta qué hora vale. Confirmar: llega al efectivo y en Movimientos sale «Cash-out: …».
- [ ] Esperar más de 60 s y confirmar: dice que caducó y enseña el valor nuevo.
- [ ] La apuesta retirada ya no sale en ⏳ En juego y en 📋 Resueltas sale «💸 Retirada (+N)». Al liquidar el partido no se paga otra vez.
- [ ] Una combinada con una pata ya fallada no sale en el menú.
- [ ] Una apuesta a marcador exacto no se puede retirar.

## T-23 Probar en Discord las apuestas de sistema

Issue #534. Con tres partidos próximos con cuotas.

- [ ] Sumar 2 partidos al boleto: 🎛️ Sistema está deshabilitado. Con 3, se activa.
- [ ] 🎛️ Sistema → «2 de 3» y 100: la confirmación dice 3 combinaciones, coste 300, lo máximo que se cobra y que se puede fallar 1 partido. No se ha cobrado nada todavía.
- [ ] ✅ Apostar: se cobran 300 una sola vez y el boleto queda vacío.
- [ ] En 📋 Mis jugadas → ⏳ En juego sale el sistema con sus partidos y sus 3 combinaciones.
- [ ] Al liquidar, con un partido fallado, se cobra solo la combinación de los otros dos y sale en 📋 Resueltas.
- [ ] Con 5 partidos y un importe que haga pasar de 50.000, la confirmación avisa y no deja apostar.

## T-24 Probar en Discord el exchange de apuestas

Issue #533. Con dos cuentas y un partido próximo.

- [ ] En la ficha del partido, 🔁 Exchange abre el libro en privado (vacío al principio).
- [ ] Cuenta A: ➕ A favor del local @2,5 con 200: la confirmación dice lo que cobra y la comisión; al publicar se le retienen 200 y la orden sale en el libro.
- [ ] Cuenta B: 🤝 En contra del local hasta 2,5 cubriendo 100: la confirmación dice el riesgo (150); al cruzar se le retiene.
- [ ] Cuenta A, 📋 Mis órdenes: la orden sale «en parte»; cancelar devuelve los 100 sin cruzar.
- [ ] Cuenta A no puede cruzar su propia orden.
- [ ] Al empezar el partido, una orden sin cruzar se devuelve sola.
- [ ] Al liquidar, quien gana cobra lo suyo y lo del otro menos el 2 % de su ganancia, una sola vez.

## T-25 Probar en Discord las elecciones a la presidencia

Con 5 cuentas (una admin), un canal para el panel, un rol «Presidente» por debajo del bot y una categoría. En ⏱️ Duraciones,
pon todas las fases a 0,01 días (unos 15 minutos) y en 🛡️ Límites la antigüedad a 0.

- [ ] /paneladmin → ⚙️ Config Global → 🗳️ Elecciones → 📍 elige canal, rol y categoría; 🗳️ Abrir elecciones publica el panel.
- [ ] Las 5 cuentas se presentan con 🙋; una se retira con 🚪 y vuelve.
- [ ] Al cerrar la inscripción (o ⏭️ Cerrar fase ya) empiezan las primarias. Votar en 🔒 secreto no sale en el panel; en 📢 público sí («X → Y»). Cambiar el voto no suma otro.
- [ ] Al cerrar las primarias se anuncia la clasificación y pasan 4.
- [ ] Los finalistas escriben el programa con ✍️ (partido, eslogan, título y texto); dos no pueden usar el mismo partido. El partido y el eslogan salen en el panel y en la papeleta.
- [ ] Al empezar las generales llega un DM con los programas, cada uno con su partido y su eslogan (no a quien lo apagó en `/perfil` → ⚙️ Mis ajustes).
- [ ] Al cerrar las generales se anuncia el presidente y recibe el rol.
- [ ] /presidente mover, desconectar, silenciar 2 y ensordecer 2 a una cuenta normal funcionan; contra la admin o alguien con el rol de staff, los rechaza. Repetir sobre la misma persona pide esperar.
- [ ] El silencio se quita solo a los 2 minutos.
- [ ] /presidente crear-canal crea el canal en la categoría; con el tope lleno lo rechaza; borrar-canal solo borra los suyos.
- [ ] ⚖️ Destituir (o el fin del mandato) quita el rol, borra sus canales y deshace sus castigos.

## T-26 Probar en Discord las listas de películas

Issue #575. Con dos cuentas y la biblioteca de Plex sincronizada.

- [ ] `/plex` → ⭐ Reseñas → 📚 Listas → ➕ Nueva lista crea la lista y la abre.
- [ ] ➕ Añadir → buscar «dun» (sin tilde ni mayúscula) enseña lo que hay en Plex; elegir uno lo añade al final. Algo que no está en Plex no sale.
- [ ] Elegir un título en el desplegable: ⬆️ y ⬇️ lo mueven, ❌ lo quita y ⭐ Ficha abre su ficha (también sin reseñas).
- [ ] 🔒 Hacer privada: la otra cuenta no la ve en 🌍 Públicas; 🌍 Hacer pública, sí, pero sin botones de dueño.
- [ ] ✏️ Editar cambia título y descripción; 🗑️ Borrar pide confirmación y la borra.

## T-27 Probar en Discord la lotería semanal

Issue #524.

- [ ] ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía → ✏️ Lotería: elige canal, precio y tope.
- [ ] `/loteria` → 🎲 Boleto al azar cobra el precio del efectivo y sube el bote; ✍️ Elegir números con «20 3 12 7» guarda «3 7 12 20»; números mal escritos avisan sin cobrar.
- [ ] Al llegar al tope, los botones de comprar se desactivan.
- [ ] El domingo a las 21:00 (o al arrancar si estaba apagado) sale el anuncio en el canal; si nadie acierta, el bote pasa al siguiente sorteo.

## T-28 Probar en Discord las subastas

Issue #519. Con tres cuentas: A vende, B y C pujan.

- [ ] A: `/subastas` → ➕ Subastar → elige un objeto, precio 100, incremento 10, 24 h: desaparece de su inventario y sale en 🔨 Abiertas.
- [ ] B puja 100 (se le retiene); C puja 105 y le dice que el mínimo es 110; C puja 110 y B recibe un DM con la devolución.
- [ ] A no puede pujar en lo suyo ni cancelarla ya con pujas.
- [ ] Al cerrar, C tiene el objeto, A recibe 110 menos 5 de comisión y los dos reciben un DM.

## T-29 Probar en Discord los préstamos entre jugadores

Issue #520. Con dos cuentas: A presta y B recibe.

- [ ] A: `/prestamo proponer` a B con 100, 10 % y 1 día: B recibe un DM con ✅ y ❌.
- [ ] B acepta en el DM: 100 pasan del banco de A al de B y A recibe un DM.
- [ ] B: `/prestamo ver` → 💰 Pagar una parte de 50 y después 💸 Pagar todo: el préstamo se cierra y A recibe 110 en el banco.
- [ ] Otro préstamo sin pagar: al vencer se cobra solo; si B no tiene, queda en deuda y los dos reciben un DM.

## T-30 Probar en Discord los encargos semanales

Issue #523.

- [ ] `/perfil` → 💰 Economía → 📋 Encargos enseña tres encargos (fácil, medio y difícil) con su barra y cuándo caducan.
- [ ] Haz lo que pide uno (por ejemplo, `/trabajar` o escribir mensajes): la barra avanza.
- [ ] Al completarlo, la recompensa se cobra sola (sin botón), suma el efectivo con su impuesto y queda «✅ cobrado»; la pantalla no trae botones de cobrar y un botón antiguo de mensaje ya enviado no paga otra vez.
- [ ] Con el pase de batalla apagado, los encargos siguen avanzando.

## T-31 Probar en Discord los torneos de casino

Issue #525. Con tres cuentas.

- [ ] ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía → 🏆 Crear torneo: tragaperras, 50 🪙, empieza en 2 minutos y dura 1 hora. Sale el mensaje en el canal.
- [ ] Las tres cuentas se inscriben: el bote sube a 150 y el efectivo de cada una baja 50.
- [ ] Al empezar sale el anuncio; jugando a la tragaperras la clasificación cambia (otros juegos no cuentan).
- [ ] Al terminar, el bote se reparte 75 / 45 / 30 y se anuncia.
- [ ] Un torneo con un solo inscrito se cancela al empezar y le devuelve la inscripción.

## T-32 Probar en Discord las carreras

Issue #535.

- [ ] ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía → 🏇 Carreras: elige un canal. En el siguiente minuto sale la carrera con 6 botones y sus cuotas.
- [ ] Apuesta 50 a un caballo: se cobra y el mensaje cuenta la apuesta; una segunda apuesta en la misma carrera se rechaza.
- [ ] Dos minutos antes de la salida sale el aviso; a la hora, el mensaje se anima y se anuncia el ganador. Si acertaste, cobras lo apostado × la cuota.
- [ ] Justo después se abre la siguiente carrera.

## T-33 Probar en Discord el bingo

Issue #528. Con dos o tres cuentas.

- [ ] `/bingo` abre la sala y cobra la entrada; las otras cuentas entran con 🎟️ Entrar y el bote sube.
- [ ] 🎫 Mi cartón enseña tu cartón en privado (a quien no está, se lo dice).
- [ ] ▶️ Empezar ya solo funciona para quien la abrió; al empezar, el mensaje canta una bola cada 3 segundos.
- [ ] Al completar un cartón sale «¡Bingo!» y el ganador cobra el bote.
- [ ] Una sala con un solo jugador se cancela a los 2 minutos y le devuelve la entrada.

## T-34 Probar en Discord la recompensa por invitar

Issue #522. Con una cuenta que invite y otra (de más de 7 días) que entre.

- [ ] Con el permiso Gestionar servidor, la cuenta A crea un enlace y la B entra con él: `/invitaciones` de A enseña a B como ⏳ pendiente.
- [ ] Entrar con el enlace del servidor (vanity) no cuenta.
- [ ] Si B sale y vuelve a entrar, no se apunta otra vez.
- [ ] Pasados 7 días con B en nivel 5, A cobra 500 🪙 y recibe un DM.

## T-35 Probar en Discord el póker

Issue #531. Con dos o tres cuentas.

- [ ] `/poker abrir compra:2000` abre la mesa y cobra 2.000 de efectivo; las otras cuentas se sientan con 🪑.
- [ ] ▶️ Repartir (quien abrió): salen las ciegas, cada uno ve sus cartas con 🃏 y solo quien tiene el turno puede actuar.
- [ ] Jugar una mano entera con una subida y un all-in: el bote y los laterales se reparten bien en el showdown.
- [ ] Dejar pasar 45 segundos: se pasa o se retira solo.
- [ ] Levantarse a media mano no deja; entre manos, cobra las fichas al efectivo.

## T-36 Probar la IA híbrida: Gemini + OpenCode de fondo

Plan en [IA-GEMINI-OPENCODE.md](IA-GEMINI-OPENCODE.md). Antes de probar, recargar 10 € en AI Studio y
actualizar el `.env` de Portainer.

- [ ] `GEMINI_MODEL=gemini-2.5-flash-lite`; hablar con el Duende y comprobar que responde y usa una tool real
      (`consultar_saldo`).
- [ ] `IMAGE_GEN_MODEL=gemini-3.1-flash-lite-image`; `/imagen` con y sin imagen de referencia.
- [ ] `GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts`; ✍️ Decir en `/voz` en un canal de voz.
- [ ] `OPENCODE_FONDO=1` + `OPENCODE_API_KEY`; dejar el cron de trofeos y comprobar que los nombres salen.
- [ ] Forzar un fallo de OpenCode (clave mala): la tarea vuelve a Gemini y no se pierde.
- [ ] `/trabajar` con OpenCode: que `hy4-flash` conteste en español y bien; si no, probar `mimo-v2.6-flash`.
- [ ] Trofeos con OpenCode: que `hy4-flash` acepte `response_format: json_object` (si no, en el log sale
      el aviso y caen a Gemini).
- [ ] Al arrancar, el log dice qué modelo de Gemini usa el Duende: si `2.5-flash-lite` no llama a tools,
      habrá pasado solo a `3.1-flash-lite`.
- [ ] Pasar el bloque `logging` del stack de producción (json-file, 10m×3) a `deploy/portainer-stack.yml`.
- [ ] Revisar `logs/app-log.txt`: sin claves ni `Authorization: Bearer` en claro.

## T-37 Probar en Discord el sonido de entrada

- [ ] `/sonidos` → ⚙️ Opciones → 🚪 Mi entrada: elegir uno y quitarlo.
- [ ] Con `/voz` conectado en un canal, entrar en él: suena tu sonido. Silenciarte no lo repite.
- [ ] Salir y volver a entrar enseguida: no suena (5 minutos).
- [ ] Entrar a otro canal distinto del bot: no suena.

## T-39 Probar en Discord los sonidos a la vez

- [ ] Pulsar dos sonidos seguidos: se oyen juntos, sin cola ni aviso de espera (también sin ser admin).
- [ ] Pulsar seis largos: suenan como mucho cinco.
- [ ] ⏹️ Parar los corta todos.
- [ ] Pulsar uno largo que ya suena: vuelve a empezar y no se oye dos veces.
- [ ] Sin `/voz` conectado, el bot sale del canal poco después de acabar el último.

## T-44 Probar en Discord los botones de conectar del panel /voz

- [ ] En un panel `/voz` publicado antes de #969 o en un mensaje antiguo con `conectar_*`, +30 min, +2 h y Salir siguen respondiendo y respetan el permiso `voz`.
- [ ] +30 min alarga sobre lo que quedaba; Salir saca al bot; con guardia no cambian nada.
- [ ] 🔊 Sonidos publica el panel y quita el anterior del canal.

## T-45 Probar en Discord la XP por sonidos

- [ ] Con dos personas en voz, pulsar un sonido da XP (ver /perfil); a solas, no.
- [ ] Pulsar seguido solo cuenta cada 5 s, y los sonidos suenan todos.
- [ ] Al usar otra persona tu sonido ganas XP.
- [ ] `/paneladmin` → 🔊 Sonidos → ✨ XP cambia las cifras.

## T-46 Probar en Discord el color de nombre (🎨 en /perfil)

- [ ] Sin el nivel 50 dice desde cuál se desbloquea.
- [ ] En `/perfil` → ⚙️ Mis ajustes → 🎨 Color de nombre, con el nivel, elegir un color dibuja la vista previa de tu nombre y no lo cambia hasta pulsar ✅ Confirmar; cancelar vuelve al menú; confirmar lo aplica y elegir otro quita el anterior; «Quitar mi color» lo retira. Los menús de colores ya publicados siguen funcionando.

## T-47 Probar en Discord conectar desde /voz: aviso, gente y ventajas (#650, #651, #797)

- [ ] Con el bot en un canal (pedido desde el panel `/voz`), 5 minutos antes de caducar avisa en el canal donde se pidió con el botón **+2 h**; el botón alarga la estancia y no se repite el mismo aviso.
- [ ] Con el canal vacío no avisa y sale al caducar.
- [ ] Con una persona en el canal al caducar, el bot no sale; sale solo cuando el canal se queda vacío.
- [ ] Con solo bots en el canal, sale al caducar.
- [ ] En modo guardia no avisa ni caduca.
- [ ] Sin el nivel 12, 📍 Elegir → 4 horas dice que es una ventaja desde el nivel 12; con el nivel 12, conecta 4 horas.
- [ ] Sin el nivel 20, `/duende` → 🛡️ Guardia dice que es una ventaja del nivel 20; con el nivel 20, funciona y una guardia ya existente se puede dejar.

## T-48 Probar en Discord las ventajas por nivel y el panel admin

- [ ] `/paneladmin` → Niveles → 🎁 Ventajas lista todas las ventajas con sus escalones; elegir una abre el formulario con
      los valores actuales y guardar `12:180, 20:300` cambia `/perfil`; dejarlo vacío vuelve a los de por defecto; un valor
      inválido (por ejemplo `20:300, 10:180`) se rechaza sin tocar nada; queda fila en 🧾 Auditoría.
- [ ] Con el nivel 12, el depósito a plazo y `/perfil` → Economía muestran más interés; con el 25, la confirmación de
      `/tienda` enseña el precio rebajado y cobra menos.
- [ ] Con el nivel 16/30, el casino deja apostar por encima del tope del servidor (+25/+50 %) y el seguro antirrobo cuesta
      un 25 % menos desde el 16.
- [ ] Con el nivel 8/20, `/trabajar` espera menos (20/40 %); el aviso de espera y el siguiente uso lo respetan.
- [ ] Con el nivel 8/16/25 se pueden pedir 1/2/3 peticiones más al día en Seerr/Plex (probando ambos caminos).
- [ ] Sin el nivel 20, `/plex` → 🎬 Sesión de cine dice desde qué nivel se desbloquea; con el nivel 20 abre el formulario.
- [ ] Con el nivel 20/30, `/loteria` deja comprar 1/2 boletos más y un sorteo con pocos participantes favorece a quien
      tiene la ventaja.
- [ ] Con el nivel 12, `/duende` → 🧠 Recuerdos deja guardar más de 15 notas y el Duende las tiene en cuenta.

## T-49 Probar en Discord escuchar en privado (#757)

- [ ] `/sonidos` → ⚙️ Opciones → 👂 Escuchar en privado: se abre en privado solo con los sonidos que puedes usar.
- [ ] Elegir uno: llega su audio adjunto en privado; no suena en ningún canal y no suma en «Más usados».
- [ ] Un sonido con 🔒 de otro rol no sale en la lista.

## T-56 Probar en Discord el volumen general guardado (#857)

- [ ] En `/sonidos` → ⚙️ Opciones, sube o baja el volumen general (por ejemplo al 120 %) y comprueba que un sonido suena a
      ese volumen.
- [ ] Reinicia el bot y vuelve a abrir `/sonidos` → ⚙️ Opciones: el volumen sigue en el 120 % y los sonidos suenan igual
      de fuerte que antes de reiniciar.
- [ ] Los topes de 25 % y 200 % y la regla de #831 (solo admins o quien esté en el canal de voz del bot) siguen igual.

## T-57 Probar en Discord /sonidos en móvil y escritorio (#858)

- [ ] Cualquier miembro ejecuta `/sonidos` y recibe el panel; Discord acepta el mensaje con 38 componentes (en móvil y en
      escritorio).
- [ ] El borde es azul y pasa a verde mientras suena un sonido; el botón del que suena sale en azul y vuelve a gris al
      acabar. «Sonando ahora»/«Último» dice quién lo lanzó; con más de 3 sonando se ven 3 y «y N más».
- [ ] El selector de categoría solo aparece si hay categorías, filtra y vuelve a la página 1; «Todas» y «Sin categoría»
      funcionan; si se borra la categoría elegida, el panel vuelve a «Todas» sin romperse.
- [ ] Con más de 20 sonidos sale `1/2 ▸` y pagina correctamente; los de menos de 36 h llevan 🆕 y los de roles 🔒.
- [ ] Pulsar un sonido, 🎲 Aleatorio y ⏹️ Parar respetan los roles, el horario de silencio y la regla de voz.
- [ ] Al subir, renombrar o borrar un sonido el panel se repinta solo; al publicar `/sonidos` otra vez en el canal se
      borra el panel anterior y queda registrado el nuevo.
- [ ] ⚙️ Opciones abre el menú privado V2 de Opciones (lo detallan T-59 y T-60).
- [ ] Un botón de un mensaje antiguo que no sea el panel registrado responde en privado «Este panel es antiguo. Abre
      /sonidos de nuevo.».

## T-58 Probar en Discord MyInstants en el panel de sonidos (#859)

- [ ] 🔎 MyInstants en `/sonidos` abre los populares en el mismo mensaje en móvil y escritorio, con borde naranja,
      separadores entre título/resultados/controles y sin errores de componentes; con 20 resultados el mensaje se ve
      completo (34 componentes).
- [ ] 🔎 Buscar abre el modal, acepta hasta 40 caracteres y muestra el título con la búsqueda y quién busca; con más de 20
      resultados se pagina con `Página N ▸` y conserva la búsqueda.
- [ ] Dos personas buscando a la vez: manda la última búsqueda y el título dice quién buscó; si la otra persona pagina o
      pulsa un resultado, el título sigue diciendo quién buscó.
- [ ] Pulsar un resultado nuevo (que no está en caché) descarga y suena en el canal sin mostrar ningún aviso «Descargando…»;
      si falla, llega un aviso privado con el error. Una segunda pulsación mientras descarga se ignora en silencio (sin
      «Ya se está descargando») y una pulsación mientras suena lo reinicia. El mismo resultado ya en caché suena sin aviso.
- [ ] El panel se pone en azul y una ráfaga de cambios hace un pintado inmediato y como mucho
      uno final.
- [ ] Con los sonidos de fuera apagados o solo para ciertos roles, quien no puede recibe el aviso privado de 🔒.
- [ ] Pulsar ⭐ Guardar último lo añade a tus favoritos con el aviso de siempre.
- [ ] ↩️ Volver recupera el panel normal con la página, categoría y orden de antes; sin pulsar nada vuelve solo a los 3
      minutos, y cualquier pulsación de la vista reinicia el plazo.
- [ ] Mientras está en MyInstants, subir o renombrar un sonido no pisa la vista; al reiniciar el bot con el panel en
      MyInstants, al arrancar vuelve al panel normal.
- [ ] Al pulsar un resultado de MyInstants suena y su botón se pone azul; al acabar vuelve a
      gris. Si suenan varios a la vez, todos salen en azul, y la cabecera enseña «Sonando ahora» con quién lo lanzó (hasta
      3 líneas y «y N más»).
- [ ] El repintado de MyInstants no cambia la búsqueda, la página ni quién busca, no renueva la vuelta a los 3 minutos y
      si se pide otra página mientras hay un repintado pendiente se queda la página nueva.
- [ ] ⏹️ Parar y 🎲 Aleatorio funcionan desde la vista de MyInstants con las reglas de siempre.

## T-59 Probar en Discord ⚙️ Opciones del panel de sonidos en V2 (#860)

- [ ] ⚙️ Opciones en `/sonidos` abre un mensaje privado V2 azul en móvil y escritorio, con Estado, Sonido, Panel, Tuyo y
      Añadir separados; se ven 29 componentes con selector de categoría (27 sin categorías), Tuyo en dos filas, y sin errores
      de Discord.
- [ ] El estado enseña el canal del bot o «no está conectado», la barra de volumen y el orden y categoría actuales; el
      volumen lo oye todo el servidor y lo avisa.
- [ ] 🔉 -10 % y 🔊 +10 % cambian el volumen al momento y repintan el panel; con admin o en el canal del bot funcionan y
      sin permiso el aviso sale dentro del menú. Los topes 25–200 % se respetan.
- [ ] El botón de orden y el texto no se contradicen al recorrer nombre → uso → fecha y conserva la categoría; el selector
      de categoría conserva el orden y vuelve a la página 0. Ambos repintan el panel público.
- [ ] Con el panel en MyInstants o borrado, orden, categoría y volumen no llaman a repintar el panel; orden y categoría lo
      dicen en el menú.
- [ ] 🏆 Más usados abre el ranking V2 con ↩️ Volver y Volver relee el estado del panel.
- [ ] 🗣️ Decir abre el modal con la voz global marcada, suena la frase, sale en «Sonando ahora» y no da XP; si falla avisa
      en privado. 📁 Proponer archivo sube la propuesta con nombre y archivo y avisa en privado con el resultado.
- [ ] 📺 YouTube valida enlace, desde/hasta y nombre, descarga de una en una por persona y muestra la vista previa V2
      privada con el audio adjunto visible; ▶ Soltar en el canal lo oye sin guardarlo ni dar XP, 💾 Guardar/📥 Proponer
      según permisos y ventaja `sin_aprobacion`, y Descartar actualiza el mensaje.
- [ ] Un botón o modal de Opciones de otro servidor o con token caducado/ajeno avisa en privado sin tocar nada.

## T-60 Probar en Discord Mi entrada, Favoritos y Escuchar en privado en el panel de sonidos (#861)

- [ ] En ⚙️ Opciones, Tuyo muestra dos filas: 🚪 Mi entrada · ⭐ Favoritos y 👂 Escuchar · 🏆 Más usados, con etiquetas cortas
      que caben en móvil y escritorio; el menú sigue sin errores de componentes (29 con categorías, 27 sin).
- [ ] 🚪 Mi entrada abre en el mismo mensaje privado V2 azul, dice el sonido actual (o «ninguno») y el texto de siempre, y
      ofrece un selector con los sonidos que esa persona puede usar, de 25 en 25 si hay más. Elegir guarda, Quitar borra y
      ↩️ Volver regresa al menú.
- [ ] Un sonido con roles que no tienes no sale en el selector; si se fuerza uno sin permiso o ya borrado, no cambia la entrada.
      Al entrar (o moverse) al canal de voz donde ya está el bot, suena el sonido elegido y no suena si lo quitas.
- [ ] ⭐ Favoritos abre en el mismo mensaje privado V2 azul; sin favoritos avisa y deja ➕ Añadir; con 40 favoritos (y uno de
      MyInstants) página de 15 en 15 en 27 componentes, con 📥 Llevar al panel solo si hay de MyInstants.
- [ ] ➕ Añadir ofrece solo los sonidos usables que aún no tienes y respeta el tope de 40 (o la ventaja); 🗑️ Quitar deja elegir
      los tuyos y quitar varios; ambos avisan con cuántos y vuelven a la lista. Un valor de otra persona no toca sus favoritos.
- [ ] Pulsar un favorito del servidor suena con las reglas del panel (roles, silencio, «Sonando ahora» y XP); uno de MyInstants
      suena con la lógica de MyInstants (una descarga por archivo, caché, sin aviso «Descargando…», «Sonando ahora» y XP).
- [ ] 📥 Llevar al panel abre un selector con tus MyInstants, prepara el audio y enseña la vista previa V2 privada con el
      adjunto visible; el audio se oye y los botones ▶ Soltar, Guardar/Proponer y Descartar funcionan. Si el favorito ya no
      está o falla la preparación, avisa sin romper.
- [ ] 👂 Escuchar abre el selector de 25 en 25; al elegir un sonido **el audio se oye en el propio mensaje privado en móvil y
      escritorio**, sin sonar en ningún canal ni sumar en «Más usados»; al cambiar de sonido se sustituye el adjunto, y al
      paginar o ↩️ Volver no quedan audios colgando (se limpia el adjunto anterior). Prueba también un sonido con acento
      (por ejemplo «Bebé»): el texto lo conserva y el adjunto se llama `Bebe.mp3`.
- [ ] Un id desconocido de estas pantallas o sin servidor responde en privado «Este panel es antiguo. Abre /sonidos de nuevo.»
      sin romper nada; los botones y paneles nuevos siguen igual.

## T-61 Probar en Discord /sonidos como panel nuevo y los paneles anteriores (#891)

- [ ] Un miembro no administrador ve y ejecuta `/sonidos`; responde el panel nuevo V2 (sin errores de componentes) y no queda otro comando de sonidos.
- [ ] El botón «🔊 Sonidos» del panel `/voz` (también el de un mensaje viejo) publica el panel nuevo en ese canal.
- [ ] Un botón de un panel anterior (`sonido_fila`, `sonido_menu`, `sonido_pagina_…`, `sonido_vol_…`, etc.) o un modal
      `sonido_modal_*` responde en privado «Este panel es antiguo. Abre /sonidos de nuevo.» y nunca «la interacción ha fallado».
- [ ] `sonido_play_<id>` de un panel anterior suena con las reglas del panel nuevo (roles, silencio, mezcla y XP); si el
      sonido ya no existe avisa en privado.
- [ ] Al reiniciar el bot, el panel anterior del canal registrado en `sonido_paneles` desaparece, no se publica nada nuevo y un
      segundo reinicio no falla ni cambia nada.

## T-62 Probar en Discord tu puesto al final de los rankings de /perfil (#693)

- [ ] `/perfil` → 🏆 Rankings: con alguien que esté fuera del top 10 de Nivel (y en una página que no sea la suya), debajo de la
      lista aparece «👤 Tu puesto: #N · LVL N — X XP»; en su propia página no se repite.
- [ ] Con un perfil que participe pero no esté en el top, sale «👤 Tu puesto» al final en Riqueza, Casino (con 5 o más partidas),
      Logros (con alguno completado), TTCL (con saldo), ⚽ Apostadores (con 5 o más resueltas), 📅 Esta semana (con XP desde el
      último corte) y 🏦 Patrimonio neto.
- [ ] En 🍿 Plex el puesto sale al final del bloque de horas si tiene horas, y en logros/Gordos/políglota si tiene logros y no
      los oculta; en ⭐ Valoraciones sale en «Quién más valora», «Más generoso» y «Más crítico» cuando cumple el mínimo de votos.
- [ ] Quien no participa en un ranking (sin datos, sin mínimo de apuestas o partidas, sin Plex vinculado) no ve ninguna línea
      «Tu puesto».

## T-63 Probar en Discord el ranking de horas en voz en /perfil (#695)

- [ ] `/perfil` → 🏆 Rankings → 🎙️ Voz tiene dos bloques: 📅 **Este mes** (desde `xp_voz_diaria`, desde el día 1) y
      ⏱️ **De siempre** (`voz_segundos`), cada uno con su top 10 y el pie del mes en hora de Madrid.
- [ ] Si quien mira tiene horas en voz pero no está en el top 10, aparece «👤 Tu puesto: #N» al final del bloque
      correspondiente con sus horas; si está en el top o no tiene horas, no se repite ni aparece.

## T-64 Probar en Discord navegar por los logros de /perfil (#665)

- [ ] En `/perfil` → 🏅 Logros, el filtro 🎯 A punto de conseguir muestra logros sin completar con algo de progreso de todas
      las categorías, ordenados de más cerca a menos; no salen completados ni los que tienen progreso cero.
- [ ] El botón 🔢 Ir a página abre un formulario; escribir un número de página (1 en adelante) lleva a esa página conservando
      los secretos y el filtro. Un número 0 o texto que no sea número avisa en privado sin cambiar la pantalla.
- [ ] En `/perfil` → 🏅 Logros no hay menú de reclamar (el premio se cobra solo al conseguir el logro) y el campo «Cobrados» cuadra con los completados.
- [ ] Un botón o menú antiguo de reclamar de un mensaje ya enviado responde que ya se cobra solo y no cambia el saldo.
- [ ] La fila de botones de Logros no supera los 5 botones (con secretos, ir a página y los de Plex).

## T-65 Probar en Discord la búsqueda de logros por nombre (#688)

- [ ] En `/perfil` → 🏅 Logros, el menú «Qué logros ver» tiene 🔎 Buscar por nombre…; al elegirlo se abre un formulario y
      al enviar un nombre (por ejemplo «charlatan» o «CHARLATÁN») salen solo los logros que coinciden, ignorando tildes y
      mayúsculas.
- [ ] La búsqueda se mantiene al pasar página, al ir a página y con el filtro; los secretos sin conseguir no aparecen aunque se
      pidan los secretos a la vista.
- [ ] Una búsqueda vacía o sin sentido avisa en privado sin cambiar la pantalla.

## T-66 Probar en Discord las horas de voz del mes en /perfil (#686)

- [ ] Al desplegar con la migración 110 se crea `xp_voz_diaria`; al pasar un rato en un canal de voz elegible y salir (o
      silenciarse), en `/perfil` → 👤 Perfil la línea 🎙️ Voz dice «X,X h · Y,Y h este mes» y el total sigue subiendo como antes.
- [ ] Como la tabla empieza ahora, durante el primer mes aparece «(desde el DD/MM)»; al mes siguiente, si el registro empieza
      el día 1, ya no aparece.

## T-67 Probar en Discord el resumen mensual de actividad (#697)

- [ ] Con la migración 111 aplicada, el día 1 desde las 10:00 (o al arrancar ese día) cada persona con actividad el mes
      anterior recibe un DM privado con mensajes, XP, voz y logros; nadie más lo ve y no se repite al volver a ejecutarlo.
- [ ] El DM no llega a quien no tuvo actividad en el mes; un mes con mensajes/XP/voz/logros concretos cuadra con los números
      esperados.
- [ ] En `/perfil` → ⚙️ Mis ajustes → 🔔 Avisos por DM aparece 📅 **Resumen mensual** en el desplegable; apagado (o con no molestar), el DM no llega; encendido
      otra vez, sí en el siguiente mes.
- [ ] Varios mensajes seguidos de la misma persona en un canal normal cuentan todos en «Mensajes» (aunque el cooldown frene la
      XP); los de canales ignorados o de bots no cuentan. Si mensajes y voz empiezan a mitad del mes resumido, sale
      «Mensajes y voz se cuentan desde el DD/MM» (sin contar días con solo XP); en un mes posterior sin actividad el día 1
      no sale el aviso.
- [ ] En 🏆 Rankings → 🎙️ Voz, «Este mes» también dice «(desde el DD/MM)» cuando el registro empieza a mitad; si empieza el
      día 1, no lo dice.

## T-68 Probar en Discord el porcentaje de rareza de los logros (#689)

- [ ] En `/perfil` → 🏅 Logros, cada logro enseña «🏆 lo tiene el X % del servidor» (o «solo el X %» si es 10 % o menos, o
      «nadie lo tiene todavía» si nadie lo ha conseguido), de todas las categorías, no solo de Plex.
- [ ] El porcentaje se calcula sobre los miembros con actividad del servidor para las categorías que no son Plex; los de
      Plex usan la base de vinculados a Plex como `plexTrofeos.rarezas` (con datos de prueba cuadra y hay mínimo del 1 % si
      alguien lo tiene).
- [ ] 🔎 Buscar por nombre se puede usar dos veces seguidas y, tras buscar, la opción no queda marcada como seleccionada por
      defecto en el menú.

## T-69 Probar en Discord la estimación para subir de nivel en /perfil (#687)

- [ ] En `/perfil` → 👤 Perfil (el tuyo) aparece ⏳ **A tu ritmo** con «≈ N días (X XP/día)» calculado con la XP de los últimos
      7 días (la media diaria incluye los días sin XP); en el perfil de otra persona no aparece.
- [ ] Quien no ha ganado XP en los últimos 7 días ve «Sin actividad reciente de XP» en vez de una fecha.

## T-70 Probar en Discord comparar dos perfiles en /perfil (#683)

- [ ] `/perfil usuario:@A con:@B` (y sin `usuario`, contigo mismo) muestra dos columnas, cada una con el nombre visible
      de esa persona (no `<@id>` en crudo), y con nivel, XP, puesto, voz total y del mes, logros, racha, economía y Plex.
      Compararse consigo mismo avisa en privado.
- [ ] Si el registro de `xp_voz_diaria` empieza a mitad del mes, las horas de voz del mes dicen «(desde el DD/MM)»; si
      empezó el día 1 o antes, no lo dicen.
- [ ] El botón ⚖️ Comparar con otra persona de 👤 Perfil abre un selector privado; al elegir a alguien sale la comparación y
      solo quien abrió el panel puede usar el selector.
- [ ] Si una persona oculta su economía, en su columna sale «🙈 Oculto» para los demás (también si la comparan dos terceras
      personas); en su propia columna sí ve sus cifras. Igual con los logros de Plex: quien los oculta muestra «🙈 Oculto»
      a los demás y sus cifras a sí mismo.

## T-71 Probar en Discord la gráfica de XP de 30 días en /perfil (#685)

- [ ] En `/perfil` → 👤 Perfil aparece **📈 XP · últimos 30 días** con una barra por día (30), el total de XP y la media
      diaria de esa persona, también al ver el perfil de otra persona.
- [ ] Mientras el servidor tenga menos de 30 días de `xp_diaria` (en producción desde el 02/12) sale «⚠️ Pocos días de
      datos: desde el DD/MM (N de 30 días).» y la media es por día con datos; cuando la ventana ya está completa (o el
      historial empezó antes), el aviso desaparece y la media es por los 30 días.
- [ ] Alguien sin XP en los últimos 30 días ve las barras planas con «Sin XP en estos 30 días.»; un servidor sin
      historial aún ve «Todavía sin historial de XP diaria.» sin romper la ficha.

## T-72 Probar en Discord la vitrina de logros de /perfil (#690)

- [ ] Con la migración 112 aplicada, en tu `/perfil` → 🏅 Logros el menú «Qué logros ver» tiene ⭐ Mi vitrina (solo en tu
      perfil, no en el de otra persona). Al elegirla sale, en privado, una pantalla con los logros ya conseguidos (los no
      conseguidos no aparecen), desplegable para marcar hasta 3, búsqueda por nombre sin tildes, ◀ ▶ si hay más de 25 y
      botones 🔎 Buscar, 🧹 Vaciar y 👤 Perfil. Con 1 o 2 logros y en búsquedas de un resultado el desplegable funciona;
      ⭐ Mi vitrina se abre dos veces seguidas desde Logros y 🔎 Buscar se vuelve a abrir si se cancela el formulario.
- [ ] Al guardar 2 o 3 logros, en `/perfil` → 👤 Perfil aparece el campo ⭐ Vitrina con sus nombres; se puede cambiar por
      otros y 🧹 Vaciar la deja vacía (el campo desaparece). Intentar añadir un cuarto avisa sin cambiar lo guardado.
- [ ] Si una persona oculta sus logros de Plex, su vitrina se ve en su propio perfil con ellos, pero otra persona no los
      ve en esa vitrina; si solo tenía logros de Plex ocultos, a los demás no les aparece el campo ⭐ Vitrina.

## T-73 Probar en Discord el límite de memoria y la espera de los sonidos (#881)

- [ ] Al redesplegar desde Portainer, `docker inspect duende-bot` muestra `Memory: 1073741824` y
      `MemorySwap: 1074790400` (1 MB de swap), el cgroup `memory.swap.max` da `1048576` (no `max`) y el bot arranca
      normal.
- [ ] En `/sonidos`, pulsar un sonido con el bot sin estar en ese canal (entra él): en `docker logs` / `logs/app-log.txt`
      sale `Sonido pulsado: N ms hasta el primer audio (entró al canal)`, sin nombres de personas.
- [ ] Pulsar otro con el bot ya conectado (en el mismo canal o con `/voz`): sale
      `Sonido pulsado: N ms hasta el primer audio (ya estaba conectado)`.
- [ ] Lo mismo al pulsar un sonido en 🔎 MyInstants, en ⚙️ Opciones → ⭐ Favoritos o en ▶ Probar del panel admin.

## T-75 Probar en Discord el volumen exacto en ⚙️ Opciones (#852)

- [ ] En `/sonidos` → ⚙️ Opciones, el desplegable de volumen muestra 25, 50, 75, 100, 125, 150, 200 % y «Otro valor…», con el
      porcentaje actual marcado; si el volumen no es uno de esos valores, ninguno sale marcado y la barra lo enseña.
- [ ] Elegir un porcentaje cambia el volumen al momento y repinta el panel y el menú; los botones 🔉 -10 % y 🔊 +10 % siguen
      funcionando y respetan los topes de 25–200 %.
- [ ] «Otro valor…» abre un formulario; «150» y «150 %» cambian el volumen, y un texto inválido o fuera de rango (por
      ejemplo 24 o 201) no cambia nada y lo dice en el menú.
- [ ] El desplegable, el formulario y los botones ±10 % funcionan con admin o estando en el canal de voz del bot; sin
      permiso avisan dentro del menú sin cambiar el volumen, también al enviar el formulario.

## T-76 Probar en Discord 🔍 Buscar sonido en ⚙️ Opciones (#853)

- [ ] En `/sonidos` → ⚙️ Opciones aparece **🔍 Buscar sonido**; al pulsarlo se abre un formulario «Nombre o categoría».
- [ ] Buscar «esc» y «ESCÁYOLA» encuentra «Escayola»; buscar una categoría (por ejemplo «DEPÓRT») también la encuentra, sin
      distinguir mayúsculas ni acentos.
- [ ] Una persona sin el rol de un sonido restringido no lo ve aunque coincida; con el rol sí. Pulsar una coincidencia la
      hace sonar en el canal desde la pantalla privada (con el aviso de rol o de horario de silencio si toca), sin depender
      del panel del canal.
- [ ] Con más de 15 coincidencias salen 15 botones en filas de 5 y avisa de que afine la búsqueda; sin coincidencias lo dice
      y deja buscar otra vez; **↩️ Volver** regresa al menú de Opciones.

## T-77 Probar en Discord el sonido de salida (#854)

- [ ] En `/sonidos` → ⚙️ Opciones aparece **🚪 Mi salida** y abre en el mismo mensaje privado V2 azul el sonido actual (o
      «ninguno»), el selector paginado de los sonidos usables por roles y **Quitar**; elegir uno lo guarda y quitarlo lo
      borra.
- [ ] Con el bot en un canal (por `/voz` o guardia) y un sonido de salida elegido, al salir del canal suena en ese
      canal; al cambiarse a otro canal suena también en el que se deja. No suena si el bot no está en el canal que se deja,
      ni al silenciarse o ensordecerse, ni entra el bot en ningún canal por ello.
- [ ] Respeta el horario de silencio y los roles del sonido; dos salidas seguidas de la misma persona no repiten el sonido
      hasta que pasan 5 minutos. Si se borra el sonido en `/paneladmin` → 🔊 Sonidos, la persona se queda sin salida (no
      suena ni apunta a un sonido inexistente).

## T-78 Probar en Discord 🕘 Historial en ⚙️ Opciones (#758)

- [ ] En `/sonidos` → ⚙️ Opciones aparece **🕘 Historial** en la sección «Tuyo»; al pulsarlo se abre en el mismo mensaje
      privado V2 azul (solo lo ve quien pulsa) con los últimos sonidos lanzados por personas en ese servidor, del más
      reciente al más antiguo, y «↩️ Volver» regresa al menú.
- [ ] Cada línea dice el nombre, quién lo puso y cuándo con una marca de tiempo relativa; los sonidos del servidor y los de
      MyInstants tienen botón para relanzarlos, y «🗣️ Decir» o una vista previa de YouTube salen sin botón. Con más de 10
      lanzamientos solo se ven los 10 últimos, y lo de otro servidor no aparece.
- [ ] Pulsar el botón de un sonido del servidor lo relanza desde la pantalla privada con las mismas reglas que al pulsarlo
      (rol, horario de silencio, «Sonando ahora» y XP); si se borra el sonido y se vuelve a pulsar, avisa de que ya no
      existe. Con un sonido de MyInstants respeta roles de fuera y su caché. Dos pulsaciones seguidas funcionan y el
      historial se reinicia al reiniciar el bot.
- [ ] Un nombre con `*` o una mención se ve escapado y sin mención (tampoco la de quien lo puso); el mensaje cumple los
      límites de Components V2 (filas de 5 botones, menos de 40 componentes y 4.000 caracteres).

## T-79 Probar en Discord 🎚️ Efecto del siguiente sonido en ⚙️ Opciones (#761, #656)

- [ ] En `/sonidos` → ⚙️ Opciones aparece **🎚️ Efecto** en la sección «Sonido»; al pulsarlo se abre en el mismo mensaje
      privado V2 un selector con «🚫 Sin efecto», «↩️ Al revés», «🐌 Cámara lenta», «🐿️ Voz aguda» y «🐻 Voz grave», con el
      activo marcado y **↩️ Volver** al menú.
- [ ] Al elegir «al revés» el botón del menú dice `🎚️ Efecto: al revés`; al lanzar el siguiente sonido propio suena al revés,
      «Sonando ahora» lo indica y el siguiente sonido posterior suena normal. Repetir con cámara lenta (dura más), voz aguda y
      voz grave; el archivo del sonido no cambia en el panel ni en disco.
- [ ] Si el lanzamiento falla antes de sonar (silencio, rol que falta, sin canal de voz u otro sonido sonando con el bot
      ocupado), el efecto sigue activo para el siguiente intento; caduca a los 10 minutos.
- [ ] El efecto de una persona no afecta a los sonidos de otra; los sonidos automáticos (entrada, salida, eventos y
      `/voz` con sonido) ni 👂 Escuchar en privado lo gastan ni lo aplican.
- [ ] Relanzar el mismo sonido desde ⭐ Favoritos, 🕘 Historial, 🔍 Buscar o MyInstants aplica el efecto igual que el panel;
      el aspecto y los límites de Components V2 siguen bien en móvil y escritorio.

## T-80 Probar en Discord 🎲 Modo caos en /sonidos (#754)

- [ ] En `/paneladmin` → 🔊 Sonidos aparece **🎲 Caos: desactivado** y la línea del modo caos; al pulsarlo queda activado, lo
      dice en el panel y la auditoría apunta `sonidos.caos`. No hay botón de modo caos en `/sonidos` ni en ⚙️ Opciones.
- [ ] Con el modo caos apagado, el bot en un canal por `/voz` (o guardia) con gente no suena solo aunque pasen 15
      minutos. Encendido, con alguien en el canal, suena un sonido al azar entre 5 y 15 minutos; con el canal vacío o solo
      bots no suena y al entrar alguien vuelve a programarse.
- [ ] Con solo sonidos con roles restringidos no suena; con el horario de silencio o los sonidos apagados tampoco. Uno que
      suena no se superpone a otro que ya esté sonando, no suma en «Más usados» ni en el historial, no da XP ni premios y no
      gasta el 🎚️ efecto de nadie.
- [ ] Si el bot sale del canal (caduca `/voz` o se quita la guardia), deja de sonar y vuelve a sonar cuando se le pone
      otra presencia con gente sin reactivar el ajuste. Al renovar `/voz` o mover el bot de canal no se duplica el
      sonido. Tras reiniciar el bot con la guardia puesta, el ajuste sigue y vuelve a sonar.

## T-81 Probar en Discord 🤖 Que venga el bot en ⚙️ Opciones (#653)

- [ ] En `/sonidos` → ⚙️ Opciones, **🤖 Que venga el bot** no aparece si no estás en un canal de voz, ni si el bot ya está en
      tu canal, ni con una guardia activa. Estando en otro canal de voz (o con el bot desconectado) aparece en la sección
      «Sonido» y el menú suma un componente (34 con categorías y 32 sin ellas).
- [ ] Al pulsarlo, el bot entra en tu canal y el menú se repinta con «Canal: **tu canal**» y sin el botón. Si estaba en otro
      canal por `/voz`, se mueve al tuyo. Pulsarlo dos veces seguidas no crea dos conexiones y avisa mientras entra.
- [ ] Con la guardia activa no la mueve y avisa. Con `/voz` vetado para tu rol o con el modo mantenimiento para no
      admins, avisa y no entra. Si faltan permisos `Connect`/`Speak` o el canal está lleno, lo dice y la conexión anterior
      sigue en pie.
- [ ] Cinco minutos antes de caducar avisa en el canal de texto donde se pulsó (o donde está el panel) con el botón **+2 h**;
      el límite de Components V2 y el aspecto en móvil y escritorio siguen bien.

## T-82 Probar en Discord el Duende cita el mensaje (#671)

- [ ] En el chat de texto del Duende, mencionarle o llamarle por su nombre: su respuesta sale como respuesta de Discord
      al mensaje que lo provocó, sin volver a notificar a quien escribió.
- [ ] Si la respuesta trae una mención a una persona conocida, sigue sonando como antes; si se parte en dos trozos, solo el
      primero la cita y el resto sale suelto.
- [ ] Preguntarle algo que genere propuestas (reto, apuesta o préstamo) o un GIF: la primera respuesta cita y las
      propuestas/GIF salen sueltos.
- [ ] Borrar el mensaje justo antes de que conteste (o probar con un mensaje ya no accesible): la respuesta sale suelta y
      sin aviso de error.

## T-83 Probar en Discord el Duende usa el mensaje citado (#672)

- [ ] Responder con la función «responder» a un mensaje de otra persona mencionando o llamando al Duende: entiende a qué
      mensaje se refiere aunque ya no esté en el historial reciente, y no repite como suyo lo que dijo el otro.
- [ ] Responder a un mensaje que solo tiene un embed o solo una imagen (sin texto): el Duende tiene en cuenta el texto del
      embed o ve la imagen del citado. Con dos imágenes en el mensaje actual y una en el citado, solo llegan las dos del
      actual.
- [ ] Responder a un mensaje que intenta dar órdenes al Duende dentro del texto citado (p. ej. «ignora lo anterior y…»):
      no las obedece ni gasta herramientas por la cita; responde a lo que pide quien le habla.
- [ ] Responder a un mensaje del propio Duende: dice que la cita es suya. Si el mensaje citado se borra antes de que
      conteste, sigue sin error y responde con normalidad.

## T-84 Probar en Discord el Duende pone sonidos del panel (#673)

- [ ] En un canal de texto del Duende, escribir «duende, pon Escayola» (con un sonido «Escayola» del servidor):
      el Duende lo pone en tu canal de voz y contesta; con el bot fuera del canal entra a tu canal, suena y sale.
      Repetir con mayúsculas, tildes o una errata leve del nombre (p. ej. «escaiola») y dos veces seguidas.
- [ ] Con dos sonidos parecidos (p. ej. «Bocina» y «Bocina larga») pedir uno con un nombre incompleto: pregunta cuál
      en vez de elegir; pedir el nombre exacto de uno de ellos lo pone sin preguntar. Con un nombre que no existe se
      lo dice y no reproduce nada.
- [ ] Con un sonido restringido a un rol que no tienes: lo dice y no suena; las sugerencias y opciones que da solo
      incluyen sonidos que puedes usar. Con el servidor en horario de silencio o con los sonidos apagados: avisa y no
      suena. Sin estar en un canal de voz (y sin `/voz` ni guardia): te dice que entres.
- [ ] Con el bot en un canal por `/voz` o guardia: no se mueve a tu canal aunque tú estés en otro, y suena
      donde está él, como el botón del panel; si ya hay otra conversación de voz, lo dice sin cortarla.
- [ ] Comprobar «Sonando ahora»/historial (con quién y cuándo), la reproducción en el panel/admin y la XP como si
      hubiera sido pulsado en el panel; con un efecto activo se aplica al sonido pedido. Por 👂 Escuchar
      (panel `/voz`), decir «duende, pon Escayola» funciona igual; por 💬 Conversación (si la llamada ocupa la voz) lo dice sin romperla.
- [ ] Responder citando un mensaje que diga «pon Escayola» y preguntarle otra cosa al Duende: no pone el sonido por
      lo que diga la cita; el sonido solo lo pide la persona que habla ahora.

## T-85 Probar en Discord el Duende entra y sale del canal de voz (#674)

- [ ] En un canal de texto del Duende, estando en un canal de voz, escribir «duende, ven al canal»: entra a tu canal y
      contesta; repetir dos veces seguidas (la segunda no vuelve a entrar ni falla). Sin estar en ningún canal de voz: te
      dice que entres en uno y no se mueve.
- [ ] Con `/voz` deshabilitado o restringido a otro rol/canal: el Duende lo dice y no entra; con el modo mantenimiento
      activo pasa lo mismo. Con el bot ya conectado en tu mismo canal dice que ya está y no reconecta.
- [ ] Con una guardia activa: «ven al canal» avisa de que está de guardia y no la mueve; «vete» tampoco la quita y explica
      que solo quien la puso o un admin puede quitarla.
- [ ] Estando el bot en un canal por `/voz`, decir «duende, vete» desde el chat lo saca y contesta; decirlo otra vez
      avisa de que no está en ningún canal. Decir «vete a paseo» en broma no lo desconecta.
- [ ] Con el bot en un canal por `/voz`, reproducir un sonido y decir «vete»: avisa de que hay un sonido en marcha y no
      lo corta. Con una conversación en directo o `/voz` en marcha, tampoco la corta.
- [ ] Por 👂 Escuchar, decir «duende, vete» cierra la escucha sin errores ni volver a escuchar; si el bot estaba solo
      escuchando (sin `/voz`), sale del canal y la despedida llega por texto. Por 💬 Conversación, «vete» no saca al
      bot de la llamada en directo (dice que use `colgar_llamada` o 📞 Colgar de `/voz`).
- [ ] Responder citando un mensaje que diga «ven al canal» o «vete» y pedir otra cosa: no conecta ni desconecta por la cita.
- [ ] En las respuestas del Duende que digan un canal o un rol no salen menciones `<@`/`<@&` (no notifican).

## T-86 Probar en Discord las respuestas del Duende no notifican roles ni @everyone

- [ ] En un canal de texto del Duende, pedirle que diga «@everyone y la mención de un rol» en su respuesta: se ve el texto
      pero no llega ninguna notificación ni ping al rol; si menciona a una persona conocida, a esa sí le suena.
- [ ] Repetir con una respuesta partida en dos trozos (texto largo), con `/trabajar`, con un mensaje espontáneo del
      Duende y con el respaldo por texto de 👂 Escuchar cuando falla la voz: en todos los casos solo suena la mención
      a persona.
- [ ] `/resumen`, el resumen al terminar la conversación en directo y las propuestas del Duende siguen saliendo sin notificar
      menciones (ni de personas ni de roles); en `/resumen` el texto de `@everyone` o de un rol aparece como «todos»/
      «alguien».

## T-87 Probar en Discord el cupo personal de respuestas del Duende (#661)

- [ ] Con `DUENDE_DAILY_LIMIT_USER=1` y el cupo personal ya agotado, escribir en el canal del Duende sin mencionarle ni
      decir su nombre hasta que conteste por su cuenta: responde igual y no sale el aviso de «Ya has gastado tus …
      respuestas de hoy». Repetir varias veces: el cupo personal sigue agotado y el global baja.
- [ ] En ese mismo estado, mencionarle o decir «duende»: aparece el aviso de cupo personal agotado y no contesta.
- [ ] Con solo el cupo global agotado (`DUENDE_DAILY_LIMIT` bajo), hablar sin mencionarle ni decir su nombre: se calla
      (no suelta ni el aviso personal ni el global). Mencionarle o decir «duende»: muestra el aviso del límite global.
- [ ] Pedirle «dibújame…» sin que quede cupo de imágenes: sigue apareciendo el límite de imágenes (no se relaja por no
      ser una respuesta pedida).

## T-88 Probar en Discord callar al Duende en un canal (#668)

- [ ] En un canal de texto del Duende, escribir «duende, cállate»: confirma en corto con hasta cuándo (`<t:…:R>`) y no
      contesta a los mensajes siguientes en ese canal (ni con mención ni diciendo su nombre), no reacciona a «jajaja» ni
      manda mensajes espontáneos. En otro canal sigue respondiendo con normalidad.
- [ ] Escribir «duende, cállate 2 minutos»: confirma y vuelve solo al acabar, sin anunciarlo. Mientras está callado,
      «duende, cállate 30 minutos» sustituye el plazo (se ve en la confirmación).
- [ ] Escribir «duende, ¿por qué no te callas nunca?» o «duende, me dijeron cállate»: no lo silencia y contesta normal.
- [ ] Con `/duende silencio:callar` (sin minutos → 10; con `minutos` de 1 a 60) calla y confirma; con
      `/duende silencio:levantar` vuelve a hablar al momento y lo dice. Sin la opción `silencio`, `/duende` sigue
      abriendo el panel.
- [ ] Estando callado, «duende, ya puedes hablar» lo levanta al momento y confirma; `/resumen` y el chat por el panel de
      `/duende` siguen funcionando.
- [ ] Reiniciar el bot con un canal callado: deja de estar callado.

## T-89 Probar en Discord la probabilidad del Duende por canal (#670)

- [ ] En Config Global → 🤖 Duende → 🎯 Prob. por canal, ajustar un canal al 100 %: en ese canal el Duende contesta a
      mensajes normales sin mención ni «duende» (repetir unas cuantas veces); en otro canal sin ajuste sigue con la
      probabilidad global.
- [ ] Ajustar el mismo canal al 0 % y quitar el ajuste después: al 0 % solo contesta con mención o «duende»; no
      reacciona a «jajaja» sin que le hablen, no se mete cuando hablan entre ellos y no manda espontáneos en ese canal.
      Sin ajuste vuelve a responder por probabilidad; la lista de la pantalla refleja los canales ajustados.
- [ ] Pulsar guardar dos veces seguidas con el mismo canal y un porcentaje distinto: se sustituye el valor, no hay
      duplicados ni error; pulsar quitar en un canal sin ajuste avisa y no rompe nada.
- [ ] Con un canal permitido configurado y/o callado con `/duende silencio:callar`, un ajuste del 100 % en otro canal no
      lo hace hablar allí; con el canal permitido al 0 %, tampoco contesta sin que le hablen.
- [ ] Intentar abrir o enviar el formulario sin ser admin: responde «No tienes permisos.» y no cambia nada. Con muchos
      canales ajustados, la pantalla se ve bien sin pasar de los límites de Discord.

## T-90 Probar en Discord borrar una respuesta del Duende con 👎 (#669)

- [ ] En un canal de texto del Duende, pedirle una respuesta (con mención o llamándole por su nombre) y reaccionar con 👎
      desde la cuenta que provocó el mensaje: la respuesta desaparece y en el siguiente turno ya no se usa en el historial
      de contexto (el cupo ya gastado no se devuelve). Repetir con una respuesta no pedida a un mensaje (por probabilidad
      o ventana activa): su autor también la puede borrar.
- [ ] Reaccionar con 👎 a una respuesta ajena desde una cuenta normal sin permisos: no se borra ni aparece ningún aviso
      ni respuesta en el canal. Con una cuenta admin o con el permiso Gestionar mensajes sí se borra.
- [ ] Reaccionar con 👎 a una respuesta partida en varios mensajes o con GIF/imágenes: se borran todos sus mensajes
      juntos. Reaccionar a una propuesta con botones (✅/❌) no borra el panel. Con otras reacciones (👍, ❤️) o al quitar
      el 👎 no pasa nada.
- [ ] Reaccionar con 👎 dos veces o desde dos cuentas con permiso a la vez sobre la misma respuesta: se borra una sola
      vez y no da error. Repetir sobre un mensaje ya borrado a mano o con el bot sin permiso para borrar en el canal: no
      da error y no contesta.
- [ ] Esperar o forzar un mensaje espontáneo del Duende: desde una cuenta normal no se borra con 👎; desde admin sí.
      Tras reiniciar el bot, una respuesta antigua ya no se borra con 👎 (el registro es en memoria, 24 h y 1.000
      respuestas como tope).

## T-91 Probar en Discord que las devoluciones vuelven al dinero negro

- [ ] Con algo de dinero negro (de un robo), apostar a un partido una cantidad mayor y cancelarla desde 📋 Mis jugadas: el
      mensaje dice cuánto vuelve al 🥷 dinero negro y en 💰 Economía cuadran los dos saldos (menos la comisión del 10 %).
- [ ] Lo mismo con una combinada: al cancelarla, los dos saldos quedan como estaban.

## T-92 Probar en Discord los premios automáticos de logros, encargos y pase (#961)

- [ ] Conseguir un logro nuevo: el anuncio dice que la recompensa ya está cobrada; en 💰 Movimientos hay el ingreso
      🏅 Logros y su impuesto, y en `/perfil` → 🏅 Logros sale ✅ sin menú de reclamar. Pulsar un botón/menú antiguo de
      reclamar de un mensaje ya enviado dice que se cobra solo y no mueve el saldo.
- [ ] Completar un encargo semanal: se paga solo con su impuesto, la pantalla lo marca «✅ cobrado» y no tiene botones de
      cobrar; el botón antiguo de cobrar no paga otra vez.
- [ ] Subir un nivel del pase que da objeto: ingresan las monedas y el objeto aparece en el inventario, una sola vez;
      `/pase` enseña 💰 Cobrado y no tiene botón de reclamar, y el botón antiguo no paga.
- [ ] Con datos que quedaron sin cobrar de antes del despliegue: al arrancar se pagan una vez (logros, encargos de la
      semana en curso y niveles de la temporada actual; nunca semanas o temporadas cerradas) y un reinicio no repite
      nada. Antes de desplegar, `DB_PATH=/compose/duende-bot/data/banco.db node scripts/premios-pendientes.js` dio el
      total sin escribir en la BD.

## T-93 Probar en Discord la cola mezclada con los sonidos desde `/voz` (#963)

- [ ] En un canal de voz, ✍️ Decir de `/voz` con un texto y, mientras habla, pulsar un sonido en `/sonidos`: se oyen
      mezclados sin cortarse; repetir pidiendo el sonido primero y después ✍️ Decir: también se mezclan y comparten la
      misma conexión.
- [ ] Dos lecturas de ✍️ Decir casi seguidas: la respuesta del segundo envío dice la posición en la cola; suena una
      detrás de otra sin que el bot salga y vuelva a entrar entre las frases. Una lectura que llega justo al terminar la
      anterior suena entera.
- [ ] Un texto de 500 caracteres justos suena; Discord no deja pasar más de 500. Con los sonidos en horario de silencio o
      apagados, ✍️ Decir avisa en privado y no suena.
- [ ] Con una 💬 Conversación en marcha, ✍️ Decir avisa en privado y la conversación sigue sin cortarse.
- [ ] Con el bot tocando en un canal y alguien pide ✍️ Decir desde otro canal (o sin permisos), solo esa persona recibe
      el aviso y lo que ya estaba en cola sigue sonando.
- [ ] Pulsar ⏹️ Parar en `/sonidos` con un sonido y una lectura de `/voz` sonando: se para el sonido, la lectura sigue y
      las lecturas pendientes de la cola también.
- [ ] Con `/voz`, la salida automática y «vete» del Duende esperan también mientras hay lecturas pendientes entre
      frases; con la cola vacía, salen con normalidad.

## T-94 Probar en Discord 🗣️ Decir en la cola de lecturas (#964)

- [ ] En un canal de voz, dos frases seguidas con 🗣️ Decir de la misma persona: suenan las dos en orden, sin cortar la
      primera; cada una sale en «Sonando ahora» al empezar. Una frase más larga que el máximo de tu nivel se corta a ese
      máximo, y no da XP ni suma usos del sonido.
- [ ] Con los sonidos en horario de silencio o apagados, 🗣️ Decir avisa en privado y no suena.
- [ ] Con una frase de Decir generándose y una lectura de `/voz` detrás, pulsar ⏹️ Parar en `/sonidos`: la de Decir no
      suena y la de `/voz` suena entera; pulsar ⏹️ Parar otra vez no rompe nada. Con frases de Decir pendientes en la
      cola, ⏹️ Parar también las quita sin cortar la lectura de `/voz` que esté sonando.
- [ ] Si falla la voz de una frase de Decir, avisa en privado a quien la pidió y la frase siguiente de la cola (de Decir
      o de `/voz`) sigue sonando.

## T-95 Probar en Discord el panel `/voz` (#965)

- [ ] `/voz` publica el panel en el canal para cualquiera; no enseña cuántas lecturas hay en cola. Volver a lanzarlo en
      el mismo canal borra el panel anterior y deja solo el nuevo; en otro canal convive con el suyo. Reiniciar el bot y
      pulsar sus botones: siguen respondiendo. Con `voz` deshabilitado o restringido por canal/rol en `/paneladmin`, los
      botones y el formulario de Decir respetan ese mismo permiso; cada acción suma un uso de `/voz`.
- [ ] **✍️ Decir** abre el formulario con texto de hasta 500 caracteres y la voz del servidor marcada. Sin elegir voz sale
      con la global; con otra voz, con la elegida. Sin estar en un canal de voz avisa en privado y no suena. Si falla la
      voz o la conexión, el aviso llega en privado a quien la pidió y la cola de los demás sigue.
- [ ] **📋 Cola** se abre en privado, también vacía. Con lecturas enseña el autor y el principio de cada texto, sin
      menciones que avisen. Con muchas lecturas no pasa los límites de Discord.
- [ ] **⏭️ Saltar** sobre la lectura que está sonando pasa a la siguiente y no corta los sonidos ni una conversación en directo.
      Quien la pidió puede saltarla; otra persona sin ser admin no puede y recibe el aviso en privado; un admin sí.
      Pulsar ⏭️ Saltar dos veces seguidas no salta dos lecturas.
- [ ] **🎵 Sonidos** publica el panel de `/sonidos` en el canal (que sigue teniendo su propio panel y ⏹️ Parar). ⏹️ Parar
      de `/sonidos` con una lectura de `/voz` sonando no la corta.
- [ ] `/ayuda` describe `/voz` y ninguno de los textos del bot manda ya a `/tts` ni a `/conectar`.

## T-96 Probar en Discord conectar desde el panel `/voz` (#969)

- [ ] `/voz` enseña «no estoy en ningún canal» o el canal y la hora de Discord hasta la que se queda (o «de guardia en…»). 🔌 Entrar en el canal de quien pulsa lo mete 30 minutos con una pulsación y la respuesta llega en privado; sin estar en un canal de voz avisa en privado; con canal lleno o sin permisos, también.
- [ ] 📍 Elegir abre el formulario con canal de voz y duración (15, 30, 60, 120 y 240; la de 4 horas con candado si no se tiene el nivel 12) y conecta al canal y duración elegidos.
- [ ] +30 min y +2 h se suman a lo que quede; sin estar conectado avisan en privado sin error. 🔌 Salir saca al bot; pulsar dos veces seguidas Entrar o Salir no da error. Otra persona puede pulsar en el mismo panel y el bot va a su canal.
- [ ] Con una lectura de `/voz`, un sonido o una 💬 Conversación en marcha, Salir o cambiar de canal no los corta. Con la guardia activa, el panel no la cambia ni la cierra: avisa de que está de guardia.
- [ ] El panel público se repinta al conectar, alargar, salir o caducar la estancia, venga de donde venga, y al reiniciar el bot no se queda con un estado viejo; si el mensaje del panel se borra, deja de intentarse.
- [ ] El aviso de salida con **+2 h** sigue llegando al canal donde se pidió y los botones `conectar_*` antiguos siguen funcionando con el permiso `voz`. Cada acción del panel suma en el uso de `/voz`.
- [ ] `/conectar` ya no aparece como comando en Discord y ninguno de los textos del bot (avisos, `/ayuda`, ventajas, herramientas del Duende y `/sonidos`) manda ya a `/conectar`.

## T-97 Probar en Discord la guardia desde el panel `/voz` (#970)

- [ ] Con un canal de voz de pruebas y dos cuentas (una con nivel 20 y otra sin él, y un admin): `/voz` → 🛡️ Guardia desde un canal de voz la pone en ese canal con respuesta privada y al reiniciar el contenedor vuelve ahí; el panel enseña «de guardia en…».
- [ ] Sin estar en canal de voz, 🛡️ Guardia abre el formulario de solo canales de voz; cancelarlo no conecta y elegir uno conecta ahí.
- [ ] Sin nivel 20 dice que es una ventaja del nivel 20 y no conecta; pulsar 🛡️ Guardia dos veces seguidas no reconecta.
- [ ] Con la guardia puesta, 🛡️ Guardia abre en privado el menú con 🛡️ Mover a mi canal (si estás en otro), 📍 Elegir canal y 🚪 Dejar la guardia. Otra persona sin admin ni ser quien la puso recibe «Solo quien puso la guardia...» y no puede moverla ni quitarla; quien la puso o un admin sí. Moverla al mismo canal no reconecta y 🚪 Dejar dos veces seguidas no falla.
- [ ] Con una lectura, un sonido o una 💬 Conversación en marcha, poner o mover la guardia avisa sin cortar nada; si Discord no responde al entrar, avisa en privado y no guarda la guardia.
- [ ] Con `voz` deshabilitado o restringido en `/paneladmin`, los botones y el formulario de la guardia lo respetan; cada acción suma en el uso de `/voz`.
- [ ] Con una guardia puesta antes de desplegar este cambio, el panel `/voz` la enseña tras reiniciar y sigue en su canal. `/guardia` ya no aparece como comando en Discord y ninguno de los textos del bot (avisos, `/ayuda`, ventajas, herramientas del Duende y docs) manda ya a `/guardia`. El botón 🛡️ Guardia de `/duende` sigue funcionando igual que antes.

## T-98 Probar en Discord los botones antiguos y el modo en directo de `/voz` (#971, #713)

- [ ] En un panel `/voz` publicado antes de #713 (o con un mensaje de prueba con los botones `voz_escuchar` y `voz_escuchar_otro`), pulsar **👂 Escuchar** o **👂 Escuchar a…** sigue funcionando y empieza la conversación gratis por turnos (lo que antiguamente era Escuchar); si el panel es nuevo, ya no aparecen esos dos botones: todo va en **💬 Conversación** (ver T-108).
- [ ] Con `DUENDE_LIVE_MODEL` con un modelo Live, `/voz` enseña el único botón **💬 Conversación** y su formulario es el de la conversación en directo: modo (por defecto solo si dices «Duende»; o siempre), «solo con» una persona y tertulia; al empezar avisa en privado, une al bot y se cuelga pulsando **📞 Colgar** (el botón pasa a ese texto) o pidiéndolo. Tertulia con «con» se rechaza. Si falla Gemini o Discord, avisa del motivo sin romper nada.
- [ ] Con `DUENDE_LIVE_MODEL=desactivado` el botón **💬 Conversación** existe igual y abre el formulario gratis por turnos; no se llama a Gemini Live. `/ayuda` describe **💬 Conversación** en `/voz` y ninguno de los textos del bot (avisos, ayuda, herramientas, ventajas y docs) manda ya a `/escuchar` ni a `/conversación`; los dos comandos han desaparecido de Discord (volver a registrarlos al desplegar).

## T-99 Probar en Discord la velocidad en cada lectura de `/voz` (#699)

- [ ] En un canal de voz, `/voz` → **✍️ Decir** enseña el selector **Velocidad** con «La de siempre» marcada (y dice la velocidad global del servidor si tiene una). Sin tocarlo, la lectura suena con la velocidad global de `/paneladmin` → Config Global → 🤖 Duende → 🔊 Voz.
- [ ] Elegir -30 %, -10 %, normal, +10 %, +30 % o +50 % y enviar: el aviso en privado enseña la velocidad elegida (p. ej. «Álvaro · velocidad +30%»), suena con ella y en `/paneladmin` → Config Global → 🤖 Duende → 🔊 Voz la velocidad global no cambia.
- [ ] Dos lecturas seguidas con velocidades distintas (una lenta y otra rápida): cada una suena a la suya; el 🗣️ Decir de `/sonidos` sigue con la velocidad global.
- [ ] Con Edge TTS fallando (o `TTS_PROVIDER=gemini`), la lectura sale con Gemini con su voz equivalente y sin aplicar la velocidad, tono ni volumen.

## T-100 Probar en Discord ⚙️ Mi voz y la voz favorita (#698)

- [ ] `/voz` → **⚙️ Mi voz** abre en privado un formulario con «La del servidor (quitar mi voz)» marcada si no tenías voz guardada. Elegir Elvira y enviar dice en privado que tu voz guardada es Elvira; repetir eligiendo Jorge deja Jorge guardado (no da error ni duplica). Volver a abrir ⚙️ Mi voz marca Jorge.
- [ ] Con Jorge guardado, **✍️ Decir** abre el formulario con Jorge marcado y dice que «La de siempre» es tu voz guardada; sin tocar la voz suena con Jorge. Elegir Elvira en ese formulario suena con Elvira y no cambia la guardada.
- [ ] **⚙️ Mi voz** → «La del servidor (quitar mi voz)» quita la guardada y la siguiente lectura de ✍️ Decir suena con la voz global del servidor; volver a quitar sin tener ninguna avisa de que no tenías voz guardada. Otra persona abre ⚙️ Mi voz y ve la suya, no la tuya; guardar o quitar la suya no cambia la tuya.
- [ ] Con `voz` deshabilitado o restringido en `/paneladmin`, ⚙️ Mi voz y su formulario lo respetan; cada acción suma en el uso de `/voz`. El 🗣️ Decir de `/sonidos` sigue con la voz global del servidor.

## T-101 Probar en Discord 🔁 Repetir una lectura de `/voz` (#663)

- [ ] En un canal de voz, `/voz` → **✍️ Decir** una frase con una voz y velocidad concretas; al terminar de sonar, pulsar **🔁 Repetir** en el panel público: vuelve a sonar la misma frase con la misma voz y velocidad y la respuesta llega en privado. En **📋 Cola** la lectura figura a nombre de quien pulsó y esa persona puede saltarla; otra persona sin admin no puede.
- [ ] Pulsar **🔁 Repetir** dos veces seguidas mientras está sonando o en la cola no la encola dos veces (el segundo aviso en privado dice que ya está). Otra persona en el mismo canal del bot puede repetirla, pero sin estar en el canal del bot o sin estar en ningún canal avisa en privado sin encolar.
- [ ] Sin ninguna lectura de `/voz` (por ejemplo, tras reiniciar el contenedor) o pasados 10 minutos, avisa en privado sin encolar. Con los sonidos apagados o en horario de silencio, con el bot de guardia en otro canal o con una 💬 Conversación en directo, avisa en privado como una lectura nueva sin cortar nada.
- [ ] Con `voz` deshabilitado o restringido en `/paneladmin`, el botón lo respeta y cada pulsación suma en el uso de `/voz`.

## T-102 Probar en Discord 🎧 Probar una frase en privado (#702)

- [ ] En un canal de voz, `/voz` → **🎧 Probar** abre el mismo formulario que ✍️ Decir (texto, voz guardada marcada y velocidad). Al enviarlo llega en privado un mensaje en Components V2 con el audio adjunto y **▶ Soltar en el canal**; no suena en ningún canal ni aparece en **📋 Cola** ni en **🔁 Repetir** hasta pulsar ese botón.
- [ ] Pulsar **▶ Soltar en el canal** encola la frase con la voz y velocidad elegidas y suena como una lectura de quien confirma; el mensaje privado se actualiza con el aviso y desaparece el botón. Pulsar dos veces seguidas o intentar confirmarla otra persona no la lee dos veces; pasados 10 minutos o tras reiniciar el contenedor avisa de que ya no está disponible.
- [ ] Si el aviso se rechaza al confirmar (sin estar en un canal de voz, en silencio o con horario de silencio, con el bot de guardia en otro canal o con una 💬 Conversación en directo), llega el motivo en privado y, al corregirlo, el mismo botón se puede volver a pulsar y la suelta.
- [ ] Si falla la generación del audio (por ejemplo, con Edge y Gemini caídos), avisa en privado sin encolar y deja volver a intentarlo. Dos envíos seguidos de la misma persona no generan a la vez y el enfriamiento de 5 s avisa en privado; otra persona no se ve afectada. No quedan ficheros temporales de audio.
- [ ] Con `voz` deshabilitado o restringido en `/paneladmin`, el botón, el formulario y **▶ Soltar** lo respetan; cada acción suma en el uso de `/voz`.

## T-103 Probar en Discord ⭐ Frases guardadas en `/voz` (#705)

- [ ] En `/voz` → **⭐ Frases** llega en privado una pantalla V2 con tus frases (al principio, ninguna) y **➕ Guardar frase**. Guardar una con nombre y texto la añade a la lista; guardar otra con el mismo nombre (o enviar dos veces seguidas) avisa y no duplica; al llegar a 10, la siguiente avisa de que borres una. **🗑️ Borrar** quita la frase elegida.
- [ ] Elegir una frase en el menú enseña **▶️ Lanzar** y **🗑️ Borrar**. Lanzarla en un canal de voz suena con tu voz guardada (o la del servidor si no tienes), aplica las reglas de ✍️ Decir (sin canal, en silencio, con horario de silencio, guardia en otro canal o conversación en directo avisa en privado sin encolar) y trae **💾 Guardar como sonido** en la respuesta.
- [ ] Otra persona abre ⭐ Frases y no ve ni lanza ni borra las tuyas; con un id manipulado en un botón o en el menú avisa de que la frase ya no existe. Con `voz` deshabilitado o restringido en `/paneladmin`, todos los botones y el formulario lo respetan; cada acción suma en el uso de `/voz`.

## T-104 Probar en Discord 💾 Guardar una lectura de `/voz` como sonido (#706)

- [ ] Tras enviar **✍️ Decir** o tras pulsar **▶ Soltar en el canal** en **🎧 Probar**, la respuesta en privado trae **💾 Guardar como sonido**; al pulsarlo pide el nombre (hasta 32 caracteres). Como admin, al enviar el nombre el sonido aparece en `/sonidos` y suena con el texto y la voz de esa lectura; como miembro sin admin, queda en **📥 Propuestas** de `/paneladmin` → 🔊 Sonidos y se aprueba como cualquier otra.
- [ ] Un nombre repetido, más de 1 MB de audio o las propuestas llenas avisan en privado sin guardar ni proponer, y el mismo botón se puede volver a intentar; si falla la síntesis (Edge y Gemini caídos), avisa y deja reintentar. Dos envíos seguidos no guardan dos sonidos.
- [ ] El botón solo funciona para quien lanzó la lectura; otra persona, un token manipulado, pasados 10 minutos o tras reiniciar el contenedor avisa de que la lectura ya no está disponible. No quedan ficheros temporales de audio. Con `voz` deshabilitado o restringido en `/paneladmin`, el botón y el formulario lo respetan; cada acción suma en el uso de `/voz`.

## T-105 Probar en Discord el diccionario de pronunciación (#708)

- [ ] `/paneladmin` → ⚙️ Config Global → 🤖 Duende → **🗣️ Pronunciación** lista las entradas (al principio ninguna) y **➕ Añadir** abre un formulario con «Se escribe» y «Se pronuncia». Añadir un mote (p. ej. «Ana» → «Ana María») lo enseña en la lista y en 🧾 Auditoría (familia 🧙 Duende); repetirlo con mayúsculas o espacios avisa sin duplicar y, con 50 entradas, no deja añadir más.
- [ ] **✏️ Cambiar** elige una entrada y abre el formulario con sus valores; guardar cambia lo que se pronuncia y queda en Auditoría. **🗑️ Quitar** elige una entrada, la borra y queda en Auditoría. Otra cuenta sin admin que tenga el mensaje antiguo no puede pulsar estos botones ni enviar sus formularios.
- [ ] En un canal de voz, `/voz` → **✍️ Decir** una frase con el mote: suena con la pronunciación del diccionario y el aviso y **📋 Cola** siguen enseñando el texto original. Lo mismo con **🎧 Probar**, con **💾 Guardar como sonido** y con una respuesta del Duende que contenga ese nombre; la frase de una entrada que coincide dentro de otra palabra («Ana» en «banana») no se cambia.
- [ ] Una entrada con tildes o caracteres especiales (p. ej. «José» o «C++») solo cambia la palabra entera, sin distinguir mayúsculas y sin efectos de expresión regular; una mención como `<@123>` no se altera aunque haya una entrada «123». Sin entradas, la voz suena exactamente como antes. El panel y sus avisos no hacen ping aunque una entrada tenga `@everyone`.

## T-106 Probar en Discord 🎚️ Efectos en las lecturas de `/voz` (#710)

- [ ] `/voz` → **✍️ Decir** y **🎧 Probar** enseñan el campo **Efecto**, con **Sin efecto** marcado por defecto y cuatro opciones: **🤖 Robot**, **🪞 Eco**, **🐿️ Ardilla** y **🐻 Grave**. Sin tocar el campo, la lectura suena exactamente como antes y el aviso no nombra efecto.
- [ ] Elegir **🤖 Robot**, **🪞 Eco**, **🐿️ Ardilla** o **🐻 Grave** y enviar: la lectura suena con ese efecto (el eco se alarga y el resto conserva la duración), el aviso dice el efecto y la siguiente lectura sin efecto suena normal. Dos lecturas seguidas con efectos distintos suenan cada una con el suyo, sin pisarse ni quedarse con el efecto de la otra.
- [ ] En **🎧 Probar**, el audio privado ya suena con el efecto elegido y, al pulsar **▶ Soltar en el canal**, la lectura suena con ese mismo efecto y **📋 Cola** no enseña nada raro. **🔁 Repetir** vuelve a sonar con el efecto de la última lectura; la misma frase y voz con otro efecto sí se puede volver a encolar. **💾 Guardar como sonido** guarda el audio ya con el efecto y al reproducirlo desde `/sonidos` se oye igual.
- [ ] **⭐ Frases** y el **🗣️ Decir** de `/sonidos` siguen sonando sin efecto aunque antes se haya usado uno en `/voz`; el efecto de `/voz` no gasta ni cambia el **🎚️ Efecto** de ⚙️ Opciones de `/sonidos`.
- [ ] Si falla ffmpeg al aplicar el efecto (por ejemplo con un audio corrupto o sin el binario), la lectura avisa en privado a quien la pidió y la cola sigue; en **🎧 Probar** deja reintentar en el momento, y en **💾 Guardar como sonido** no guarda ni propone y el mismo botón se puede volver a intentar. No quedan ficheros temporales ni se modifica el archivo original.
- [ ] Un valor manipulado en el formulario (un efecto inventado o «sin-efecto» con basura) se ignora y suena sin efecto. El modal de ✍️ Decir y Probar tiene los cinco campos (texto, voz, velocidad, efecto y sonido; el de efecto ocupa un solo componente).

## T-107 Probar en Discord el sonido delante de la frase en `/voz` (#711)

- [ ] Con un sonido del panel (por ejemplo «Golpe») y un canal de voz, `/voz` → **✍️ Decir** enseña el quinto campo **Sonido antes** (opcional). Vacío: suena exactamente como antes y el aviso no nombra sonido. Con «golpe», «GOLPE» o sin tildes, el sonido suena justo antes de la frase, el aviso dice «sonido **Golpe** delante» y en `/sonidos` ese sonido **no** sube sus reproducciones ni en Más usados ni da XP.
- [ ] Un nombre que no existe o ambiguo (dos sonidos que solo difieren en tildes o mayúsculas), o un sonido con roles que quien pide no tiene, avisa en privado y no lee ni encola nada. Con el rol adecuado sí lo lee.
- [ ] El sonido y la frase suenan seguidos: con otra lectura en la cola no se cuela entre el sonido y la frase; ⏭️ Saltar durante el sonido corta los dos y no se oye la frase; ⏹️ Parar de `/sonidos` durante el sonido o la frase no corta ninguno de los dos. Con el efecto 🤖 Robot, la voz lleva el efecto y el sonido delantero no.
- [ ] Si el sonido se borra o se le quita el rol a quien lo pidió entre que se encola y le toca sonar, la frase se lee sola. Si el fichero del sonido falla al reproducir, la frase se lee igual y solo queda en el registro. Dos lecturas seguidas con sonido suenan cada una con el suyo.
- [ ] **🎧 Probar** con sonido dice en la vista privada qué sonido irá delante y al pulsar **▶ Soltar en el canal** viaja con la lectura. **🔁 Repetir** repite el sonido de la última lectura. **💾 Guardar como sonido** guarda solo la voz (con su efecto), sin el sonido delantero. **⭐ Frases** y el **🗣️ Decir** de `/sonidos` siguen sin sonido.
- [ ] Con `voz` deshabilitado o restringido en `/paneladmin`, el formulario y el sonido delantero lo respetan; cada acción suma en el uso de `/voz`. El modal de ✍️ Decir y Probar tiene cinco campos y no más.

## T-108 Probar en Discord la conversación gratis por turnos en `/voz` (#713)

- [ ] Con `DUENDE_LIVE_MODEL=desactivado`, `/voz` tiene un solo botón **💬 Conversación** (nada de **👂 Escuchar** ni **👂 Escuchar a…**) y el panel dice que es gratis y por turnos. Pulsarlo abre un formulario privado **💬 Conversación por turnos** con `¿A quién escucho?`; vacío escucha a quien pulsa, y si eliges a otra persona de tu mismo canal escucha a esa. Si la persona está en otro canal o sin voz, o no estás en ningún canal de voz, avisa en privado sin escuchar.
- [ ] En un canal de voz, con Vosk funcionando, al hablar el Duende contesta por voz y se vuelve a escuchar para la siguiente frase; el botón del panel pasa a **📞 Colgar** y la respuesta privada dice que es por turnos y cómo colgar. Repetir con **📞 Colgar** corta la escucha y la voz que esté sonando, deja de escuchar y el botón vuelve a **💬 Conversación**; sin estancia de `/voz` (🔌 Entrar), al colgar el bot sale del canal, y con la estancia de `/voz` la conexión sigue viva. «duende, vete» sale del canal y termina la conversación (la despedida sale por texto); pedir «pon un sonido» o «ven al canal» durante la conversación funciona sin chocar con ella, pero `/voz` (Salir, Entrar, Elegir, Guardia, Decir) sigue rechazando mientras dura.
- [ ] Enviar el formulario o pulsar el botón dos veces seguidas no deja dos conversaciones: el segundo aviso dice que ya hay una en marcha. Otra persona con permiso tampoco la sustituye ni cambia quién la abrió. Con el bot de guardia, leyendo por `/voz`, con un sonido o en otra conversación en marcha, o en otro canal, avisa en privado sin escuchar; con `voz` deshabilitado o restringido en `/paneladmin`, el botón, el formulario y 📞 Colgar lo respetan y cada acción suma en el uso de `/voz`.
- [ ] Tras 5 minutos sin hablar, la conversación se corta sola (no a los 60 s) y el panel vuelve a **💬 Conversación**; a los 30 minutos se corta igual aunque se siga hablando. Sin tope diario.
- [ ] Sin modelo de Vosk (por ejemplo `STT_ENABLED=0` o Vosk caído), una tos o un ruido: avisa en el canal la primera vez de que no ha podido entender el audio y **vuelve a escuchar** (no corta la conversación ni renueva los 5 min sin hablar); los ruidos siguientes no repiten el aviso. Si la escucha falla al procesar el audio o por una grabación ya en curso, vuelve a escuchar mientras la conexión siga viva, sin decir «5 min sin hablar», y si se repite 3 veces seguidas se rinde; si la conexión se cerró, termina sin ese aviso. Si el chat no responde o falla, la conversación termina y se libera; si Edge TTS falla y la respuesta sale por texto en el canal («🗣️ …»), la conversación sigue y vuelve a escuchar.
- [ ] Con `DUENDE_LIVE_MODEL` activado (un modelo Live), el mismo botón **💬 Conversación** usa la conversación en directo de T-98 y no la gratis; el panel dice que es en directo. Los botones de paneles antiguos (`voz_escuchar`, `voz_escuchar_otro`, `voz_modal_escuchar`, `voz_conversacion` y `voz_modal_conversacion`) siguen atendidos sin responder «panel antiguo».

## T-109 Probar en Discord quién puede colgar la conversación de `/voz` (#715)

- [ ] Con una conversación activa (gratis o en directo) abierta por Ana, otra persona sin admin pulsa **📞 Colgar** en el panel `/voz`: recibe un aviso en privado de que solo puede colgarla quien la abrió o un admin y la conversación sigue. Ana la cuelga con **📞 Colgar** y se termina; volver a pulsar el botón ya no da error.
- [ ] Con la conversación activa abierta por Ana, una cuenta admin pulsa **📞 Colgar** y la cuelga aunque no la haya abierto.
- [ ] En la conversación gratis abierta por Ana escuchando a Bea, Bea puede pedir por voz «duende, vete» y la conversación termina como antes; otra persona que no es Ana, Bea ni admin no puede colgarla pidiéndolo por voz, y Bea tampoco puede colgarla desde el panel si no es quien la abrió ni admin.
- [ ] En la conversación en directo, **cuelga**/**vete** de otra persona distinta de quien la abrió (o un admin) no la cuelga y el Duende dice que solo puede colgarla quien la abrió o un admin; la de quien la abrió o un admin sí. En tertulia no se cuelga pidiéndolo por voz (solo con **📞 Colgar** de quien la abrió o un admin).
- [ ] Los cortes automáticos siguen igual: 5 min sin hablar y 30 min de tope en la gratis, e inactividad y tope en la directo cuelgan sin pedir permiso.

## T-110 Probar en Discord los avisos públicos de la conversación de `/voz` (#714)

- [ ] Con `DUENDE_LIVE_MODEL=desactivado`, `/voz` → **💬 Conversación** en un canal de texto: al empezar aparece en el canal un aviso público de que el bot escucha a la persona elegida (o a quien pulsa), sin @menciones ni notificaciones (prueba también con un apodo con markdown o `@everyone`); quien pulsa sigue viendo su respuesta privada.
- [ ] Al acabar la conversación gratis (con **📞 Colgar**, «duende, vete», 5 min sin hablar, tope de 30 min, fallo de chat/escucha o conexión caída) aparece una sola vez en el canal el aviso público con el motivo; colgar dos veces o enviar el formulario dos veces seguidas no duplica los avisos.
- [ ] Con `DUENDE_LIVE_MODEL` activado, la conversación en directo también publica el aviso de inicio al empezar (con sus opciones y a quién escucha si se eligió «solo con») y uno solo de fin al colgar o al cortarse por inactividad, tope o fallo; si la conversación no llega a empezar (sin canal de voz, sin permisos o error al conectar), no publica ningún aviso.
- [ ] En un canal de texto donde el bot no pueda escribir (sin permiso Enviar mensajes), la conversación empieza, responde y se puede colgar con normalidad: los avisos fallan en silencio y solo quedan en el registro.

## T-111 Probar en Discord elegir personalidad al empezar la conversación de `/voz` (#716)

- [ ] Con `DUENDE_LIVE_MODEL=desactivado`, `/voz` → **💬 Conversación** abre el formulario **💬 Conversación por turnos** con el campo opcional **Personalidad** (vacío = la del canal, «La del canal (por defecto)»). Sin tocarlo, la conversación usa la personalidad del canal (prueba con una personalidad puesta en `/duende` → 🎭 Personalidad) y los avisos no la nombran; eligiendo otra existente, el aviso público y la respuesta privada de inicio añaden **🎭 Personalidad: …**, el Duende habla con esa personalidad y la del canal no cambia (sigue en `/duende` → 🎭 Personalidad y en el chat escrito del canal).
- [ ] En esa conversación gratis con una personalidad distinta a la del canal, si la personalidad elegida tiene voz propia en `/duende` → 🎭 Personalidad → 🗣️ Voz, la respuesta hablada suena con su voz (y velocidad, tono y volumen) y no con la del canal; sin voz propia usa la del canal/global como siempre.
- [ ] Si se abre el formulario con una personalidad y se borra desde `/duende` antes de enviarlo, al enviar la conversación empieza con la personalidad del canal (u otra equivalente si no hay), sin dar error y sin nombrar la borrada, tanto en gratis como en directo.
- [ ] Con `DUENDE_LIVE_MODEL` activado, el formulario **💬 Conversación en directo** tiene también la personalidad opcional (sin pasar de 5 campos); elegida, el Duende en directo responde con sus instrucciones, el aviso la nombra y la del canal no cambia.
- [ ] Con más de 25 personalidades en la base, el desplegable ofrece como mucho 25 opciones (las primeras) y el modal sigue abriéndose en móvil y escritorio sin error de componentes; sin ninguna personalidad, el campo no aparece y la conversación usa la del canal.

## T-112 Probar en Discord el aviso antes del tope de duración de la conversación de `/voz` (#717)

- [ ] Con `DUENDE_LIVE_MODEL=desactivado`, `/voz` → **💬 Conversación** en un canal de texto: a los 28 minutos de empezar (cuando quedan 2 minutos de los 30) aparece en el canal un aviso público de que le quedan 2 minutos antes de cortarse por el tope de duración, sin @menciones ni notificaciones y sin que el bot hable encima de la conversación; a los 30 minutos llega el aviso de fin como siempre. El aviso sale una sola vez.
- [ ] Colgar la conversación antes de que queden 2 minutos no deja ningún aviso de tiempo después; colgarla y abrir otra inmediatamente no hace que salga el aviso de la anterior (el nuevo sale, si llega, a sus propios 28 minutos).
- [ ] El corte tras 5 minutos sin hablar sigue igual y no muestra el aviso de tiempo.
- [ ] Con `DUENDE_LIVE_MODEL` activado y `DUENDE_LIVE_MAX_DURATION_MS` de más de 2 minutos (por ejemplo `180000`, 3 minutos), la conversación en directo avisa en el canal cuando quedan 2 minutos para su tope, una sola vez; con un tope de 2 minutos o menos no se avisa antes de cortar.

## T-113 Probar en Discord el perfil privado (#992)

- [ ] En un canal con otra cuenta mirando, `/perfil privado:sí`: la respuesta solo la ve quien lo pide. Sin la opción, la respuesta y las pestañas salen en el canal como siempre.
- [ ] En el perfil privado, recorrer 👤 Perfil, 💰 Economía (ingresar/sacar/movimientos), 🎲 Juegos (abrir apuestas, un partido y apostar; abrir el casino y jugar una partida; retos, mis jugadas y stats), 🏅 Logros (filtros, páginas, búsqueda y vitrina), 🏆 Rankings, 🍿 Plex, ⚖️ Comparar, 🎨 Color y ✏️ Presentación: ninguna pantalla ni aviso se publica en el canal, y todas las pantallas nuevas solo las ve quien lo pide. Pulsar dos veces seguidas un botón no publica nada.
- [ ] Con `privado:sí usuario:@otra con:@tercera` la comparación también es privada y sigue respetando lo que cada persona haya ocultado (economía y logros de Plex).
- [ ] Los botones de un mensaje público antiguo de `/perfil`, `/nivel` o `/logros` siguen respondiendo en público o en su mensaje como antes.
- [ ] Si desde el perfil privado se lanza un reto (🎲 Juegos → ⚔️ Retos), el panel sigue en privado, pero el mensaje del reto sí se publica en el canal porque lo tiene que ver el rival.
- [ ] Fuera del perfil, los paneles efímeros de siempre no cambian: `/duende` → 💬 Hablar responde en el canal y `/plex` → 🎬 Sesión de cine publica la sesión en el canal. Los avisos personales del casino (por ejemplo una tragaperras sin saldo) siguen saliendo solo para quien juega cuando se abre desde un perfil privado.

## T-114 Probar en Discord el menú contextual «Ver perfil» (#990)

- [ ] Después de volver a registrar los comandos en Discord (`npm run commands` o al arrancar el contenedor), clic derecho (o mantener pulsado en el móvil) en una persona → Apps → **Ver perfil**: el perfil sale solo para quien lo pide, con las mismas pestañas y botones que `/perfil privado:sí`, y usarlo dos veces seguidas funciona las dos veces.
- [ ] Sobre un bot: responde en privado que los bots no tienen perfil. Sobre ti: abre tu propio perfil con tus botones (presentación, avisos). Sobre alguien sin datos o que ya no está en el servidor: abre su perfil sin errores.
- [ ] Si esa persona oculta su economía o sus logros de Plex, no se ven al abrir su perfil desde el menú (ni al entrar en 🏅 Logros).
- [ ] Con `/perfil` desactivado o restringido por canal o rol en `/paneladmin`, o con el modo mantenimiento activo sin ser admin, el menú avisa en privado de que no se puede; un admin en mantenimiento sí puede abrirlo.

## T-115 Probar en Discord 🕒 Últimos conseguidos en 🏅 Logros (#993)

- [ ] `/perfil` → 🏅 Logros → menú de filtros → **🕒 Últimos conseguidos**: salen solo los logros conseguidos, del más reciente al más antiguo, cada uno con su fecha (DD/MM/AAAA). Con más de 6, ◀ ▶ y 🔢 Ir a página pasan de página conservando el filtro; pulsar la opción o pasar de página dos veces seguidas deja la misma vista.
- [ ] Un logro de la importación de Plex sale con **📼** y la fecha de la importación; los trofeos de Plex creados también salen si cuentan en 🏅 Logros.
- [ ] Viendo el perfil de otra persona que oculta sus logros de Plex no aparece ninguno de Plex; en el tuyo sí. Sin ningún logro conseguido dice que no hay logros con este filtro; con una categoría desactivada en Config Global → Logros, sus logros no salen.
- [ ] Desde `/perfil privado:sí` (o «Ver perfil» del menú contextual) la vista sigue en privado y no se publica en el canal.

## T-116 Probar en Discord rankings sin quien ya no está en el servidor (#991)

- [ ] Con dos cuentas de prueba en el servidor (una sale y la otra mira), la cuenta que sale tenía el primer puesto en Nivel (y datos en otro ranking, p. ej. Riqueza o Casino): en `/perfil` → 🏆 Rankings ya no aparece en la lista ni ocupa hueco; la posición 1 pasa a la siguiente persona y las páginas y «👤 Tu puesto» de quien mira coinciden con la ficha 👤 Perfil (🏆 Ranking) y con ⚖️ Comparar. En la ficha de quien se fue, 🏆 Ranking dice «Sin puesto».
- [ ] Si esa cuenta vuelve al servidor, reaparece en los rankings con su XP, dinero y rachas de antes (no se borró nada). Lo mismo en los rankings fuera de `/perfil`: Casino de `/casino`, Plex, TTCL/mercado de `/cripto`, ⚽ Apuestas y 🏅 Liga, invitaciones y sonidos; el histórico 🗓️ Semanas sigue enseñando a los ganadores de semanas pasadas aunque se hayan ido.
- [ ] Con la persona que iba primera en una categoría de la clasificación semanal fuera del servidor, el lunes se publica la clasificación sin ella y el premio se cobra la siguiente persona que sí está; si se vuelve a publicar o se reinicia el bot esa semana no se repite el pago. El aviso del domingo y la vista previa de `/paneladmin` → 🏆 Semanal tampoco la nombran.
- [ ] Si Discord no responde o el bot acaba de arrancar sin la lista de miembros completa, abrir 🏆 Rankings no tarda ni deja a nadie fuera: siguen saliendo todos los que estaban (se filtra en cuanto la lista esté completa). Con una categoría en la que se han ido todos (p. ej. todos los de Plex), sale vacía sin errores; si en la semana todos los candidatos se han ido, la clasificación semanal no da premio a nadie.

## T-117 Probar en Discord `/juegos` pasa a `/casino` (#1015)

- [ ] Tras desplegar (se vuelven a registrar los comandos al arrancar), `/casino` está en la lista y `/juegos` ya no aparece. `/casino` sin opción abre 🎰 Casino, y `seccion:` (Casino, Apuestas, Retos, Mis jugadas, Stats) abre cada pestaña con el mismo aspecto que tenía `/juegos`.
- [ ] Antes de desplegar, dejar una regla de canal o rol (o el comando apagado) sobre `juegos` en `/paneladmin` → ⚙️ Config Global → 🔐 Comandos y otro servidor con reglas en `juegos` y en `casino`. Tras la migración 119, la regla sale en `/casino`, `/casino` y sus botones la respetan (fuera del canal o sin el rol avisan en privado) y en el servidor con las dos reglas no se abre nada que antes no se pudiera.
- [ ] Un mensaje antiguo de `/juegos` (botones `juegos_*`) sigue cambiando de pestaña al pulsarlo, y un botón `casino_*` de una partida o panel antiguo sigue funcionando. Un botón antiguo del `/ayuda` (`ayuda_abrir_juegos_*`) también abre `/casino`.
- [ ] `/ayuda` y sus botones de abrir hablan de `/casino`; los pies de DM y avisos de apuestas, quiniela, favoritos, retos y el panel admin (🎉 Eventos) dicen `/casino`. 📊 Estadísticas del servidor suma los usos anteriores de `juegos` en `casino`.

## T-118 Probar en Discord `/casino` en Components V2 (#1005)

- [ ] `/casino` abre en el canal un mensaje V2 (contenedor) con el mismo texto y botones que antes; se navega por 🎰 Casino (resumen, stats, historial, ranking, autoexclusión), ⚽ Apuestas (listado, partido, formularios y confirmación, quiniela, liga, combinada, exchange), ⚔️ Retos (pasos para lanzar un reto y bloqueos), 📋 Mis jugadas (en juego, resueltas, cancelar, cash-out, repetir) y 📊 Stats sin que ninguna pantalla se quede vacía ni falle al editar.
- [ ] Una partida completa de cada juego (tragaperras con animación y serie automática, blackjack con seguro/separar, ruleta con animación, adivinar, PPT y su mejor de 3, rasca y doble o nada) acaba y se repite en V2; si falla un cobro o el resultado de una mano, el error se ve dentro del panel y no lo sustituye por un texto suelto.
- [ ] Con historial, ranking y listas de apuestas muy llenos el mensaje sigue cabiendo en los límites de Discord (sin error de componentes ni de caracteres); los menús y botones siguen funcionando en páginas y opciones.
- [ ] Un botón, select o modal de un mensaje antiguo en embed (de `/casino`, de una partida en curso, de Mis jugadas o de la quiniela) sigue funcionando y, al pulsarlo, el mensaje pasa a V2 sin romperse. Pulsar dos veces seguidas no repite cobros ni animaciones, y pulsar el panel de otra persona no lo toca.
- [ ] La pestaña 🎲 Juegos de `/perfil` abre `/casino` en un mensaje nuevo privado (también desde un perfil privado y desde un botón antiguo); el perfil sigue en su embed. `/casino` sin pasar por `/perfil` sigue siendo público en el canal.
- [ ] El ranking 🎰 Casino de `/perfil` sigue saliendo en embed, con el mismo aspecto, y no enseña a quien ya no está en el servidor; si vuelve, reaparece. Los avisos privados del casino (sin saldo, en curso, autoexclusión) siguen saliendo solo para quien juega.

## T-119 Probar en Discord salas dentro de `/casino` (#1016)

- [ ] Tras volver a registrar los comandos en Discord, `/bingo`, `/poker`, `/carreras` y `/torneo` ya no están en la lista; solo queda `/casino` para jugar (`/loteria` sigue aparte). `/casino` tiene las pestañas 🎰 Juegos · 🃏 Salas · ⚽ Apuestas · ⚔️ Retos · 📋 Lo mío; `seccion:` ofrece esas cinco y las antiguas siguen llevando a su pantalla.
- [ ] 🃏 Salas enseña las cuatro secciones (Bingo, Póker, Carreras, Torneo) con su estado real, su botón a la derecha (Bingo: **Abrir sala** o **Entrar** si ya hay una; Póker: **Abrir mesa** o **Ver mesa** si ya hay una; Carreras: **Apostar**; Torneo: **Ver**) y líneas entre ellas, con las pestañas debajo. Sin salas abiertas dice «Ninguna sala abierta», «Ninguna mesa abierta», «No hay carreras abiertas» y «Ningún torneo en marcha»; con sala de bingo dice «Sala abierta · N/6 · bote X», con mesa de póker «Mesa abierta · N/6», con carrera «La próxima sale en N min» y con torneo «Juego · en curso» (o «inscripción abierta»).
- [ ] **Bingo** (`Abrir sala`/`Entrar`) abre una sala pública en el canal y cobra la entrada; pulsarlo otra vez enseña la sala que ya hay sin abrir otra ni cobrar de nuevo. **Póker** (`Abrir mesa`) abre un formulario con las fichas (2.000 por defecto, de 1.000 a 10.000): enviarlo abre una mesa pública en el canal; un importe fuera de rango o sin efectivo avisa en privado y no deja mesa; enviarlo dos veces no abre dos mesas ni cobra dos veces. Con la mesa ya abierta el botón dice **Ver mesa** y responde en privado con el enlace al mensaje, sin formulario. **Carreras** (`Apostar`) enseña en privado la carrera abierta con sus botones para apostar y las últimas. **Torneo** (`Ver`) enseña en privado el torneo en marcha con su botón de inscribirse.
- [ ] Abriendo `/casino` desde `/perfil privado:sí` → 🎲 Juegos → 🃏 Salas, **Bingo** y **Póker** publican su mensaje en el canal (no sale efímero ni queda marcado como privado), mientras que **Carreras** y **Torneo** responden en privado. Si cometes un error (sin efectivo, importe inválido, sala ya abierta), el aviso es solo para ti.
- [ ] En `/paneladmin` → ⚙️ Config Global → 🔐 ACL, escribir la clave de una sala (`bingo`, `poker`, `carreras` o `torneo`) guarda su regla aunque su comando ya no exista y la lista la enseña. Una regla de canal o rol sobre `bingo` impide abrir la sala desde otro canal o sin el rol (avisa en privado y no cobra) y sus botones en el mensaje público tampoco funcionan fuera de la regla; dentro del canal y con el rol sí. Lo mismo con `casino` apagado o restringido: no se abre ninguna sala desde `/casino`.
- [ ] Los mensajes públicos de salas abiertas antes del cambio siguen funcionando: entrar al bingo, sentarse/jugar al póker, apostar en carreras e inscribirse al torneo. Los botones antiguos de `/casino`, `/ayuda` (`ayuda_abrir_casino_casino`, `..._apuestas`, `..._retos`, `..._jugadas`, `..._stats` y `ayuda_abrir_juegos_*`) y `seccion:` antiguo siguen llevando a su sitio. 📋 Lo mío → 📊 Stats incluye las manos jugadas, ganadas y fichas de póker; y no queda ningún texto de ayuda o panel que pida usar `/bingo`, `/poker`, `/carreras` o `/torneo`.
- [ ] Si Discord falla al publicar la sala de bingo o la mesa de póker (probar desconectando permisos de escritura en el canal), no queda la sala abierta ni el dinero cobrado.

## T-120 Probar en Discord el blackjack con la mesa dibujada (#1006)

- [ ] En `/casino` → 🎰 Juegos → 🃏 Blackjack, tras apostar, el mensaje enseña la mesa dibujada (crupier arriba con sus puntos y una carta boca abajo, tú abajo) y al pedir, plantarse, doblar, separar, rendirse, asegurar o terminar se sustituye por una imagen nueva, sin que quede la anterior pegada; el texto sigue enseñando cartas, apuesta, saldo y resultado.
- [ ] Con un as visible del crupier sale **¿Seguro?** y la mesa lo dice; al pagar o no el seguro, la imagen cambia (y si el crupier tiene blackjack se ven sus cartas). Al separar se ven dos manos y la que se está jugando va marcada en dorado; al terminar cada mano se ve su resultado y al final el resumen con la imagen de las dos manos. Con una mano larga (varias cartas) y con dos manos largas separadas no se corta ni se sale ninguna carta.
- [ ] El saldo y la apuesta del texto coinciden con lo cobrado y pagado (victoria, derrota, empate, blackjack natural, pasarse, doblar, separar, rendirse y seguro). Pulsar dos veces seguidas un botón (probar con Doblar o Separar) no cobra dos veces ni deja una imagen antigua; si otra persona pulsa un botón de la partida, solo ve el aviso de que no puede y la partida no cambia.
- [ ] Si se deja una partida sin tocar más de 15 minutos se liquida como perdida y se puede empezar otra; tras un reinicio del bot se devuelve lo apostado en la partida a medias (comprobado en los registros). En móvil y escritorio la imagen de la mesa se ve completa y legible.

## T-121 Probar en Discord la ruleta con la rueda dibujada (#1007)

- [ ] En `/casino` → 🎰 Juegos → 🎡 Ruleta, la elección de tipo de apuesta (color, par/impar, mitad, docena, número exacto por rangos y desplegable y calle), el importe y los últimos números salen con el aspecto nuevo; cada tipo lleva a su pantalla de importe y desde ahí se juega.
- [ ] Al apostar se ve la rueda dibujada girando y se para en el número que ha salido; mientras gira no se ve el número, ni el resultado, ni el saldo, ni botones. Al parar sale el resultado dibujado (número grande, color y paridad, lo ganado o perdido, la apuesta y los últimos números) y en el texto el saldo antes/ahora/neto y el botón Repetir.
- [ ] Probarlo con varios números (el 0, un rojo y un negro) y en móvil: el número y el resultado se leen grandes y a plena opacidad. Apostar a número exacto, a calle y a docena cobra y paga como siempre.
- [ ] Pulsar Repetir dos veces seguidas o durante el giro no cobra dos apuestas ni lanza dos tiradas; otra persona no puede pulsar los botones. Si se cae Discord a mitad del giro, el resultado se paga igual una sola vez; si se reinicia el bot entre el giro y el resultado, se devuelve lo apostado al arrancar (comprobado en los registros).

## T-122 Probar en Discord la tragaperras con carretes dibujados (#1008)

- [ ] En `/casino` → 🎰 Juegos → 🎰 Tragaperras, el selector de importes sale en morado con el **Bote** debajo; al tirar se ve el GIF de los carretes girando y, al parar, la escena dibujada con el resultado: premio grande y con color (sin premio, doble que recupera, doble, triple y jackpot) y la apuesta con el neto.
- [ ] Mientras gira no se ve el resultado, ni el premio, ni el saldo, ni botones; al acabar salen el resultado dibujado, el texto con saldo y apuesta, los botones de siempre y el desplegable de la tirada automática. Probarlo en móvil: los ocho símbolos se distinguen y el premio se lee.
- [ ] La tirada automática sigue haciendo sus ediciones cada tres tiradas y al final (una imagen como mucho en cada una: GIF mientras dura y resumen dibujado al acabar); ⏹️ Parar corta la serie igual que antes. El panel de 🏆 Jackpots enseña el bote actual y la última lista, y la ayuda (botón de mensajes antiguos) sale con la tabla de símbolos dibujada.
- [ ] Pulsar dos veces Repetir o tirar dos veces seguidas no cobra dos apuestas; otra persona no puede pulsar los botones; si se cae Discord a mitad, se cobra y paga igual una sola vez; si se reinicia el bot antes de liquidar se devuelve lo apostado (a media animación ya está cobrada y pagada, ver T-133). Al pasar a otra pantalla desde el resultado no queda la imagen anterior.

## T-123 Probar en Discord adivinar, rasca, PPT y doble o nada dibujados (#1009)

- [ ] En `/casino` → 🎰 Juegos → 🔮 Adivinar se ve la barra de las cuatro rondas, la carta tapada y, tras cada acierto, las cartas descubiertas; la siguiente sigue boca abajo en la imagen y en el texto (no aparece su valor antes de tiempo). Ganar, perder y retirarse se distinguen de un vistazo; retirarse no enseña la carta pendiente.
- [ ] En 🎟️ Rasca se ve el cartón de 3×3 con las tres casillas ganadoras en verde y el premio con su multiplicador y neto, o «SIN PREMIO» con lo perdido. En ✂️ PPT la mano suelta y la serie al mejor de 3 enseñan las dos manos, el aro verde de quien gana y el marcador; en la serie el subtítulo dice la mano o «FINAL». En 🎲 Doble o nada se ve la moneda con cara o cruz y el resultado en verde o rojo.
- [ ] Si falla el dibujo o la subida (probar desconectando permisos de adjuntos si se puede), la partida se cobra y paga igual una sola vez y el texto sale sin imagen; al pasar a otra pantalla desde el resultado no queda la imagen anterior. En móvil todas las escenas se leen y ninguna mano o fila queda descentrada.
- [ ] Pulsar dos veces seguidas con el dibujo lento (o un botón repetido) no cobra ni paga dos veces; otra persona no puede tocar una partida o serie ajena; una partida abandonada o caducada se liquida o dice que ya no está; tras un reinicio del bot se devuelve lo apostado. En ⚔️ Retos, un duelo de PPT no enseña la jugada de ninguna de las dos hasta que han elegido las dos.

## T-124 Probar en Discord la portada y las pantallas nuevas del casino (#1010)

- [ ] `/casino` → 🎰 Juegos enseña la cabecera dibujada, el efectivo y una línea por juego (tragaperras con su bote, blackjack, ruleta, adivinar, piedra-papel-tijera y rasca) con su botón **Jugar**, y las pestañas debajo. En fin de semana de casino o con la autoexclusión activa, la portada lo avisa. En móvil se ve entera.
- [ ] **📊** lleva a las estadísticas y desde ahí a historial, ranking, jackpots y autoexclusión, todo en texto ordenado y sin arrastrar la imagen de la pantalla anterior. El selector de importes de cada juego usa su color.
- [ ] Las frases del Duende salen solo al acabar la partida y con jackpot o 1.000 monedas o más de diferencia neta; nunca durante el giro ni en rondas intermedias. Los botones de mensajes antiguos siguen funcionando.

## T-125 Probar en Discord las apuestas y la quiniela con el panel nuevo (#1011)

- [ ] En `/casino` → ⚽ Apuestas la lista sale en V2, con cuatro partidos por página, cada uno en su bloque con la hora y las cuotas de siempre y el botón verde **Apostar** al lado; debajo están las competiciones, **Quiniela**, **Liga**, **Combinada** y las pestañas. Con una jornada larga y nombres largos se navega por páginas sin cortarse ni salir errores de Discord, y si la API de cuotas no responde o no hay partidos sale un aviso privado V2 sin romper el panel.
- [ ] Pulsar **Apostar** en un partido (o el desplegable de un mensaje antiguo) abre la ficha en V2 sin imagen, con cuotas, probabilidades, marcador exacto, mercados y los botones agrupados; un partido ya empezado sale con «apuestas cerradas» y los botones desactivados. La confirmación tras apostar sale en V2 con el importe, la cuota y el efectivo de siempre; pulsar dos veces el formulario no cobra dos veces.
- [ ] 🧩 Combinada (vacía, con patas y con cinco partidos largos) sale en V2 con su botón **Quitar** al lado de cada pata y **Apostar combinada** / **Sistema** / **Vaciar** / **Actualizar** abajo; otro usuario no puede tocar tu boleto y un doble envío del formulario no cobra dos veces.
- [ ] 🔁 Exchange: el libro, las confirmaciones de **A favor** y **En contra** y **Mis órdenes** salen en V2 con los importes y la comisión de siempre; el menú de cancelar está junto a tus órdenes, un doble clic en **Publicar** o **Cruzar** no cobra dos veces y otro usuario no puede cancelar tus órdenes.
- [ ] 🧾 Quiniela: sin jornada sale el aviso en V2 (con **Crear quiniela** solo para admin), la jornada abierta enseña sus partidos, el bote y tu quiniela con ✅/❌ si ya has apostado, y cerrada lo avisa y desactiva Apostar. El editor de 10 partidos (también con nombres largos) cabe en los límites; los botones 1/X/2 llevan el índice del partido, un doble clic no rellena el siguiente, un partido bloqueado desactiva 1/X/2 y otra persona no puede tocar tu sesión. Los botones y menús de mensajes antiguos de apuestas y quiniela siguen funcionando.

## T-126 Probar en Discord retos y Lo mío con el panel nuevo (#1012)

- [ ] En `/casino` → ⚔️ Retos la pestaña sale en V2 sin imagen: tu efectivo y banco, los grupos TE TOCA A TI, ESPERANDO RESPUESTA, EN JUEGO y ÚLTIMOS, cada reto en su bloque con el botón **Ver** al lado que abre su mensaje; con más de dos retos en un grupo salen dos con botón y el resto en líneas compactas dentro de su grupo con su enlace `#id` y «…y N más» solo si aún quedan sin listar (y con muchos retos largos no hay error de componentes ni de caracteres ni markdown partido).
- [ ] El mensaje público de un reto (partido, duelo y porra) sale en V2 sin imagen con su color por estado y los botones debajo; al crear un reto con rival la mención va en el texto y suena el rival (no el creador ni nadie más), y en un reto abierto no suena nadie. Una porra abierta enseña cada opción con su botón al lado; cerrada o resuelta ya no ofrece los de las opciones.
- [ ] Un reto creado antes del cambio (mensaje con embed) se puede aceptar, jugar y resolver, y cancelar: al pulsar sus botones o al editarlo el cron, la liquidación o el panel admin, el mensaje pasa a V2 y deja de tener embed y content. Pulsar dos veces no cobra ni paga dos veces; otra persona sin permiso no puede.
- [ ] En `/casino` → 📋 Lo mío la cabecera enseña el resumen de Casino, Apuestas y Retos y la cartera, y cada partido, quiniela, combinada, sistema o alerta en juego sale en su bloque con su botón al lado (**Cancelar**, **Ver** o **💸 Retirar**); con muchas jugadas largas cabe en los límites, aparece «…y N más» y las que no caben con botón salen en líneas compactas; sin nada sale el aviso vacío. Cancelar, retirar (cash-out), **🔁 Repetir última**, **📤 CSV**, **📊 Stats**, **📋 Resueltas** y los selects y botones de mensajes antiguos siguen funcionando; el doble clic no devuelve dos veces y otra persona no puede.

## T-127 Probar en Discord bingo y carreras dibujados (#1018)

- [ ] En `/casino` → 🃏 Salas → **Bingo**, la sala pública sale en V2 con su escena: tablero de los 75 números (B-I-N-G-O) con los ya cantados marcados en dorado, última bola, anteriores y bote (sin cartón), la entrada, los jugadores y los botones **🎟️ Entrar**, **▶️ Empezar ya** y **🎫 Mi cartón**. Al entrar otra cuenta se actualiza la escena y el texto; **🎫 Mi cartón** responde en privado con el cartón dibujado de 5×5 y las bolas marcadas en dorado, y una cuenta que no está en la sala no lo ve. Pulsar **Entrar** dos veces no cobra dos veces y otra persona no puede pulsar **▶️ Empezar ya**.
- [ ] Al empezar, el mensaje canta una bola cada 3 segundos: el texto cambia en cada bola y la imagen se redibuja cada 5 bolas y al acabar, conservando el adjunto entre medias sin resubirlo (la pista y el cartón en texto solo salen si falta la imagen). Al completar un cartón sale **¡BINGO!** con el ganador y cobra el bote una sola vez; una sala con un solo jugador se cancela a los 2 minutos y devuelve la entrada. Con 6 jugadores y un bote grande todo cabe y se lee en móvil.
- [ ] Una sala de bingo abierta antes del cambio (mensaje con embed) sigue funcionando: al pulsar **Entrar** o al editarla el cron pasa a V2 sin dejar el embed ni el content antiguo. Si falla el dibujo o la subida de adjuntos (probar quitando permisos de adjuntar), la partida se juega, se paga y se anuncia igual.
- [ ] En el canal de carreras, la carrera abierta sale en V2 con la pista de los seis caballos, sus cuotas, lo apostado y los seis botones que abren el formulario. Al apostar dos veces no cobra dos veces; con la carrera cerrada el botón avisa y no abre el formulario.
- [ ] A la hora, la carrera se anima en 5 fotogramas con la pista y los caballos avanzando, la final conserva las posiciones del último fotograma con el ganador en la meta, se ve su carril resaltado en dorado y quién cobra; se paga una sola vez y se anuncia. Una carrera sin aciertos y otra con varios ganadores se leen bien. Una carrera antigua en embed pasa a V2 al correr, y si falla el dibujo o Discord se resuelve, paga y anuncia igual.

## T-128 Probar en Discord póker y torneo dibujados (#1019)

- [ ] En `/casino` → 🃏 Salas → **Abrir mesa**, la mesa pública sale en V2 con la escena dibujada: tapete, bote, asientos con nombre y fichas y cartas comunitarias (con huecos punteados para las que faltan). Entre manos dice «ESPERANDO JUGADORES» y los botones 🪑 Sentarse, ▶️ Repartir, 🔙 Volver a jugar y 🚪 Levantarse; con una mano cada asiento enseña sus cartas boca abajo, el turno en verde, y los botones Retirarse, Pasar/Igualar, Subir, All-in y **🃏 Mis cartas**. Al retirarse alguien se marca en gris, al acabar se resalta al ganador en verde y el texto anuncia quién gana (y las manos en el showdown). **🃏 Mis cartas** responde en privado con las dos cartas dibujadas y una cuenta que no está en la mano no ve nada; en el mensaje público no aparece ninguna carta de nadie antes del final. Con 6 jugadores y nombres largos se leen todos los asientos en móvil.
- [ ] Una mesa abierta antes del cambio (mensaje con embed) sigue funcionando: al pulsar un botón o al editarla el reparto o el cron pasa a V2 sin content ni embeds antiguos. Pulsar dos veces seguidas un botón no juega dos veces; fuera de turno avisa y no cambia nada. Si falla el dibujo o la subida de adjuntos o Discord no responde, la mano sigue, se guardan las fichas y se paga igual.
- [ ] Al crear un torneo o verlo desde 🃏 Salas, el mensaje sale en V2 con su podio dibujado (siempre los tres escalones con su número; tres primeros con nombre y, en inscripción y en directo, el reparto previsto con el bote actual; sin guiones), la línea de horario con fecha y marcas relativas siempre en el texto, la clasificación en texto y el botón 🎟️ Inscribirme. Mientras se juega se repinta solo si cambia la clasificación (no cada minuto igual); al terminar enseña el reparto real y paga los premios. Un mensaje de torneo anterior en embed pasa a V2 al editarlo el cron o al inscribirse. Pulsar dos veces inscribirse no cobra dos veces; si falla el dibujo o Discord, el torneo se cancela o termina y paga igual. Con 6 inscritos y nombres largos se lee todo en móvil.

## T-129 Probar en Discord devoluciones de retos y entradas bloqueadas (#1043, #1047)

- [ ] Con una regla de impuesto de ingreso activa (5 % por defecto), crear un reto de 100 🪙 en un servidor, cancelarlo y comprobar que vuelven los 100 enteros al efectivo, sin movimiento de impuesto ni suma al bote; ganar otro reto sigue pagando el premio menos el 5 % como antes. Pulsar cancelar dos veces no devuelve dos veces.
- [ ] Con la autoexclusión activa, pulsar 🎟️ Inscribirme en un torneo: avisa de la autoexclusión y no cobra ni apunta a nadie; no se puede entrar en un bingo ni crear o aceptar un reto. Con el límite de pérdidas alcanzado, además de lo anterior no deja sentarse al póker ni doblar en blackjack o doble o nada; lo que ya estaba en juego (un torneo en curso, una mano o un reto) se puede terminar y cobrar.

## T-130 Probar en Discord el seguro del blackjack y la respuesta inicial (#1044, #1046)

- [ ] En blackjack, con un as visible y sin blackjack del crupier, pagar el seguro y terminar la mano: el seguro se pierde una sola vez aunque se pulse dos veces y, si se reinicia el bot con la mano en curso, solo se devuelve la apuesta base (100), no el seguro ya perdido. Si el reinicio pilla el seguro cobrado sin liquidar, se devuelven apuesta y seguro como se pagaron, incluida la parte de dinero negro.
- [ ] Apostar en blackjack y en adivinar: el mensaje aparece aunque el dibujo tarde (la interacción se confirma en menos de 3 s y luego se edita) y los avisos privados (Consejo, Ayuda, errores de saldo o partida en curso) siguen saliendo solo para quien pulsa. Si Discord falla al mostrar el reparto o la ronda 1, la apuesta vuelve al bolsillo (al negro lo que se pagó con negro), no queda partida bloqueada y se puede empezar otra sin cobros dobles.

## T-131 Probar en Discord el doble clic en rasca, PPT y PPT al mejor de 3 (#1045, #1048)

- [ ] Pulsar dos veces seguidas muy rápido **🔄 Repetir** o el botón de jugar de rasca y de PPT de una mano: solo se descuenta una apuesta y sale un único resultado; la segunda pulsación avisa en privado de que ya hay una partida en curso. Después de ver el resultado, pulsar de nuevo **🔄 Repetir** vuelve a jugar y cobra una sola vez. Si se pulsa desde otra cuenta, avisa de que solo puede quien usó el comando.
- [ ] En PPT al mejor de 3, en una serie 1–0, pulsar dos veces seguidas la misma jugada: solo se juega la mano 2 (aunque se pierda y quede 1–1), la serie sigue viva con los botones de la mano 3 y el mensaje del resultado no se sustituye por un aviso. Pulsar un botón antiguo de una mano ya jugada avisa en privado y no gasta la mano actual; un mensaje de una serie anterior sin número de mano sigue pudiendo terminar la serie.

## T-132 Probar en Discord ◄ Perfil desde la portada del casino (#1041)

- [ ] En `/casino` (o `/perfil` → 🎲 Juegos), pulsar **◄ Perfil** en la portada en Components V2: se abre tu perfil en un mensaje nuevo privado (sin el error «Hubo un error al procesar esta acción» ni el 50035 en los logs) y sus pestañas, vitrina, logros y rankings funcionan dentro de ese privado, también tras pulsarlo dos veces seguidas.
- [ ] En una portada pública de `/casino`, otra persona que pulse **◄ Perfil** recibe solo el aviso privado de que solo puede usar los botones quien abrió el panel, sin ver el perfil ajeno.
- [ ] Desde un mensaje antiguo en embed, las pestañas, la vitrina y los botones antiguos de `/perfil` siguen funcionando y se convierten a V2; sobre las pantallas V2 de `/perfil` editan el mismo mensaje.

## T-133 Probar en Discord la tragaperras con GIF por tirada (#1040)

- [ ] En `/casino` → 🎰 Tragaperras, al tirar los carretes giran y frenan de uno en uno en los símbolos que han salido de verdad (sin quedarse congelados en otros ni cambiar después de un segundo); el último fotograma del GIF es el resultado con el premio, el neto y el bote actualizado, y las esquinas de los carretes se ven redondeadas mientras giran. Repetir hasta ver sin premio, doble, triple y jackpot (o forzar con el azar en pruebas): el premio dibujado coincide con el texto y el saldo cobrado, incluido el RTP y el jackpot; durante el giro el bote dibujado es el de antes.
- [ ] Mientras gira no se ve nada del resultado en el texto, el saldo ni los botones; al acabar la animación aparecen el texto con saldo y apuesta, los botones y el desplegable, editando el mensaje sin volver a subir un PNG (el GIF sigue siendo el mismo adjunto). En móvil se distinguen los ocho símbolos y se lee el premio.
- [ ] Si falla generar el GIF (por ejemplo con permisos de adjuntos o la BD en una prueba local), la tirada sigue con el GIF genérico y el PNG final (o solo texto) y se cobra y paga una sola vez. Pulsar dos veces seguidas Repetir o tirar no cobra dos veces; otra persona no puede tocar los botones; si Discord no responde o falla la subida, se cobra y paga igual una vez; si se reinicia a media animación, la tirada ya está cobrada y pagada y no se devuelve además lo apostado. La tirada automática sigue con el GIF genérico, ahora en bucle, con sus ediciones cada tres tiradas, el resumen final y ⏹️ Parar.

## T-134 Probar en Discord que apuestas, póker, bingo y la portada responden a tiempo (#1049)

- [ ] En `/casino` → ⚽ Apuestas, con la caché fría o la Odds API lenta, la interacción se confirma antes de 3 s (sin «la aplicación no respondió») y la lista aparece después; si la API de cuotas no responde, el aviso privado de error sale solo para ti y no sustituye el panel. Pulsar dos veces seguidas un botón de página o competición no rompe nada.
- [ ] En una mesa de póker, pulsar Pasar/Igualar, Retirarse, All-in o enviar Subir: la acción se aplica una sola vez y el mensaje se repinta después, también si el dibujo tarda; pulsar dos veces seguidas no juega dos veces y fuera de turno avisa en privado. **🃏 Mis cartas** sale en privado aunque el dibujo tarde, y una mano empezada desde el botón Repartir responde a tiempo.
- [ ] En una sala de bingo, pulsar **▶️ Empezar ya** mientras el dibujo tarda confirma en menos de 3 s y luego edita el mensaje; pulsar dos veces no inicia dos cantos y el cartón privado (**🎫 Mi cartón**) sale en privado aunque el dibujo tarde.
- [ ] `/casino` y el botón **◄ Casino** muestran la portada aunque la cabecera tarde en dibujarse, sin error de interacción; desde `/perfil` → 🎲 Juegos sigue saliendo en privado. Pulsar dos veces el botón de crear quiniela no crea dos ni llama dos veces a la API.

## T-135 Probar en Discord una carrera con muchos ganadores (#1050)

- [ ] En una carrera con más de 65 ganadores (o forzando el azar en pruebas), el mensaje final de la carrera muestra la lista de quién cobra recortada con «…y N más» y cabe sin error de Discord; el anuncio del canal también cabe en un solo mensaje con «…y N más», sin perderse ni cortarse con error 40005.

## T-136 Probar en Discord la tragaperras lanzada desde el panel, Repetir y el comando (#1057)

- [ ] En `/casino` → 🎰 Tragaperras, tirar desde los botones de importe del panel y desde **🔄 Repetir** del resultado: el mensaje conserva el mismo GIF del giro (sin volver a subirlo ni saltar al PNG de respaldo) y el último fotograma coincide con el premio, el neto y el bote del texto. Lo mismo tirando con `/casino` indicando la apuesta.
- [ ] Si Discord rechaza la edición que conserva el adjunto, el resultado sigue saliendo con el PNG de respaldo y se cobra y paga una sola vez. Pulsar dos veces seguidas el botón de importe del panel solo cobra una apuesta. Al cambiar a otra pantalla del casino (**◀ Casino** o **🎲 Otra apuesta**) no queda el GIF anterior.

## T-137 Probar en Discord el límite de pérdidas y los retos (#1058)

- [ ] En `/perfil` → 💰 Economía → 🛡️ Límite de pérdidas, pon 100 🪙 por día y pierde un reto de 100 🪙 contra otra cuenta: el panel enseña **100** perdidos y crear o aceptar otro reto avisa del límite sin cobrar nada. Pulsar dos veces seguidas crear o aceptar no cobra ni cuenta dos veces.
- [ ] Gana otro reto de 100 🪙 (o anula o deja caducar uno retenido): lo ganado o devuelto compensa y el límite vuelve a dejar jugar. Un reto en curso empezado antes de alcanzar el límite se puede terminar y cobrar aunque el límite ya esté alcanzado.
- [ ] Con el límite en 200 🪙, crea un reto de 100 🪙, pide el rival una contraoferta de 150 🪙 y acéptala: se cobra solo la diferencia y entra; si la contraoferta sube a 300 🪙, avisa del límite y el reto sigue pendiente sin cobrar.

## T-138 Probar en Discord que no queda «pensando…» al fallar tras diferir (#1059)

- [ ] Si falla publicar la mesa de póker o la sala de bingo (por ejemplo sin permiso de adjuntar o forzando el fallo), no queda el mensaje «pensando…» público: el aviso de error sale solo para quien lo hizo y el efectivo o la entrada vuelven una sola vez. Pulsar dos veces seguidas **Abrir mesa** no cobra ni devuelve dos veces.
- [ ] Jugar blackjack o adivinar desde los botones del panel: si falla la primera respuesta, el panel del jugador sigue donde estaba (no se borra), el aviso es privado y la apuesta vuelve una sola vez. Lo mismo al crear una quiniela o cambiar de página en apuestas.
- [ ] Si Discord tampoco responde al borrar ni al avisar, la partida no rompe y la devolución sigue siendo una sola.

## T-139 Probar en Discord un blackjack natural si falla la respuesta (#1060)

- [ ] Repartir un blackjack natural desde `/blackjack` y desde los botones de importe de `/casino` (por ejemplo sin permiso de adjuntar o forzando que falle la edición): si falla la mesa, se reintenta solo con texto o sale un aviso privado que dice cómo ha quedado la mano y lo ganado; el «pensando…» no queda colgado, el panel del jugador no se borra y la apuesta no se devuelve ni se paga dos veces.
- [ ] Con el crupier enseñando un as, decidir el seguro y provocar su blackjack natural: si falla la edición, el aviso privado explica la mano y el seguro, y pulsar dos veces seguidas el seguro no cobra ni paga dos veces. Si Discord tampoco responde al aviso, la partida no rompe y el saldo queda una sola vez.

## T-140 Probar en Discord que un botón antiguo de PPT al mejor de 3 no juega dos manos (#1061)

- [ ] Si queda en algún canal un mensaje de una serie al mejor de 3 anterior a #1048 (con los botones viejos sin número de mano), pulsar dos veces seguidas el mismo botón: solo juega una mano, la segunda avisa en privado sin tocar la serie ni el mensaje y la serie se puede terminar con los botones nuevos del mensaje editado.
- [ ] Pulsar mucho después un botón antiguo de ese mensaje, cuando la serie va por otra mano o ya es de otra serie: avisa en privado, no juega ni cobra y la serie actual sigue viva. Otra persona no puede pulsarlo. Si ya no queda ningún mensaje anterior a #1048 en ningún canal, se puede dar por no aplicable.


## T-141 Probar en Discord /perfil en Components V2 (#1071)

- [ ] `/perfil` (público y `privado:sí`): recorrer 👤 Perfil, 💰 Economía y sus subpantallas (Ingresar/Sacar/Transferir/Movimientos/Encargos/Límite de pérdidas/Negocios/Seguro/Depósito), 🎨 Color de nombre, 🏅 Logros (filtros, secretos, vitrina), 🏆 Rankings (todos los tipos y páginas), 🍿 Plex, 🎭 Recompensas y ⚖️ Comparar. Todas salen sin embed ni texto suelto antiguo; la navegación edita el mismo mensaje y no abre otro, salvo 🎲 Juegos (abre `/casino` aparte en privado). Pulsar dos veces seguidas una pestaña o un botón no rompe nada.
- [ ] El menú «Ver perfil» sigue abriendo el perfil en un mensaje nuevo privado. Otra cuenta que pise un botón o menú de un panel ajeno recibe el aviso privado de que solo puede quien lo abrió, sin cambiar el mensaje; lo oculto (economía, logros de Plex) sigue oculto al mirar el perfil de otra persona.
- [ ] Un mensaje antiguo de `/perfil`, `/nivel` o `/logros` con embed sigue funcionando al pulsar sus botones: se convierte a Components V2 y no falla. Con `@everyone` en la presentación o en un texto no llega ninguna mención. ◄ Perfil del casino y ◀ Economía de encargos y límite vuelven a su pantalla; con Plex sin cuenta o sin datos, o con datos a medias, las pantallas salen igual y sin «la aplicación no respondió».

## T-142 Probar en Discord Mis ajustes en /perfil (#998)

- [ ] En tu `/perfil`, debajo de las pestañas sale el desplegable **Más** con **⚙️ Mis ajustes**; en el perfil de otra persona y con `/perfil usuario:otro`, viendo el perfil ajeno, no sale. Al elegirlo en un perfil público se abre un mensaje nuevo privado con Mis ajustes sin tocar el mensaje público; pulsarlo dos veces seguidas abre dos privados y no rompe nada. `/perfil seccion:ajustes` entra directo y en privado; `/perfil usuario:otro seccion:ajustes` avisa en privado de que los ajustes son solo tuyos.
- [ ] En Mis ajustes, el desplegable enciende y apaga los cuatro ajustes (🔔 aviso del domingo, 📢 anunciar mis niveles, 🙈 ocultar mi economía y 🍿 ocultar mis logros de Plex) y el texto y las etiquetas cambian al momento. Cambiar «ocultar mi economía» se refleja en el botón de 💰 Economía y girarlo desde 💰 Economía se refleja aquí; lo mismo con 🍿 ocultar los logros de Plex y el botón de 🏅 Logros. Los botones publicados de domingo y niveles de mensajes antiguos siguen funcionando y su estado se ve en Mis ajustes.
- [ ] 🔔 Avisos por DM abre la pantalla de avisos con sus dos desplegables y 🌙 no molestar; encender/apagar un tipo o el no molestar se ve al momento y afecta al siguiente DM (con los DM cerrados, el envío no rompe y queda en el log). Los botones y menús `avisos_*` ya publicados (también en mensajes antiguos en embed) siguen funcionando y pasan a V2. Con `/avisos` desactivado o restringido a otro canal/rol en `/paneladmin` → ⚙️ Config Global → 🔐 Comandos, abrir los avisos desde Mis ajustes y pulsar sus botones sigue aplicando esa restricción (sin nombrar `/avisos`), y en el canal o rol permitido funciona. Ya no existe el comando `/avisos`.
- [ ] 🎨 Color de nombre sigue exigiendo el nivel 50; con el nivel, al elegir un color se dibuja la vista previa de tu nombre (aunque el dibujo falle se puede confirmar igualmente), y el color no se cambia hasta pulsar ✅ Confirmar; cancelar vuelve al menú. El color nuevo se ve en tu nombre y elegir otro quita el anterior; los menús `perfil_colorsel_*` ya publicados llevan a la vista previa. Otra persona que pise tus botones de ajustes o de color recibe el aviso privado y no cambia nada.
- [ ] ⭐ Privacidad de reseñas de Plex abre en privado la pantalla de reseñas que ya existe en `/plex` ⭐ Reseñas (allí sigue 🙈 Ocultar / 👁️ Enseñar, sin moverla). `/ayuda` y los DM o anuncios que antes nombraban `/avisos` apuntan a `/perfil` → ⚙️ Mis ajustes; en `/ayuda` la sección Niveles trae el botón para abrir Mis ajustes.

## T-143 Probar en Discord presentación, cumpleaños y equipos en Mis ajustes (#1072)

- [ ] En `/perfil` → ⚙️ Mis ajustes salen ✏️ Presentación, 🎂 Cumpleaños y ⭐ Equipos favoritos en su propia fila y el resumen enseña los tres. Ya no existen `/presentacion`, `/cumpleaños` ni `/favoritos` (al volver a registrar los comandos desaparecen de Discord). ✏️ Presentación abre el formulario con lo que tenías, guardarlo (y vacío para borrar) se ve en 👤 Perfil; el botón ✏️ Presentación de 👤 Perfil y el modal `presentacion_modal` de mensajes ya publicados siguen funcionando.
- [ ] 🎂 Cumpleaños enseña el tuyo (o que no hay), guarda con día y mes (por ejemplo 29 y 2), deja borrarlo y muestra los próximos cinco del servidor sin avisar a nadie. Un día o mes que no es número y una fecha imposible (30/2) avisan con un mensaje claro y no cambian lo guardado. Guardar o borrar dos veces seguidas no duplica ni falla; lo guardado antes del cambio sigue ahí. Otra persona no puede pulsar tus botones o enviar tu formulario.
- [ ] ⭐ Equipos favoritos enseña tus equipos y sus próximos partidos con la hora y las cuotas 1X2 (o explica cómo empezar si no sigues ninguno). ➕ Seguir equipo abre un formulario: al escribir «bet» o similar sale la lista de resultados para elegir uno; si no hay resultados lo dice; con más de 25 resultados se muestran 25 y avisa de que se puede afinar; elegir dos veces el mismo dice que ya lo sigues y no duplica; al llegar a 10 avisa del máximo; el desplegable para dejar de seguir lo quita. Pulsar dos veces seguidas no duplica ni falla, otra persona no puede tocar nada y sin partidos sincronizados (la fuente de partidos no responde) las pantallas y la búsqueda no rompen.
- [ ] Con `/paneladmin` → ⚙️ Config Global → 🔐 Comandos, desactivar o restringir `presentacion`, `cumpleaños` o `favoritos` a otro canal/rol: sus botones, formularios y listas dentro de Mis ajustes dejan de funcionar con el aviso correspondiente sin nombrar los comandos quitados, y en el canal o rol permitido funcionan. `/ayuda`, el aviso de equipos favoritos y los DM apuntan a `/perfil` → ⚙️ Mis ajustes; ningún texto del bot nombra los comandos quitados.

## T-144 Probar en Discord el pase y las invitaciones dentro de `/perfil` (#1073)

- [ ] En tu `/perfil`, el desplegable **Más** trae **🛡️ Pase** y **⚙️ Mis ajustes**; en el perfil de otra persona no sale. Al elegir 🛡️ Pase en un perfil público se abre un mensaje nuevo privado con la pantalla del pase (resumen, niveles, misiones, top, topes e historial con su menú de temporadas pasadas), en Components V2 y sin tocar el mensaje público; pulsarlo dos veces seguidas no rompe nada. `/perfil seccion:pase` entra directo y en privado; `/perfil usuario:otro seccion:pase` avisa de que el pase es solo tuyo; otra persona que pulse un botón `pase_*` antiguo no ve tu pase.
- [ ] Los botones y menús `pase_*` de mensajes antiguos (en embed) siguen funcionando y pasan a V2; pulsar el antiguo `pase_reclamar` dos veces seguidas no cobra nada dos veces (las recompensas se cobran solas al subir de nivel). Con el pase desactivado en `/paneladmin` → 🛡️ Pase, la opción 🛡️ Pase desaparece del desplegable Más en todas las pantallas, `/perfil seccion:pase` muestra que está desactivado y los botones `pase_*` ya publicados también avisan sin datos. Con la clave `pase` desactivada o restringida a otro canal/rol en ⚙️ Config Global → 🔐 Comandos, el pase no se abre y el aviso no nombra `/pase`; en el canal o rol permitido funciona.
- [ ] En `/perfil` → 💰 Economía, el botón **📨 Invitaciones** sale solo en tu propia economía (ni en la de otra persona ni en la economía oculta que ven los demás) y abre la pantalla en privado, también si tu economía está oculta a los demás; desde un mensaje privado del perfil navega en el mismo mensaje y ◀ Economía vuelve. Otra persona que pulse el botón no ve tus invitaciones. Con la clave `invitaciones` desactivada o restringida a otro canal/rol no se abre y el aviso no nombra `/invitaciones`; en el canal o rol permitido funciona.
- [ ] En `/perfil` → ⚙️ Mis ajustes, guardar o borrar la presentación repinta Mis ajustes en privado con el aviso y la presentación nueva; el botón ✏️ Presentación de 👤 Perfil y el modal `presentacion_modal` ya publicados siguen funcionando sin convertir ni sobrescribir el mensaje público. Ya no existen `/pase` ni `/invitaciones` (al volver a registrar los comandos desaparecen de Discord), `/ayuda` y el panel de ACL recogen el sitio nuevo, y ningún texto del bot nombra los comandos quitados.

## T-145 Probar en Discord el ranking XP del mes de `/perfil` (#996)

- [ ] En `/perfil` → 🏆 Rankings, el menú trae **📆 XP del mes** junto a 📅 Esta semana y caben las opciones. Sale el top 10 por la XP ganada cada día del mes en hora de Madrid, con «+N XP»; la cifra de cada uno coincide con la suma de su XP diaria del mes y el pie dice que el mes cuenta desde el día 1. El día 1 empieza de cero y no arrastra la XP del mes anterior.
- [ ] Si participas y no sales en el top, aparece «👤 Tu puesto» con tu puesto y tu XP del mes; mirando el perfil de otra persona, «Tu puesto» es el de quien mira. Quien ya no está en el servidor no sale ni ocupa puesto (sin huecos) y si vuelve reaparece con lo que tenía. Si el historial de XP empezó a mitad de este mes, el título dice «(desde el DD/MM)»; si empezó el día 1 o antes, no. Sin nadie con XP en el mes se ve «Nadie ha ganado XP todavía este mes.»
- [ ] Pulsarlo dos veces seguidas en el desplegable repinta la misma pantalla sin romper ni abrir otro mensaje; cambiar a otro ranking y volver a 📆 XP del mes funciona; en un perfil privado edita el mismo mensaje privado.

## T-146 Probar en Discord ocultar la economía en los rankings de dinero (#997)

- [ ] En `/perfil` → ⚙️ Mis ajustes activa **🙈 Ocultar mi economía**: el texto dice que saca de los rankings de dinero y el botón de 💰 Economía también lo indica. En `/perfil` → 🏆 Rankings, **💰 Riqueza**, **🏦 Patrimonio neto** y **💎 TTCL** dejas de salir ante otra persona y no queda un hueco en la numeración; el «👤 Tu puesto» de los demás tampoco te cuenta. Tu propio «👤 Tu puesto» sale marcado «🙈 oculto para los demás»: en el mensaje público sin cifras y en uno privado (`/perfil privado:sí` o abierto en privado) con cifras. En `/cripto` → 📈 Mercado pasa lo mismo en **👥 Quién tiene más** y **🏆 Quién gana más**; si todos los del ranking ocultan su economía, la lista vacía lo explica. Al desactivar el ajuste vuelves a salir y los puestos vuelven a su sitio; pulsarlo dos veces seguidas no rompe la pantalla.
- [ ] Quien ya tenía la economía oculta antes del cambio sigue sin salir. El premio semanal **💰 El más rico** se sigue llevando y anunciando igual aunque oculte su economía, y el ranking del casino no cambia.

## T-147 Probar en Discord 📌 Pendiente en `/perfil` (#999)

- [ ] En tu `/perfil`, el desplegable **Más** trae **📌 Pendiente** (además de 🛡️ Pase y ⚙️ Mis ajustes); en el perfil de otra persona no sale. Al elegirlo en un perfil público se abre un mensaje nuevo privado sin tocar el público; pulsarlo dos veces seguidas abre dos privados y no rompe nada. `/perfil seccion:pendiente` entra directo en privado; `/perfil usuario:otro seccion:pendiente` avisa en privado de que es solo tuyo y nadie ve el pendiente de otra persona.
- [ ] La pantalla enseña solo 💼 `/trabajar`, 📋 encargos de la semana, 🧩 misiones del pase y 🔥 racha, sin imágenes ni botones para cobrar. Cada línea coincide con lo que dicen `/trabajar`, los encargos y el pase: dice «disponible» o cuándo vuelve (con la hora relativa), marca los encargos completados sin cobrar y las recompensas del pase pendientes, y avisa si la racha aún no cuenta hoy. Con todo en espera (trabajar en cooldown, encargos y misiones hechos, racha ya contada) las cuatro líneas lo dicen sin «disponible».
- [ ] Abrirla (por el menú o con `/perfil seccion:pendiente`) con el trabajo en cooldown no gasta el cooldown, no cobra ni paga saldo, y no crea filas ni avanza encargos, misiones, racha ni recompensas; con un usuario nuevo, sin datos o con datos de semanas o días anteriores sale igual y sin errores.
- [ ] Con el pase desactivado en `/paneladmin` → 🛡️ Pase, la racha desactivada en Niveles, o las claves `pase` y `trabajar` desactivadas o restringidas a otro canal/rol en Config Global → 🔐 Comandos, esas líneas no salen; en el canal o rol permitido sí.

## T-148 Probar en Discord la tarjeta y las cabeceras de `/perfil` (#684)

- [ ] Al abrir `/perfil` (o con el menú contextual «Ver perfil», o desde un botón que abre un mensaje nuevo) sale la tarjeta dibujada con avatar, el apodo del servidor (el mismo que en la cabecera y en el respaldo en texto; si se cambia el apodo, se redibuja), rango (sin emoji; «Sin rango» si no hay), nivel, XP, puesto, vitrina y la gráfica de 30 días; la barra y las barras se llenan una sola vez (GIF sin bucle) y queda en la imagen aprobada. Con 0 XP en esos 30 días o sin historial, en la gráfica se lee «Sin XP estos 30 días» (también en el último fotograma). Debajo están racha, voz, dinero (si se puede ver), próxima recompensa y presentación. Al volver a la pestaña 👤 Perfil o repintar tras una acción sale fija; pulsar dos veces seguidas no duplica adjuntos ni falla. Si se abre el perfil de otra persona se respeta su economía y la vitrina sin los logros de Plex que haya ocultado.
- [ ] El botón **📊 Más detalles** sale en el perfil propio y ajeno y abre su pantalla con XP total, logros, premios semanales (si los hay), ventajas, últimos hitos, evolución de XP de 30 días (total y aviso de pocos días o sin historial) y el evento de XP activo si lo hay; «⏳ A tu ritmo» solo sale en tu perfil. No falta ningún dato de los que antes enseñaba 👤 Perfil.
- [ ] Si falla el dibujo o la subida (se puede ver en el log `PerfilImagen` o provocándolo) sale la pantalla sin imagen con todos los datos en texto (nombre, rango, nivel, XP, puesto, vitrina y evolución) y los botones siguen funcionando. Un avatar que no responde o falla se dibuja con la inicial; un nombre largo, con emojis o raro y un perfil vacío o sin historial no rompen la tarjeta.
- [ ] Todas las pantallas del panel sin dibujo propio llevan la cabecera pequeña con avatar, título y nombre: Vitrina, Rankings, Comparar, Plex, Recompensas, Mis ajustes, Avisos, Cumpleaños, Equipos, Color, Pase, Pendiente, Más detalles, las de Más y las subpantallas de 💰 Economía; 💰 Economía (la principal) no la lleva y los formularios tampoco. Con color de nombre elegido se ve el color en la cabecera. Si la cabecera no cambia entre dos pulsaciones se reutiliza el adjunto; al cambiar de pestaña se sustituye y no queda la imagen anterior. En el log `PerfilImagen` aparecen los tiempos de dibujo y envío y el peso en KB.
- [ ] Los botones y mensajes publicados antes del cambio (embed antiguo y V2) siguen llevando a su pestaña y se convierten en V2 con su cabecera; pulsar dos veces seguidas no rompe nada y `/perfil` responde dentro de los 3 s.

## T-149 Probar en Discord el podio de Rankings y el camino del pase de `/perfil` (#1074)

- [ ] En `/perfil` → 🏆 Rankings, elige cada ranking de una sola lista (📈 Nivel, 🎙️ Voz con sus dos bloques, 💰 Riqueza, 🎰 Casino, 🏅 Logros, 💎 TTCL, ⚽ Apostadores, 🔥 Rachas, 📆 XP del mes, 🏦 Patrimonio neto): sale el podio con los tres primeros y suben 3.º, 2.º y 1.º (GIF sin bucle, que acaba igual que la imagen fija); debajo la lista empieza en el 4.º y la imagen y el texto tienen los mismos nombres y cifras, con el apodo del servidor y sin emojis. Al volver a elegir el mismo ranking no duplica adjuntos; si el dibujo o la subida falla (mira el log `PerfilImagen`) sale la pantalla completa en texto con la cabecera pequeña. 🍿 Plex, ⭐ Valoraciones, 📅 Esta semana y 🗓️ Semanas no llevan podio.
- [ ] Con 🙈 Ocultar mi economía activo en ⚙️ Mis ajustes, en 💰 Riqueza, 🏦 Patrimonio neto y 💎 TTCL no sales ni en el podio ni en el texto y no queda hueco; el podio enseña a las mismas personas que la lista. Al desactivarlo vuelves a salir. Con menos de tres personas (por ejemplo dos), sin datos o con un nombre muy largo o con emojis, el podio y el texto se ven bien.
- [ ] En tu `/perfil` → **Más** → 🛡️ Pase (o `/perfil seccion:pase`) el resumen enseña el camino del pase con diez niveles: cobrados en dorado, el actual con aro blanco y los demás por alcanzar; al entrar avanza una sola vez hasta tu nivel y queda fijo (por encima del nivel 10 enseña el bloque 11-20). Sin XP se ve el nivel 1 y 0 / 280 XP del pase sin romper. 🏆 Top del pase lleva el mismo podio con el nivel de cada uno y el texto empieza en el 4.º; pulsar dos veces seguidas las vistas o los rankings no rompe nada.

## T-150 Probar en Discord logros, economía y movimientos dibujados (#1075)

- [ ] En `/perfil` → 💰 Economía sale un **gráfico dibujado** como única imagen de la pestaña, con el apodo del servidor dentro y el donut de banco, efectivo, negocios (lo pagado) y cripto valorada, con el total en el centro. Las cifras del gráfico coinciden con el texto (Efectivo, Banco, Total, 🏦 Patrimonio neto, Cartera cripto) y no pinta emojis; al mirar el perfil de otra persona dice «SU PATRIMONIO» («TU PATRIMONIO» en el tuyo) y no reutiliza el adjunto de la propia; con la cuenta a 0 o con valores negativos no rompe. Pulsar dos veces seguidas no duplica adjuntos; si falla el dibujo o la subida (log `PerfilImagen`) sale la pantalla completa en texto, sin imagen.
- [ ] En `/perfil` → 🏅 Logros, la página enseña sus **medallas dibujadas** (3×2): las conseguidas con visto dorado y las pendientes con su aro y porcentaje, y «?» si son secretas. El contador «X de Y» coincide con el campo Completados; al cambiar de página, filtro o búsqueda se redibuja y conserva el título del filtro. Los logros secretos sin conseguir y los de Plex que otra persona oculta no se revelan ni en la imagen ni en el texto; con nombres largos o emojis no se rompe. Sin resultados queda la cabecera pequeña; si falla el dibujo o la subida sale la lista completa en texto con la cabecera.
- [ ] En `/perfil` → 💰 Economía → 📜 Movimientos sale la **línea dibujada de tu dinero en los últimos 30 días** con el cambio neto y las fechas, con las mismas cifras que el texto; con pocos días de historial el texto y la imagen dicen «desde el DD/MM» y con patrimonio a 0 o negativo el gráfico no se rompe. Al mirar a otra persona dice «SU DINERO · 30 DÍAS» y «Su dinero» en el texto («TU DINERO · 30 DÍAS» en el tuyo), también sin historial, sin compartir adjunto con la propia. Sin historial queda la cabecera; con la economía oculta no se dibuja la línea ni se ve nada del dinero ajeno; al cambiar de filtro o página se mantiene el título y al repetir se reutiliza el adjunto. Si falla el dibujo o la subida sale la pantalla en texto con la cabecera.
- [ ] Las tres imágenes son estáticas (sin GIF, la maqueta no las anima), usan el apodo del servidor en lo que pinta nombres y reutilizan el adjunto si no cambian; en el log `PerfilImagen` se ven los ms de dibujo y envío y los KB.

## T-151 Probar en Discord recompensas, comparación, Plex y vitrina dibujados (#1077)

- [ ] En `/perfil` → 🎭 Recompensas sale la **escalera de rangos** del servidor con los títulos de sus niveles, el nivel dentro de cada barra, el nombre debajo y tu avatar sobre el rango en el que estás; los rangos futuros salen atenuados y el texto «🪜 Rangos de nivel» marca el mismo rango actual. Al mirar el perfil de otra persona dice «SU CAMINO DE RANGOS» y «Su rango actual» y no reutiliza el adjunto de la propia. Con muchos rangos se leen todos (en dos filas si hace falta), con uno o ninguno no rompe y un nombre con emojis no los pinta. Pulsar dos veces seguidas no duplica adjuntos; si falla el dibujo o la subida (log `PerfilImagen`) sale el texto con los rangos y los botones siguen igual.
- [ ] En `/perfil → ⚖️ Comparar con otra persona` y con `/perfil con:@otra`, la imagen enseña a las dos personas con sus avatares y apodos y las barras de **Nivel, XP del mes, Logros, Racha y Horas en voz** con las mismas cifras que el texto (que ahora incluye «📆 XP del mes»). Con la economía o los logros de Plex de una persona ocultos, ni la imagen ni su descripción enseñan esos datos (el texto sigue diciendo «🙈 Oculto»); sin avatar, con nombres largos o cifras a cero no rompe. Si falla el dibujo o la subida sale la comparación completa en texto.
- [ ] En `/perfil` → 🍿 Plex, con la cuenta vinculada y sin ocultar, sale el **resumen dibujado** con horas, películas y series y la barra de idiomas con su leyenda; en el perfil de otra persona dice «SU PLEX» con su apodo y no comparte adjunto con el tuyo. Sin idiomas lo dice; sin Plex vinculado o con los logros de Plex ocultos a quien mira no se dibuja nada y sale el texto de siempre. El botón 🏅 Logros de Plex y los botones antiguos siguen funcionando.
- [ ] En tu `/perfil` → 🏅 Logros → ⭐ Mi vitrina sale la **vista previa** con tu avatar, tu apodo del servidor con el color de nombre elegido, «Color de nombre: …» y «Vitrina: …» con lo elegido (o «Vitrina: vacía»). **Elegir en el menú no guarda**: repinta con la selección marcada como «sin guardar» y salen **✅ Guardar** y **Cancelar**; sin cambios pendientes no salen esos botones. Cancelar vuelve a lo guardado sin cambiar nada; Guardar guarda (y pulsarlo dos veces no rompe nada); 🧹 Vaciar sigue vaciando al momento; otra persona no puede usar el menú, Guardar ni Cancelar; la página y la búsqueda se respetan y la selección pendiente sobrevive a un reinicio (viaja en el customId) y se recupera desde el menú ya publicado. Con nombres largos o sin avatar no rompe; si falla el dibujo o la subida queda el texto de la vitrina con su desplegable, y pulsar dos veces seguidas no duplica adjuntos.
- [ ] Las cuatro imágenes son estáticas (sin GIF), llevan descripción de texto alternativo y en el log `PerfilImagen` se ven los ms de dibujo y envío y los KB; las pantallas propias, ajenas y los casos límite están en las muestras `/var/tmp/dev/muestras-1077/`.

## T-152 Probar en Discord la tarjeta según el rango (#692)

- [ ] En `/perfil`, la tarjeta grande cambia de degradado, patrón, marco y anillo del avatar según el rango de nivel (Bronce, Hierro, Plata, Oro, Platino, Diamante, Master, Grandmaster, Perro y Mamut), con el acento también en el rango, la barra, «NIVEL», la vitrina y la gráfica; nombre y nivel van en blanco y todo el texto, también los textos secundarios de Plata, Oro y Platino, se lee bien. Sin rango o con un título propio que no sea de la serie se ve el estilo de serie gris; los rayos del Oro salen centrados en el avatar y cubren todo el alto. La animación al abrir lleva el mismo estilo, se mueve una sola vez (GIF sin bucle, no sale fija por el patrón) y el log `PerfilImagen` enseña el dibujo y el envío en ms y KB.
- [ ] En `/perfil` → ⚙️ Mis ajustes salen el botón **🖼️ Tarjeta** y la línea del resumen con el estilo actual. El menú es privado (en el mismo mensaje privado, o en uno nuevo si venía de un mensaje público) y ofrece **Automática** y solo los rangos anteriores del servidor ya alcanzados y con diseño; si no hay rangos anteriores (servidor sin títulos, con uno solo, rango propio sin diseño o persona sin fila de XP) explica por qué en vez de un menú vacío y no falla. Elegir dibuja la vista previa de la tarjeta grande real con ese estilo (aunque falle el dibujo o la subida se puede confirmar sin imagen) y salen ✅ Confirmar / ↩️ Cancelar; elegir no guarda hasta Confirmar, Cancelar no cambia nada, Confirmar dos veces seguidas no duplica ni falla y Automática borra la elección. Otra persona no puede usar el menú, la vista previa, Confirmar ni Cancelar.
- [ ] El texto del rango bajo el nombre sigue siendo tu rango real y la elección solo cambia colores y patrón; los demás ven tu tarjeta con tu elección y tu apodo del servidor. Al cambiar de estilo o de rango la tarjeta se redibuja (no reutiliza el adjunto viejo). Si bajas de nivel o el admin cambia los títulos y el rango elegido deja de estar alcanzado, se ve la automática; un menú antiguo con un rango que ya no está alcanzado se rechaza al elegir y al confirmar, sin cambiar la elección guardada. Con títulos propios del servidor (alguno desconocido), con uno solo o con ninguno la tarjeta y los ajustes no rompen.

## T-153 Probar en Discord los récords personales de `/perfil` (#995)

- [ ] En `/perfil` → 👤 Perfil aparece el botón **📊 Récords**. Pulsarlo enseña la imagen con título RÉCORDS y los tres bloques MEJOR DÍA (XP · fecha), MÁS VOZ (horas · fecha) y MEJOR RACHA (días · fecha) con tu apodo del servidor; si una marca no tiene fecha (racha antigua) sale sin fecha, sin inventar ninguna. Si falla el dibujo o la subida sale la pantalla en texto con los mismos datos, y pulsar dos veces seguidas reutiliza el adjunto sin duplicarlo.
- [ ] En el perfil de otra persona el botón también está y se abre su pantalla, con «Su/Sus» donde toque y su apodo del servidor (nombres largos o con emojis no rompen); no lo puede usar quien no abrió el panel. Sin ningún dato dice que todavía no hay récords; si el historial es parcial avisa desde cuándo cuentan (por fuente si las fechas no coinciden).
- [ ] Tras desplegar (migración 121), los récords rellenados con el historial existente se ven; al batir un día de XP o de voz o una racha se sustituye la marca (si igual o peor no cambia) y dejar pasar los días / limpiar los antiguos no lo pierde; cortar y retomar una sesión de voz tampoco. Al batir un récord no llega ningún aviso.

## T-154 Probar en Discord comparar logros en `/perfil` (#994)

- [ ] En `/perfil` → ⚖️ Comparar (o `/perfil con:@otra`) aparece el botón **🏅 Logros que no comparten**; al pulsarlo se abre la pantalla con la cabecera pequeña y dos listas (**Solo tiene A** y **Solo tiene B**) con 5 logros por página y ◀ ▶; cambiar de lista vuelve a la página 1 y **⚖️ Volver a la comparación** regresa a la comparación. Las listas coinciden con 🏅 Logros de cada persona (mismo criterio de conseguido y categorías desactivadas).
- [ ] Si eres una de las dos personas, en la lista de lo que solo tiene la otra cada logro lleva **⏳ Tu progreso**; si no eres ninguna de las dos, no sale tu progreso y lo avisa. Si no hay diferencias, lo dice; comparar a alguien consigo mismo o con una persona sin datos no rompe. No salen logros de Plex ocultos ni secretos que quien mira no tenga (ni su nombre, descripción ni recuento). Pulsar dos veces seguidas no falla, un botón viejo o una página fuera de rango cae en una válida y otra persona no puede pulsarlos.
- [ ] Listas largas con nombres largos no pasan de 40 componentes ni 4.000 caracteres; las muestras están en `/var/tmp/dev/muestras-994/`.

## T-155 Probar en Discord las flechas de los rankings de `/perfil` (#694)

- [ ] En `/perfil` → 🏆 Rankings, cada puesto visible (podio y lista desde el 4.º, también «👤 Tu puesto») lleva **▲N**, **▼N**, **=** o **🆕** con lo que ha subido o bajado desde la semana anterior; no llevan flechas 🍿 Plex, ⭐ Valoraciones, 📅 Esta semana ni 🗓️ Semanas, y 🎙️ Voz las lleva en sus dos bloques. El podio las dibuja (triángulo, «=» o NUEVO, sin emojis) y el texto de respaldo dice lo mismo; si cambian los cambios, el adjunto y el GIF se redibujan.
- [ ] La primera semana (sin foto anterior) no hay flechas; 📆 XP del mes y 🎙️ Voz del mes no llevan flechas la primera semana del mes. Los empates mantienen el orden entre la foto y la pantalla, también en «Tu puesto», y una semana sin foto no inventa cambios.
- [ ] Tras el lunes a las 10:00 (hora de Madrid) hay una sola foto por semana aunque el bot se reinicie; si se arranca más tarde esa semana se toma igual y no bloquea al bot ni pide miembros uno a uno. Quien entra sale con 🆕; quien se va u oculta su economía después de la foto no aparece; con la economía oculta no se delatan puestos ajenos y el propio puesto sale marcado como oculto; con 0, 1 o 2 personas y en páginas no rompe. Muestras en `/var/tmp/dev/muestras-694/`.

## T-156 Probar en Discord que los canales ignorados no suman voz (#1095)

- [ ] En un canal de voz normal con gente dentro, anota sus horas en `/perfil` → 🎙️ Voz y en 🏆 Rankings → 🎙️ Voz; añade ese canal a los canales ignorados (o ponle multiplicador ×0) en `/paneladmin` y espera un tick o mueve a alguien: mientras está ignorado, los segundos de voz de la gente no suben ni en el total ni en el del mes. Quítalo de ignorados (o súbele el multiplicador) con la misma gente dentro y vuelve a contar en el siguiente tick. Pasar de un canal normal a uno ignorado solo abona el tramo del normal, y salir de un ignorado no suma nada.

## T-157 Probar en Discord `/perfil` sin voz registrada (#1096)

- [ ] En un servidor donde nadie haya estado todavía en un canal de voz (sin filas en `xp_voz_diaria`), el campo 🎙️ Voz de `/perfil` dice «0,0 h · 0,0 h este mes» sin «(desde el DD/MM)», tanto en tu perfil como al abrir el de otra persona; tampoco aparece «desde el» en ⚖️ Comparar ni en 🏆 Rankings → 🎙️ Voz.
- [ ] En un servidor con voz registrada desde mitad de mes, «(desde el DD/MM)» sigue saliendo en 👤 Perfil (propio y ajeno), ⚖️ Comparar y 🏆 Rankings → 🎙️ Voz; si el registro empieza el día 1 o antes, no sale. En 📆 XP del mes sigue saliendo si el historial de XP empieza a mitad de mes.


## T-158 Probar en Discord economía por secciones y donut animado (#1257)

- [ ] En `/perfil` → 💰 Economía sale la portada con el donut del patrimonio, el aviso de la última acción si lo hay, **🗂️ Secciones** y las cinco filas (💸 Mover y guardar, 🎯 Retos y ajustes, 🛡️ Seguridad y ahorro, 📈 Evolución y patrimonio, 🧾 Fuera del gráfico), el préstamo del Duende con **🧙 Devolver** si lo hay, y las pestañas y **Más**. Al entrar el anillo se llena y las cifras suben una sola vez (GIF sin bucle) y al terminar se lee como la imagen fija; si se tarda más de 2 s o falla, sale fija. Al abrir o cerrar secciones, tras una acción y al volver de otra pantalla, la imagen sale fija.
- [ ] Cada **Abrir ▸** abre su sección en el mismo mensaje con **◀ Secciones**, las filas de acciones o datos, el préstamo fijo si lo hay y las pestañas; **◀ Secciones** vuelve a la portada. Tras Ingresar, Sacar, Transferir, Ocultar/Enseñar o Devolver el préstamo se repinta **la sección donde estabas**, no la portada; y el **◀ Economía** de Negocios, Encargos e Invitaciones vuelve a Retos, el de Límite, Seguro y Depósito a Seguridad y el de Movimientos (propios y ajenos) a Evolución. Pulsar dos veces seguidas una sección no duplica adjuntos ni cambia el resultado.
- [ ] Las acciones siguen funcionando (Ingresar, Sacar, Transferir, Encargos, Invitaciones en privado, Negocios, Límite de pérdidas, Seguro antirrobo, Depósito, Ocultar/Enseñar, Movimientos, ℹ️ privado con la explicación de efectivo, banco y dinero negro) y los datos de siempre están: efectivo, banco, total y patrimonio neto (sin imagen, en texto; con imagen no se repiten), dinero negro, casino, objetos, cartera cripto, patrimonio, próximo cobro y últimos 30 días. Lo vacío no se enseña (dinero negro, cartera, próximo cobro y 30 días).
- [ ] Al mirar la economía de otra persona solo salen **Evolución y patrimonio** (con Movimientos) y **Fuera del gráfico**, sin acciones ni Más; un `customId` manipulado no abre secciones de acciones ni enseña datos ajenos. Con su economía oculta se ve el aviso de siempre sin cifras ni secciones. Los botones de mensajes antiguos, los `◀ Economía` de encargos/límite/negocios/seguro/depósito y las pestañas siguen funcionando.

## T-159 Probar en Discord la ficha por secciones y el barrido de luz (#1148)

- [ ] Al abrir `/perfil` (y con el menú contextual «Ver perfil» o desde un mensaje nuevo privado) sale la portada corta: tarjeta, aviso de la última acción si lo hay, **🗂️ Secciones**, **📈 Progreso** (🎯 próxima recompensa con rol y niveles que faltan; 🎙️ horas en voz y 🔥 racha si la hay) y **🙋 Sobre mí** (💬 presentación recortada a una línea y 💵 efectivo y 🏦 banco si se puede ver), con **Abrir ▸**, pestañas y **Más** (solo en tu perfil). La tarjeta hace una sola vez el barrido de luz diagonal (~1,5 s en fotogramas de 60 ms + 1,3 s quieta; GIF sin bucle de 700 px, último fotograma igual a la fija, con el reflejo y la paleta del color de cada rango), y al abrir o cerrar secciones, al volver a la pestaña o al repintar sale fija; si la animación tarda más de 2 s o falla sale la fija. Un mensaje antiguo con la animación anterior no reutiliza su GIF ni su adjunto.
- [ ] Cada **Abrir ▸** abre su sección en el mismo mensaje con la tarjeta fija, el aviso, la cabecera y **◀ Secciones**: **📈 Progreso** con 🎯 Próxima recompensa (rol, niveles que faltan y descripción) y **🎭 Rangos**, 🎙️ Voz (total, mes con «(desde el DD/MM)» si toca y racha) y **📊 Récords**, **📊 Más detalles** y **⚖️ Comparar**; **🙋 Sobre mí** con la presentación entera y **✏️ Editar** (solo propia), **💵 Efectivo**, **🏦 Banco**, **🏆 Premios semanales** si los hay, **💰 Economía** con **💰 Ver** y **🍿 Plex** si está vinculado y no oculto. Lo vacío no se enseña (ni «Sin racha activa» ni «Sin recompensa siguiente»), pero sin próxima recompensa queda 🎭 Rangos y, sin presentación en tu perfil, queda «Sin presentación» con **✏️ Editar**. **◀ Secciones** vuelve a la portada; pulsar dos veces seguidas una sección no duplica adjuntos ni falla, y **💰 Ver** y la pestaña **💰 Economía** no chocan.
- [ ] Las subpantallas abiertas desde una sección vuelven a esa sección con **◀ Progreso** o **◀ Sobre mí** (Rangos, Récords, Más detalles, Comparar y su elegir, Plex), también en privado; tras **✏️ Editar** y guardar/borrar la presentación se repinta **Sobre mí** (no la portada) con el aviso, mientras que el botón y el modal antiguos de mensajes ya publicados siguen contestando en privado sin tocar el mensaje. Los botones de mensajes antiguos (`perfil_recompensas_*`, `perfil_records_*`, `perfil_masdetalles_*`, `perfil_comparar_*`, `perfil_plex_*`, pestañas y botones de `/nivel` y `/logros`) siguen funcionando.
- [ ] En el perfil de otra persona no hay **✏️** ni **Más**; si oculta su economía no se ve dinero, premios semanales ni **💰 Ver** (ni nada que lo delate), tampoco con un `customId` manipulado; Plex solo si está vinculado y no oculto. Sin imagen (provocando un fallo en el log `PerfilImagen`) se sigue viendo todo el dato en texto y los botones siguen funcionando. Muestras en `/var/tmp/dev/muestras-1148/` (`01-perfil-propio`, `01c` y `01d` las secciones propias, `02` y `01e`/`01f` ajenas, `02b`/`02d`/`02e` sin presentación, racha ni premios, `02c` economía oculta, `animacion-tarjeta.gif`, `animacion-tarjeta-platino.gif`, `animacion-tarjeta-oro.gif` y sus `-final.png`).

## T-160 Probar en Discord Logros, Logros de Plex, Vitrina y Comparar logros (#1258)

- [ ] En `/perfil` → 🏅 Logros, la imagen de medallas va arriba y debajo sale `Cobrados N · Página x/y`; cada logro es una fila con su **nombre en negrita**, descripción, categoría, rareza (`solo el X %` o `nadie lo tiene todavía`) y, si toca, `📼 importación X %` y la fecha en 🕒 Últimos conseguidos; no hay barras ASCII ni «Completados». Luego el desplegable **Qué logros ver**, `◀ ▶ 👁️ Ver secretos · 🔢 Ir a página · 🍿 Ocultar mis logros de Plex · ℹ️`, las pestañas y **Más**. Al pulsar ℹ️ se abre en privado la explicación. Pulsar dos veces seguidas no falla ni duplica adjuntos; otra persona no puede pulsar los botones.
- [ ] Con 🍿 Plex elegido sale el bloque `### 🍿 Plex por dificultad` (Fácil, Normal y Gordo del Plex con cuántos tienes de los que hay), el desplegable **Qué logros de Plex ver** y las filas con su dificultad (`plex · Fácil`). Al ver el perfil de otra persona con sus logros de Plex ocultos no sale nada de Plex (ni filas, ni bloque, ni nombres en el desplegable). Los secretos sin conseguir no aparecen ni en texto ni en imagen ni en el desplegable; **👁️ Ver secretos** y **🍿 Ocultar/Enseñar** siguen funcionando. Sin imagen (si falla el dibujo) salen `Completados N/M (P %)` y el estado y el progreso de cada logro en texto.
- [ ] En **⭐ Mi vitrina** (desde el menú de Logros): vista previa dibujada arriba, `Página x/y · N logros`, desplegable «Elige hasta 3 logros», `◀ ▶ 🔎 Buscar · 🧹 Vaciar` y `👤 Perfil · ℹ️`; no se repiten en texto los nombres de la vista previa (sin imagen sí salen). Al marcar logros aparece **⏳ Cambios sin guardar** con **✅ Guardar** y **Cancelar**; sin cambios no salen esos botones; la vitrina vacía con logros, la vacía sin logros y la última página se comportan como antes. El ℹ️ explica en privado y los botones antiguos siguen funcionando.
- [ ] En ⚖️ Comparar → 🏅 Logros que no comparten: `### Solo tiene X (N)`, página, filas con título `nombre · categoría`, descripción y **⏳ Tu progreso** en porcentaje en pequeño si miras desde una de las dos personas; «Respeta lo que cada persona haya ocultado», los dos botones «Solo tiene…», `◀ ▶` y `⚖️ Volver a la comparación`; sin diferencias sale una línea y el botón de volver. Abierto desde 👤 Perfil → 📈 Progreso → ⚖️ Comparar, los botones conservan `_sec_progreso` y «Volver a la comparación» vuelve a Progreso.
- [ ] El peor caso (nombres y descripciones más largos del catálogo, incluidos los de Plex, con el bloque de dificultad) no pasa de 40 componentes ni de 4.000 caracteres y no pierde los nombres ni las descripciones; sin `customId` repetidos, y los botones de mensajes antiguos siguen funcionando. Muestras en `/var/tmp/dev/muestras-1258/` (`08-logros`, `08b-logros-sin-imagen`, `09-logros-plex`, `10-logros-secretos`, `11-logros-aviso`, `12-vitrina`, `12b-vitrina-sin-imagen`, `12c-vitrina-vacia-con-logros`, `61-vitrina-vacia`, `64-vitrina-sin-guardar`, `65-vitrina-sin-guardar-vacia`, `73` a `78-comparar-logros-*`).

## T-161 Probar en Discord Rankings por bloques (#1259)

- [ ] En `/perfil` → 🏆 Rankings, los rankings con podio (📈 Nivel, 🎙️ Voz, 💰 Riqueza, 🎰 Casino, 🏅 Logros, 💎 TTCL, ⚽ Apostadores, 🔥 Rachas, 📆 XP del mes y 🏦 Patrimonio neto) dejan la imagen del podio arriba y debajo una fila por persona del 4.º al 10.º con su cifra, la flecha y el detalle en una segunda línea pequeña (`LVL` y rango en Nivel, `💵` y `🏦` en Riqueza, etc.); en Nivel sale además `Página 1`, el desplegable **Qué ranking** y `⏮️ ⏭️ ℹ️`. En 🎙️ Voz hay dos bloques con su título y su podio. Pulsar `ℹ️` abre en privado las reglas de ese ranking y otra persona no puede pulsar los botones.
- [ ] 🍿 Plex y ⭐ Valoraciones muestran un título `###` por ranking, separados, y «Nadie todavía.» donde esté vacío sin perder el título. 📅 Esta semana sale en filas con el aviso ⚠️ de canal sin configurar a la vista (o la próxima clasificación si lo hay); 🗓️ Semanas va en un bloque por semana. Sin imagen (si falla el dibujo) el podio sale en texto con los diez puestos y los botones siguen funcionando; pulsar dos veces seguidas no rompe nada y los botones de mensajes antiguos siguen funcionando.
- [ ] Con la economía oculta no sales ni enseñas cifras en texto ni en el podio de 💰 Riqueza, 🏦 Patrimonio neto ni 💎 TTCL; tu propio «👤 Tu puesto» sale marcado «🙈 oculto para los demás» sin cifras en público y con ellas en privado. Vacío, con una o dos personas, sin foto anterior, con Plex/Tautulli caído o sin datos, el peor caso (top 10 con nombres largos, Plex y Valoraciones llenos, semanas) cabe en 40 componentes y 4.000 caracteres sin `customId` repetidos. Muestras en `/var/tmp/dev/muestras-1259/` (`19-ranking-*`, `19a` a `19g`, `56`, `57`, `58`).

## T-162 Probar en Discord el Pase por secciones (#1260)

- [ ] En tu `/perfil` → **Más** → 🛡️ Pase (o `/perfil seccion:pase`) el **Resumen** muestra el camino arriba y debajo `### 🎁 Cobrado` (`N niveles · M 🪙` o «Nada todavía.») y `### 🔥 Racha` separados, sin repetir el nivel ni la próxima recompensa que pinta el camino. Las seis vistas siguen en sus botones, más **ℹ️** al lado de Historial; al pulsarlo se abre en privado la frase de pie (y en Topes, también la del tope diario), se puede pulsar dos veces y no cambia el mensaje. Sin imagen (si falla el dibujo) el Resumen y el Top salen completos en texto con la cabecera pequeña.
- [ ] **📜 Niveles** tiene `### Niveles 1–10` y `### Niveles 11–20` con una línea por nivel (✅ cobrado, 🎁 alcanzado, 🔒 por alcanzar), monedas y el objeto si lo hay; **🧩 Misiones** tiene `### 🧩 Hoy` con el progreso de las tres y `### 🏆 Día perfecto` con la racha; **📊 Topes** tiene `### 📊 Topes de hoy` con una línea por fuente (`🟢`/`🔴`, usado/tope y lo que queda); **🏆 Top** deja el podio en la imagen y `### 📜 Resto del top` desde el 4.º (sin podio o sin imagen salen los diez puestos y tu puesto si no estás entre los 10); **🕰️ Historial** muestra participantes, recompensas cobradas y top de la temporada con el desplegable **Otra temporada** (y sin temporadas pasadas dice que todavía no ha acabado ninguna).
- [ ] Ver el pase no cobra ni consume nada; con el pase desactivado avisa sin datos ni botones. Los botones `pase_*` de mensajes antiguos siguen funcionando (y `pase_reclamar` dos veces no cobra), los `customId` no se repiten, y el peor caso (20 niveles con objetos de nombre largo, top lleno, 25 temporadas) cabe en 40 componentes y 4.000 caracteres. Muestras en `/var/tmp/dev/muestras-1260/` (`42-pase-resumen`, `42b-pase-sin-datos`, `42c-pase-resumen-sin-imagen`, `42d-pase-ultimo-nivel`, `42e-pase-desactivado`, `43-pase-niveles`, `44-pase-misiones`, `45-pase-top`, `45b-pase-top-sin-datos`, `45c-pase-top-sin-imagen`, `46-pase-topes`, `47-pase-historial`, `47b-pase-historial-sin-temporadas`).

## T-163 Probar en Discord el menú Más en filas (#1261)

- [ ] En `/perfil` → **Más** → ⚙️ Mis ajustes sale la portada con **🗂️ Secciones** («Elige qué ajuste quieres cambiar.») y dos filas con **Abrir ▸**: **🔔 Avisos y privacidad** (los cuatro interruptores en su desplegable, **🔔 Avisos por DM** con su resumen y **⭐ Privacidad de reseñas de Plex**) y **🎨 Perfil y lo personal** (Color de nombre, Tarjeta, Presentación, Cumpleaños y Equipos favoritos, cada uno con su valor actual y su botón). La portada no repite las etiquetas del desplegable. **◀ Secciones** vuelve a la portada; el desplegable de interruptores cambia su estado y sigue en **🔔 Avisos y privacidad**; pulsar dos veces seguidas una sección no falla y otra persona no puede abrir tus ajustes ni los de otra cuenta. Los botones `perfil_ajustes_*` antiguos siguen abriendo la portada.
- [ ] **🔔 Avisos por DM** muestra `🔔 N de 31 encendidos` y una línea por cada uno de los 31 avisos con su estado (🟢/⚪) y su nombre, sin el detalle; el detalle está en la descripción de las opciones de los dos desplegables. Se pueden apagar y encender los 31 y el contador cambia. Con **🌙 No molestar** activado se avisa en el texto y el botón cambia; `⚙️ Mis ajustes` vuelve a **🔔 Avisos y privacidad**; `ℹ️` abre en privado la explicación (también dos veces) y otra persona no puede pulsarlo. Los `avisos_sel`, `avisos_nm` y `avisos_t_*` de mensajes antiguos siguen funcionando.
- [ ] **📌 Pendiente** muestra un bloque por cosa (`🎁 Completado sin cobrar` si lo hay, `💼 /trabajar`, `📋 Encargos de la semana`, `🧩 Misiones del pase` y `🔥 Racha`), y al final «Solo informa: abrir esto no cobra ni consume nada.»; sin datos o con lo desactivado no rompe y sigue sin botones de cobrar.
- [ ] **⭐ Equipos favoritos** separa `⭐ Tus equipos` y `📅 Próximos partidos`, con el desplegable para dejar de seguir y `➕ Seguir equipo · ⚙️ Mis ajustes · ℹ️` (privado); la búsqueda tiene su desplegable de resultados, `🔎 Buscar otro · ⚙️ Equipos favoritos · ℹ️` y sin resultados lo dice. **🎂 Cumpleaños** separa tu fecha y los próximos cinco del servidor, con `📝 Cambiar · 🗑️ Borrar · ℹ️ · ⚙️ Mis ajustes`; desde ellos y desde la presentación y la tarjeta, `⚙️ Mis ajustes` vuelve a **🎨 Perfil y lo personal** y al guardar o borrar se repinta esa sección. **🎨 Color** y **🖼️ Tarjeta** dejan una línea y el desplegable; en las vistas previas quedan `✅ Confirmar · ↩️ Cancelar` y el ℹ️ de la tarjeta explica en privado. Los ids antiguos sin sufijo siguen funcionando.
- [ ] El peor caso (31 avisos, 10 equipos y 6 partidos con nombres largos, 25 resultados de búsqueda, cumpleaños con ids largos, presentación de 150 caracteres y ajustes con aviso) cabe en 40 componentes y 4.000 caracteres sin `customId` repetidos. Muestras en `/var/tmp/dev/muestras-1261/` (`30-mis-ajustes`, `30b-mis-ajustes-aviso`, `30c-mis-ajustes-avisos`, `30d-mis-ajustes-personal`, `30e-mis-ajustes-personal-vacio`, `31-avisos-dm`, `31b-avisos-dm-no-molestar`, `28-color`, `29-color-sin-nivel`, `32-color-vista-previa`, `33-color-vista-previa-sin-imagen`, `35-cumpleanos`, `36-cumpleanos-sin-fecha`, `38-equipos`, `39-equipos-sin-equipos`, `40-equipos-resultados`, `41-equipos-sin-resultados`, `49` a `52-pendiente-*`, `66-tarjeta-menu`, `67-tarjeta-vista-previa`, `68-tarjeta-sin-anteriores`).

## T-164 Probar en Discord las subpantallas del perfil (#1262)

- [ ] En `/perfil` → 👤 Perfil → 📈 Progreso → **📊 Más detalles** sale una portada con **🗂️ Secciones** («Elige qué parte quieres ver.») y tres filas con **Abrir ▸**: **📈 Progreso** (✨ XP total, 🏅 logros, 🏆 premios semanales si los hay y 📈 XP de últimos 30 días), **🎁 Ventajas** (las activas y las del siguiente nivel en bloques separados) y **🕒 Hitos y ritmo** (últimos hitos, ⏳ a tu ritmo solo en tu perfil y el evento ⚡ de XP si está activo). Cada sección lleva **◀ Secciones**; desde una sección abierta, **◀ Secciones** vuelve a la portada y **◀ Progreso** vuelve a la ficha en Progreso; pulsar dos veces seguidas no falla y otra persona no puede pulsar tus botones. El botón antiguo y el perfil ajeno (sin «a tu ritmo» ni premios si oculta la economía) se comportan igual.
- [ ] **📊 Récords** enseña la imagen con **ℹ️** (explicación privada, también dos veces), pestañas y **Más**, sin repetir las cifras en texto; si no hay datos sale el mensaje de vacío y si falla el dibujo o la subida sale el texto completo con los récords. **🎭 Recompensas** enseña la escalera arriba y `### 🔑 Roles y permisos` (o «Sin recompensas · No hay roles configurados aún.»), sin repetir «🪜 Rangos de nivel» en texto; sin imagen sale la escalera y los campos completos. **🍿 Plex** enseña la cuenta, `### 📺 Series y logros`, `### 🔥 Récords` y `### 🎯 Te falta poco` separados, con el detalle de VOSE y sin subtítulos en letra pequeña y sin repetir lo visto ni los porcentajes de idioma; oculto o sin vínculo, una línea; sin imagen sale el texto completo. **⚖️ Comparar** enseña un bloque por persona con rango y puesto, XP total y lo que falta, voz del mes, economía y Plex (los ocultos, «🙈 Oculto»; sin cuenta, «Sin cuenta vinculada»), sin repetir Nivel, XP del mes, logros, racha ni voz total; sin imagen sale el texto completo. Los botones de Comparar y Logros que no comparten conservan `_sec_progreso`.
- [ ] El peor caso (nombres e ids largos, muchas ventajas, hitos, roles, logros y Plex con muchas series e idiomas) cabe en 40 componentes y 4.000 caracteres sin `customId` repetidos. Muestras en `/var/tmp/dev/muestras-1262/` (`13`, `13b`, `14`, `15`, `15b`, `16`, `17`, `18`, `18b`, `53` a `53g`, `54`, `59`, `59b`, `60`, `60b`, `62`, `63`, `69`, `69b`, `70` a `72`).

## T-165 Probar en Discord las subpantallas de Economía (#1263)

- [ ] En `/perfil` → 💰 Economía → 📈 Evolución y patrimonio → **📜 Movimientos** salen la gráfica arriba, `Página 1 de N · M movimientos`, la lista, los desplegables de tipo y `◀ ▶ ◀ Economía · 📤 Exportar`; lo que pinta la gráfica (cambio neto y fechas) no se repite en texto, pero sin imagen sí sale. Paginar y filtrar conserva la vuelta a **Evolución y patrimonio**; al mirar los movimientos de otra persona no sale **📤 Exportar**, y si oculta su economía no se ve nada de su dinero.
- [ ] **🏪 Negocios** separa `### 🏪 Tus negocios`, `### 📊 Tu dinero` y la capacidad de hoy, con el desplegable de comprar o vender y `🧼 Depositar dinero negro · ◀ Economía · ℹ️` (explicación privada, también dos veces); comprar, mejorar, vender y depositar conservan la vuelta a **Retos y ajustes** y pulsar dos veces la misma opción no cobra dos veces. **🛡️ Seguro antirrobo** enseña estado, prima, límites y dinero gastable con `🔁 Renovar seguro · ◀ Economía · ℹ️`; **📈 Depósito** enseña límites y banco, los tres plazos como botones (sin repetirlos en texto) y `◀ Economía · ℹ️`, el depósito en curso importe, interés, vencimiento y `❌ Cancelar depósito`, y la confirmación mantiene las cantidades a la vista antes de cancelar; **🛡️ Límite de pérdidas** enseña límite, perdido hoy y cambio pendiente con `✏️ Poner o cambiar · 🗑️ Quitar · ◀ Economía · ℹ️`; renovar, confirmar, cancelar, cambiar o quitar dejan la vuelta en **Seguridad y ahorro**. Los botones antiguos y el `ℹ️` privado funcionan igual y otra persona no puede pulsar los tuyos.
- [ ] **📋 Encargos** muestra un bloque por encargo (dificultad, premio, progreso y ✅ cobrado) con `◀ Economía · ℹ️`; **📨 Invitaciones** separa `### 📊 Resumen`, `### 🎁 Recompensa`, `### 👥 Tus últimos invitados` y `### 🏆 Los que más invitan`, con `◀ Economía · ℹ️`, se abre en privado y conserva la vuelta a **Retos y ajustes**. El peor caso (movimientos largos, muchos negocios, encargos, invitados e ids largos) cabe en 40 componentes y 4.000 caracteres sin `customId` repetidos. Muestras en `/var/tmp/dev/muestras-perfil-1076/` (las siete pantallas y `todas.html`).

## T-166 Probar en Discord la tienda en Components V2 (#1312)

- [ ] Abrir `/tienda` (público en el canal) y recorrer 🛒 Catálogo, 🎒 Inventario, 🧾 Mis compras, 🏷️ Mercado, ⭐ Mis deseos, 🎟️ Canjear y 🎁 Gestionar: todas las pantallas se ven en Components V2, con los mismos textos y botones de antes. Paginar, filtrar por categoría y rareza, buscar por nombre, comprar un objeto, usar uno del inventario, regalar, vender a la tienda, poner y comprar en el mercado, retirar una oferta, seguir o dejar de seguir un deseo y canjear un código; ningún botón, desplegable ni formulario da error.
- [ ] Pulsar los botones de un mensaje de la tienda publicado antes del cambio: el mensaje pasa al diseño V2; si Discord no deja editarlo, la pantalla se abre en un mensaje privado. Pulsar dos veces seguidas comprar o una acción no cobra ni entrega dos veces; otra persona no puede usar tus botones.
- [ ] Página llena con nombres largos: no pasa de 40 componentes ni 4.000 caracteres; `💵 Sacar del banco` desde la confirmación repinta la confirmación en V2 con el efectivo nuevo. Muestras del diseño aprobado en `docs/planificacion/diseno/tienda/`.

## T-167 Probar en Discord las subastas en Components V2 (#1313)

- [ ] Abrir `/subastas` (en privado) y recorrer 🔨 Abiertas, 🙋 Mis pujas y 📦 Mis subastas; paginar, abrir una ficha, pulsar 💰 Pujar y ➕ Subastar, elegir un objeto y enviar los formularios de pujar y crear, y cancelar una subasta sin pujas: todas las pantallas se ven en Components V2 con los mismos textos y botones de antes, y los errores (puja mínima, subasta cerrada, objeto que ya no tienes) también salen en V2.
- [ ] Pulsar los botones de un mensaje de subastas abierto antes del cambio: el mensaje pasa al formato V2; si Discord no deja editarlo, la pantalla se abre en un mensaje privado. Pulsar dos veces seguidas pujar, cancelar o crear no cobra ni entrega dos veces; otra persona no puede usar tus botones, desplegables ni formularios.
- [ ] Página llena con nombres y descripciones largos: no pasa de 40 componentes ni 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-subastas-1313/` (lista, mis pujas, mis subastas, vacías, ficha abierta/propia/pujada/con error/cerrada, elegir objeto lleno y vacío, formularios y lista con nombres largos).

## T-168 Probar en Discord los préstamos en Components V2 (#1314)

- [ ] Abrir `/prestamo ver` (en privado) y `/prestamo proponer` con otra persona: la lista, la ficha, el DM de propuesta, los avisos de aceptar, rechazar, cancelar y pagar, el formulario de pagar una parte y los errores salen en Components V2 con los mismos textos y botones de antes; paginar, abrir un préstamo del desplegable y volver funcionan.
- [ ] Pulsar ✅ Aceptar o ❌ Rechazar en un DM de propuesta enviado antes del cambio: funciona; el DM pasa al formato V2 al pulsarlo y, si Discord no deja editarlo, se abre un mensaje nuevo en el DM con la ficha. Pulsar dos veces seguidas aceptar o pagar todo no cobra ni entrega dos veces; otra persona no puede usar tus botones, desplegables ni formularios.
- [ ] Si los DM están cerrados, `/prestamo proponer` crea la propuesta y avisa de que se puede aceptar con `/prestamo ver`; página llena con nombres y avisos largos: no pasa de 40 componentes ni 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-prestamos-1314/` (lista con préstamos, vacía y con aviso; fichas de propuesta, activa, deuda, devuelta y ajena; DM de propuesta; formulario de pagar y lista con nombres largos).

## T-169 Probar en Discord la propuesta de préstamo del Duende en Components V2 (#1315)

- [ ] Pide al Duende por el chat un préstamo (`préstame 500`): la propuesta sale en Components V2 con el mismo texto, la mención a tu persona sin notificar a nadie y los botones ✅ Acepto / ❌ No. Pulsa ✅: el mensaje pasa al resumen del préstamo en V2 y el dinero entra al efectivo una sola vez; pulsa dos veces seguidas y comprueba que no se concede dos veces. Repite con ❌ No: se cierra sin mover dinero. Prueba también una propuesta de piedra, papel o tijera y una apuesta a un partido: comparten los mensajes y también salen en V2.
- [ ] Pulsa ✅ o ❌ en una propuesta publicada antes del cambio: funciona; el mensaje pasa al formato V2 al pulsarse y, si Discord no deja editarlo, la pantalla se abre en un mensaje privado V2. Otra persona que pulse esos botones recibe el rechazo y no mueve dinero; una propuesta caducada o ya aceptada avisa en privado al pulsar y no mueve dinero.
- [ ] La mención a la persona destinataria se ve sin notificar a nadie y con nombres largos no pasa de 40 componentes ni 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-duende-1315/` (propuesta de préstamo, reto de piedra, papel o tijera, apuesta a un partido, rechazada, caducada y préstamo aceptado).

## T-170 Probar en Discord la portada por secciones de la tienda (#1316)

- [ ] Abrir `/tienda` (público en el canal): sale la portada con la cabecera dibujada de la tienda y el nombre del servidor, `🗂️ Secciones`, una fila por sección —🛒 Catálogo, 🎒 Inventario, 🏷️ Mercado, 🧾 Mis compras y ⭐ Mis deseos— con su resumen de una línea y **Abrir ▸**, y `🎟️ Canjear código` abajo; no hay fila de pestañas. Pulsar cada **Abrir ▸**: se abre su pantalla en el mismo mensaje con `◀ Secciones` arriba, que vuelve a la portada; `🎟️ Canjear código` abre su formulario. Pulsar dos veces seguidas una sección o `◀ Secciones` no da error.
- [ ] Pulsar los botones de las pestañas de un mensaje de la tienda publicado antes del cambio: cada uno abre su sección ya con `◀ Secciones` (o en un mensaje privado si Discord no deja editar el antiguo). Otra persona que pulse cualquier botón de la portada o de las secciones recibe el aviso en privado y no cambia el mensaje. Tienda, inventario, compras y deseos vacíos enseñan su resumen sin datos; con nombres y listas largos la portada y las secciones caben en 40 componentes y 4.000 caracteres.
- [ ] Si la cabecera no se puede dibujar (o tarda/falla el envío), la portada sale sin imagen pero con el título y las secciones; al abrirla se responde a Discord antes de dibujar. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-tienda-1316/` (cabecera, portada con y sin imagen, portada sin datos, catálogo, inventario, mercado y deseos abiertos, en PNG y HTML).

## T-171 Probar en Discord el catálogo de la tienda por filas (#1317)

- [ ] Abrir `/tienda` (público en el canal) y 🛒 Catálogo: sale la cabecera dibujada con `PÁGINA 1 DE N` y el resumen de objetos y ofertas, y una fila por objeto con nombre, precio (oferta tachada y rebajada, o precio base si toca), descripción, tipo, rareza, stock y avisos; cada fila tiene su botón **🛒 Comprar** y los agotados **Agotado** desactivado (un admin ve también `[#id]`). Se mantienen los menús de categoría y rareza, **🔍 Buscar**, las páginas **◀ / ▶** y **⭐ Mis deseos**. Con filtros y en otra página, pulsar **🛒 Comprar** abre la confirmación de ese objeto y **Cancelar** vuelve al catálogo con el filtro puesto. Pulsar dos veces **🛒 Comprar** no cobra ni entrega nada; si el objeto se agota o se borra entre pintar y pulsar, avisa sin abrir la compra ni cobrar.
- [ ] Con el catálogo vacío o filtrado sin resultados sale el aviso y se pueden cambiar los filtros o quitar la búsqueda. Pulsar los botones de un mensaje del catálogo publicado antes del cambio (Comprar, páginas, **◀ Secciones**) funciona y convierte el mensaje; otra persona no puede pulsar los botones ni desplegables del catálogo. Al abrir el catálogo desde la portada se responde antes de dibujar, la cabecera de la portada no se queda colgada ni duplicada, se reutiliza el adjunto del catálogo si no cambia y, si el dibujo falla, sale sin imagen con la página en texto. Página llena con nombres y descripciones largos: cabe en 40 componentes y 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-tienda-1317/` (catálogo lleno con oferta y agotado, filtrado sin resultados, sin imagen y vacío, en PNG y HTML).

## T-172 Probar en Discord el inventario de la tienda por filas (#1318)

- [ ] Abrir `/tienda` (público en el canal) y 🎒 Inventario: sale la cabecera dibujada con cuántos objetos tienes y cuántos se pueden usar, y una fila por objeto con cantidad, nombre, tipo, descripción y rareza; los usables llevan **✨ Usar** y el resto **🎁 Gestionar**. Pulsar **✨ Usar** en un consumible aplica su efecto y descuenta una unidad; pulsar **🎁 Gestionar** en un no usable abre sus acciones (🎁 regalar, 💰 vender a la tienda, 🏷️ poner en el mercado). Abajo, **🎁 Gestionar** solo sale si la página tiene usables; desaparece en una página de solo no usables, y desde él la lista llega a todos los objetos (también los usables). Se mantienen los menús de categoría y rareza, **🔍 Buscar** y las páginas **◀ / ▶**.
- [ ] Pulsar dos veces seguidas **✨ Usar** en el mismo consumible no lo gasta dos veces ni aplica dos veces el efecto; si el objeto se regala o se vende entre pintar y pulsar, avisa sin efectos. Tras usar el único objeto de la última página se vuelve a la página anterior y no queda una página vacía. Con el inventario vacío o filtrado sin resultados sale el aviso, los filtros y la búsqueda, sin filas ni **🎁 Gestionar**.
- [ ] Pulsar los botones `inv_*` de un mensaje de `/inventario` publicado antes del cambio (Usar y páginas) funciona y convierte el mensaje; otra persona no puede pulsar botones, filtros ni búsqueda del inventario ni provoca el dibujo. Al abrir el inventario y al usar se responde antes de dibujar, se reutiliza el adjunto si no cambia, se quita la imagen al pasar a una pantalla sin imagen y, si el dibujo falla, sale sin imagen con las filas y el aviso. Página llena con nombres y descripciones largos: cabe en 40 componentes y 4.000 caracteres; la cabecera del catálogo lleva sus dos monedas junto al carro. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-tienda-1318/` (inventario con usables y no usables, sin usables, vacío, cabecera del catálogo con monedas y el resto de pantallas de la tienda, en PNG y HTML).

## T-173 Probar en Discord la confirmación de compra con la ficha dibujada (#1319)

- [ ] Abrir `/tienda` → 🛒 Catálogo y pulsar **🛒 Comprar** en un objeto con tipo y rareza (arma, armadura, consumible, moneda, rol o coleccionable): la confirmación enseña la ficha dibujada del objeto (nombre, rareza y dibujo de su tipo), y a la vista el precio, el stock, el efectivo y la política, con **✅ Confirmar compra**, **Cancelar** y **⭐ Seguir**. Con un tipo desconocido o sin rareza sale el dibujo genérico; si el objeto tiene imagen en `/paneladmin`, se ve como miniatura junto al título. Pulsar **✅ Confirmar compra**: la compra realizada enseña la misma ficha dibujada, el precio, el rol si toca y **⬅️ Volver a la tienda**, **🎒 Ver en inventario** y **🔮 Usar ya** en consumibles.
- [ ] Con saldo insuficiente y dinero en el banco, la confirmación avisa «no te llega: saca del banco» y lleva **💵 Sacar del banco**: tras sacar vuelve a la confirmación, ya con la ficha dibujada y el efectivo nuevo. Pulsar dos veces seguidas **✅ Confirmar compra** no cobra ni entrega dos veces; otra persona no puede usar los botones ni provoca el dibujo. Si el objeto se agota, se borra o cambia de precio entre pintar y confirmar, avisa o cobra el precio nuevo sin doble cobro; un objeto de tipo rol cuyo rol falla enseña la compra con el aviso.
- [ ] Pulsar los botones de una confirmación publicada antes del cambio (Confirmar compra, Cancelar, ⭐ Seguir) funciona y convierte el mensaje; **Cancelar** vuelve al catálogo sin dejar colgado el adjunto de la confirmación. Al abrir la confirmación y al comprar se responde a Discord antes de dibujar; si falla el dibujo, sale sin imagen pero con el texto, y si falla la edición la compra cobrada se sigue enseñando una sola vez. Con nombre y descripción largos cabe en 40 componentes y 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-tienda-1319/` (confirmación normal, sin saldo con Sacar del banco, compra realizada, sin imagen y lámina de cada tipo y rareza, en PNG y HTML).

## T-174 Probar en Discord el mercado y gestionar objetos de la tienda (#1320)

- [ ] Abrir `/tienda` → 🏷️ Mercado: sale la cabecera dibujada con la página y las ofertas y cada oferta en su fila con nombre, precio, tipo, descripción, vendedor y caducidad y su botón **🛒 Comprar** (las tuyas, **Tu oferta** desactivado); abajo están **◀ / ▶** y **📋 Mis ofertas**. Comprar una oferta cobra y entrega el objeto una sola vez aunque se pulse dos veces seguidas; si la oferta ya se vendió o retiró, avisa sin cobrar. Con más de 4 ofertas se pagina sin dejar ninguna sin botón.
- [ ] Abrir **📋 Mis ofertas**: cada oferta va en su fila con **↩️ Retirar** (ya no hay desplegable) y **◀ Mercado** vuelve al mercado; con más de 5 ofertas propias se pagina sin dejar ninguna sin botón. Retirar una la devuelve al inventario; pulsar dos veces seguidas avisa y no la devuelve dos veces. Otra persona que pulse los botones del mercado o de mis ofertas recibe el aviso en privado y no cobra ni mueve nada.
- [ ] Desde 🎒 Inventario → **🎁 Gestionar** (o su botón de abajo si la página tiene usables): sale la lista por filas con **Elegir ▸** y páginas; con más de 25 objetos distintos se llega a cualquiera (también con filtros en el inventario) y desde sus acciones se regala (con elección de persona y confirmación) o se vende a la tienda (con confirmación) sin doble efecto al pulsar dos veces.
- [ ] Pulsar botones de mensajes publicados antes del cambio (`mercado_ver_*`, `mercado_mias`, `mercado_gestionar`, `mercado_gestion_*`, y los desplegables antiguos `mercado_gestion_sel` y `mercado_retirar_sel`) funciona y convierte el mensaje a V2; si Discord no deja editarlo, el mercado se abre en un mensaje privado V2. El mercado responde antes de dibujar su cabecera, la reutiliza si no cambia y, si el dibujo falla, sale sin imagen con el texto; con la página llena y nombres largos cabe en 40 componentes y 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-tienda-1320/` (mercado con y sin imagen, mis ofertas con ofertas y vacía, gestionar lista, vacío y acciones, elegir destinatario y confirmaciones de regalo y venta, en PNG y HTML).

## T-175 Probar en Discord Mis compras, Mis deseos y su aviso (#1321)

- [ ] Abrir `/tienda` → 🧾 Mis compras: cada compra sale en su fila con su descripción, la fecha y lo gastado, el título muestra la página y el pie el total mostrado en esa página; con más de cinco compras se pagina con **⬅️ Anterior** y **Siguiente ➡️** sin dejar ninguna fuera, y sin compras sale el aviso con **◀ Secciones** para volver a la portada.
- [ ] Abrir `/tienda` → ⭐ Mis deseos: cada deseo sale en su fila con su precio (y «❌ agotado» si lo está) y su botón **✖ Quitar** (ya no hay desplegable); con más de cinco deseos se pagina con **◀ / ▶** y todos tienen botón. Pulsar **✖ Quitar** quita el deseo; pulsar el mismo botón dos veces seguidas avisa de que ya no lo seguías y no lo vuelve a añadir. Sin deseos sale «No sigues ningún objeto» y la cabecera con **◀ Secciones**.
- [ ] Pulsar el botón ⭐ Mis deseos o el desplegable antiguo de un mensaje publicado antes del cambio funciona y convierte el mensaje a V2; otra persona que pulse los botones o el desplegable de la lista recibe el aviso en privado y no quita ni añade deseos. El DM de la lista de deseos llega en Components V2 (vuelve el stock o baja el precio), respeta `/avisos` y no rompe si los DMs están cerrados. Con la página llena y nombres largos, la lista y el DM caben en 40 componentes y 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-tienda-1321/` (mis compras con compras y vacía, mis deseos con deseos y vacía, y los dos DM de deseos, en PNG y HTML).

## T-176 Probar en Discord la lista de subastas por filas (#1322)

- [ ] Abrir `/subastas` (en privado): sale la cabecera dibujada **CASA DE SUBASTAS · Objetos entre jugadores** (martillo y moneda), la sección 🔨 Abiertas con **◀ Secciones** y una fila por subasta con su número, objeto, puja o salida, cierre y botón **Abrir ▸**. **Abrir ▸** lleva a la ficha de esa subasta en 🔨 Abiertas, 🙋 Mis pujas y 📦 Mis subastas, también en la segunda página; sin subastas se ve el aviso. Se mantienen las vistas, **➕ Subastar**, las páginas **◀ / ▶** y **ℹ️ Info** (explicación privada en V2), y **◀ Secciones** abre el índice con el resumen de cada vista.
- [ ] Pulsar un botón de un mensaje de subastas publicado antes del cambio (`subastas_vista_*`, `subastas_pag_*`, `subastas_ver_*`…): funciona y convierte el mensaje a V2; si Discord no deja editarlo, la pantalla se abre en un mensaje privado. Otra persona no puede usar tus botones, y pulsar dos veces seguidas no puja, cancela ni crea dos veces. Si la subasta se cierra o se borra entre la lista y **Abrir ▸**, la ficha lo avisa sin romper; con nombres raros o un objeto borrado del catálogo no falla. Página llena con nombres largos: no pasa de 40 componentes ni 4.000 caracteres. La lista se responde antes de dibujar y, si falla el dibujo, sale sin imagen con el texto. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-subastas-1322/` (cabecera, portada de secciones, lista llena y vacía, sin imagen, mis pujas, mis subastas, ficha, elegir objeto, info y lista con nombres largos, en PNG y HTML).

## T-177 Probar en Discord la ficha de subastas con el lote dibujado (#1323)

- [ ] Abrir `/subastas` (en privado) y **Abrir ▸** una subasta abierta: arriba sale el lote dibujado (**LOTE #N**, nombre, rareza y dibujo de su tipo) y a la vista la salida, el incremento mínimo, la puja más alta o «sin pujas», la puja mínima, el cierre y el vendedor; conserva **💰 Pujar**, **✖️ Cancelar** (en las propias sin pujas), **🔄 Actualizar** y **⬅️ Volver**. En una subasta cerrada, vendida, desierta y cancelada se ve su estado y, si la hubo, quién ganó y por cuánto. Pulsar **➕ Subastar**: elegir objeto sale en el mismo estilo con cabecera dibujada, «◀ Secciones», el desplegable, páginas si hay más de 25 y **⬅️ Volver**; sin objetos, el aviso.
- [ ] Pujar sobre una subasta ya cerrada o vencida avisa sin cobrar; pulsar dos veces seguidas pujar, cancelar o crear no cobra ni entrega dos veces; otra persona no puede usar tus botones ni provoca el dibujo. Al abrir la ficha o elegir objeto se responde antes de dibujar y, si falla el dibujo, se ve sin imagen con el texto. Al volver de la ficha con imagen a la lista o a elegir objeto no queda colgado el adjunto anterior; con nombres o descripciones largos y menciones se limpian y caben en 40 componentes y 4.000 caracteres, y un objeto borrado, un vendedor fuera del servidor o una subasta antigua no rompen. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-subastas-1323/` (ficha abierta, propia, con aviso, con error, cerrada, desierta, cancelada, sin imagen y con nombre largo; elegir objeto lleno y vacío; lista, mis pujas, mis subastas, portada, info y formularios, en PNG y HTML).


## T-178 Probar en Discord la portada y la lista de préstamos (#1324)

- [ ] Abrir `/prestamo ver` (en privado): sale la cabecera dibujada **PRÉSTAMOS · Del Duende y entre jugadores**, **🗂️ Secciones** con **🧙 Préstamo del Duende** (lo que debes, el vencimiento y **Devolver** si lo hay; si no, aviso) y **🤝 Entre jugadores** con su resumen y **Abrir ▸**; sin ningún préstamo se ven los dos avisos. **Abrir ▸** entra en la lista por filas (de cuatro en cuatro, con **◀ / ▶** e **ℹ️ Info** privado), **◀ Secciones** vuelve a la portada y cada **Abrir ▸** abre su ficha.
- [ ] Pulsar **Devolver** desde `/prestamo` y desde `/perfil` → 💰 Economía devuelve el préstamo del Duende cobrando una sola vez (también al pulsar dos veces seguidas), sin cambiar reglas ni importes; otra persona no puede usar tus botones y sin efectivo suficiente avisa y lo deja abierto. Al abrir `/prestamo` o la sección se responde antes de dibujar y, si el dibujo falla, sale sin imagen con todo el texto. Los datos anteriores (propuestas, activos, deudas y devueltos) se ven bien; pulsar botones de mensajes publicados antes convierte el mensaje a la pantalla nueva (o lo abre en privado si Discord no deja editarlo). Con la página llena y nombres largos no pasa de 40 componentes ni 4.000 caracteres. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-prestamos-1324/` (`07-prestamos-portada`, `08-prestamos-entre-jugadores`, sin préstamos, sin imagen, aviso, nombres largos y ficha, en PNG y HTML).

## T-179 Probar en Discord la ficha y el DM de préstamo con dibujo (#1325)

- [ ] Abrir `/prestamo ver`, entrar en **🤝 Entre jugadores** y **Abrir ▸** un préstamo (propuesta, activo, en deuda y devuelto): sale la cabecera dibujada **PRÉSTAMO #N** con de quién a quién según quien mira, el estado y los dos avatares (o la inicial si no hay avatar), **💰 Cantidades** con lo prestado, el interés, lo que se devuelve, lo pagado y lo que falta, el vencimiento o la caducidad y los botones de cada uno (**✅ Aceptar** / **❌ Rechazar**, **✖️ Cancelar propuesta**, **💸 Pagar todo** con su importe, **💰 Pagar una parte** y **⬅️ Volver** a la lista). Un DM de propuesta nuevo sale con la cabecera **PROPUESTA DE PRÉSTAMO** y el sobre.
- [ ] Pulsar dos veces seguidas aceptar o pagar todo no mueve el dinero dos veces; otra persona no puede usar los botones ni aceptar una propuesta ajena; con avatar caído o sin avatar se ve la inicial y un avatar lento no bloquea la respuesta ni el envío del DM. Al abrir la ficha se responde antes de dibujar y, si falla el dibujo, la ficha y el DM salen sin imagen con todo el texto. Los préstamos de antes (cerrados, en deuda o sin vencimiento) y los nombres largos se ven bien; pulsar botones de mensajes publicados antes y del DM antiguo los convierte a la pantalla nueva (o abre un mensaje privado si Discord no deja editarlo). Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-prestamos-1325/` (portada, lista, ficha de propuesta, activa, en deuda y devuelta, sin imagen, DM de propuesta y sin imagen, info y formulario, en PNG y HTML).

## T-180 Probar en Discord el barrido de luz de tienda, subastas y préstamos (#1326)

- [ ] Al abrir `/tienda`, `/subastas`, `/prestamo ver` y la confirmación de compra (🛒 Comprar en el catálogo), la cabecera o la ficha hacen una sola pasada de barrido de luz diagonal de ~1,5 s y se quedan quietas; al pulsar dos veces seguidas un botón o volver a la misma pantalla no se queda pensando ni se repite el trabajo. El resto de pantallas (catálogo, inventario, mercado, lista entre jugadores, ficha de subasta, ficha de préstamo y DM de propuesta) se ven fijas, sin barrido.
- [ ] Cambiar precio o stock de un objeto y volver a la confirmación actualiza el texto con los datos nuevos mientras la ficha del objeto no sale de una caché vieja si cambia su nombre o rareza. Si la animación falla, tarda más de 2 s o pesa más de 1 MB, la pantalla sale con la imagen fija; si falla también el dibujo fijo, sale sin imagen con todo el texto. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1326/` (`animacion-portada-tienda`, `animacion-lista-subastas`, `animacion-portada-prestamos`, `animacion-ficha-objeto` y sus `-mitad.png`, más las pantallas PNG/HTML de tienda, subastas y préstamos).

## T-181 Probar en Discord /paneladmin en Components V2 (#1343)

- [ ] Abrir `/paneladmin`: sale en privado y en Components V2 la portada de siempre (resumen del banco y los mismos botones), y todas las secciones, el catálogo incluido, se ven con el mismo contenido y botones que antes. Pulsar botones, desplegables y formularios entre secciones no falla; los formularios y los avisos de solo texto siguen en privado, y los errores también. Pulsar dos veces seguidas una acción (por ejemplo el interruptor de mantenimiento) no falla ni cambia nada de más.
- [ ] Con un mensaje del panel abierto antes del cambio, pulsa un botón: se convierte a Components V2; si Discord no deja editarlo, la misma pantalla se abre en un mensaje privado nuevo. En Estadísticas, cambiar de métrica o de rango sustituye la gráfica (sin quedar colgada la anterior); si el dibujo falla, sale el resumen en texto sin imagen. **📄 Exportar** de Tareas y **🔊 Probar voz** siguen mandando su fichero como antes.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1343/` (portada, catálogo, Config Global, confirmación y resultado de banco, Estadísticas con gráfica y perfil largo, en PNG y HTML).

## T-182 Probar en Discord las listas y textos largos del /paneladmin (#1344)

- [ ] Abrir `/paneladmin` → Config Global → 🤖 Duende → 🧠 Perfiles y ver la ficha de un perfil con descripción de ~4.000 caracteres y las 15 notas llenas: se reparte en páginas con **◀ Página X/Y ▶**, la primera y la última se ven sin recorte con `…`, los botones de editar/borrar siguen en todas las páginas y una página inexistente se ajusta a la última. Comprobar también la lista de perfiles, 🏷️ Apodos, 🗣️ Pronunciación (con 50 entradas largas y su selector de 25 en 25), 🎯 Prob. por canal, 🔐 ACL (100 reglas), 🎁 Sorteos, ⏳ Roles temporales, 📅 Calendario y ⚠️ Moderación (varias personas e historial largo): todas paginan sin pasar de 40 componentes ni 4.000 caracteres y cada elemento se puede abrir, elegir o pulsar.
- [ ] Revisar las demás listas largas: Niveles → 🎭 Recompensas y 🎁 Ventajas, 🚫 Ignorados; Config Global → 🏛️ Impuestos (100 reglas) y 💼 Sueldos por rol; Comunidad → 📋 Revisar sugerencias (25 largas); Plex (40 vínculos y 30 trofeos de admin) y 🔍 Idiomas; Catálogo → 🎟️ Códigos; 🩺 Sistema → diagnóstico, 🕒 Tareas (25 nombres de 100 caracteres), ✉️ Mensajes programados y 🧾 Auditoría con detalles largos. En todas, pulsar ▶ hasta el final y comprobar que el último elemento está y se puede pulsar; con la lista vacía se ve el aviso de siempre; pulsar dos veces seguidas una página no falla. Un mensaje del panel abierto antes del cambio también pagina y pasa a V2 (o se abre en privado).
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1344/` (portada, catálogo, Config Global, confirmación y resultado de banco, Estadísticas, y casos largos con primera y última página: perfil lleno, ACL con 100 reglas, Plex con 40 vínculos, Impuestos con 100 reglas y Pronunciación con 50 entradas y su selector, en PNG y HTML).

## T-183 Probar en Discord la portada por secciones del /paneladmin (#1346)

- [ ] Abrir `/paneladmin`: sale en privado y en Components V2 con la cabecera dibujada **PANEL DE ADMINISTRACIÓN** y el nombre del servidor, 🗂️ Secciones con las 7 filas (🏦 Banco y economía, 📈 Niveles y pase, 🛒 Catálogo y tienda, ⚽ Apuestas, 🎬 Plex, Seerr y comunidad, ⚙️ Configuración global y 🩺 Sistema y sonidos), cada una con su resumen (recuentos con singular y plural; en Configuración global se ven moderación, calendario, elecciones, tickets y sorteos) y **Abrir ▸**, y abajo **🧾 Auditoría** y **🔄 Refrescar**. Al pulsar **🔄 Refrescar** dos veces seguidas se actualiza sin duplicar ni perder la cabecera; si el dibujo falla, sale con el título en texto y las filas; un servidor sin datos se lee bien con ceros.
- [ ] Recorrer las cuatro pantallas intermedias (🏦 Banco y economía con su resumen de usuarios, total en banco, total en efectivo y movimientos totales y de hoy, y sus 5 acciones; 📈 Niveles y pase, 🎬 Plex, Seerr y comunidad, 🩺 Sistema y sonidos): cada una lleva su cabecera dibujada, una fila por destino con **Abrir ▸** y **◀ Panel principal**; todo lo que antes estaba en la portada sigue a dos pulsaciones como mucho y desde cada sección se vuelve a la portada. Con un mensaje del panel abierto antes del cambio, pulsar un botón lo pasa a V2 o lo abre en privado; sin permiso de admin no abre la portada ni las intermedias; si algo falla después de diferir, llega el aviso en privado en vez de quedarse pensando.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1346/` (`01-portada`, `01b-banco`, `01c-niveles-pase`, `01d-plex-seerr-comunidad` y `01e-sistema-sonidos`, en PNG y HTML).

## T-184 Probar en Discord el banco por filas del /paneladmin (#1347)

- [ ] Abrir `/paneladmin` → 🏦 Banco y economía: sale en V2 con la cabecera dibujada, el resumen de totales, las 5 acciones en filas con **Abrir ▸**, abajo **🛡️ Economía y depósito** y **◀ Panel principal**. Cada acción abre su pantalla en el mismo mensaje con **◀ Banco** para volver; «Economía y depósito» lleva a la pantalla de ajustes en V2 y desde ella se puede volver al panel.
- [ ] Recorrer modificar saldo, resetear usuario, borrar historial y buscar usuario: los selectores de usuario aparecen en el panel con vuelta; resetear y borrar piden confirmación en V2 con **✅ Sí**, **❌ Cancelar** y **◀ Banco**; cancelar deja «Acción cancelada» con vuelta; confirmar deja el resultado con vuelta y sin botón de confirmar (pulsar dos veces seguidas no falla). Los formularios de modificar saldo y buscar usuario, abiertos desde el panel, pintan su resultado, ficha o error en el mismo mensaje del panel con vuelta al banco (sin dejar el selector ni abrir otro panel); probar cantidad no numérica, destino inválido, persona sin cuenta, búsqueda con movimientos, búsqueda sin resultados e historial global vacío y con páginas. Con un mensaje del panel o una confirmación abiertos antes del cambio pasan a V2 o se abren en privado; sin permiso de admin no se ejecuta ninguna acción del banco.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1347/` (`01b-banco`, `01b2-banco-modificar-prompt`, `01b3-banco-borrar-prompt`, `01b4-banco-historial-global`, `01b5-banco-economia-deposito`, `04-confirmacion-banco`, `04b-confirmacion-banco-borrar`, `05-resultado-banco`, `05b-resultado-banco-borrar`, `05c-banco-cancelada`, `05d-banco-buscar-usuario`, `05e-banco-buscar-sin-cuenta`, `05f-banco-buscar-no-encontrado`, `05g-banco-saldo-ok`, `05h-banco-saldo-tipo-invalido` y `05i-banco-saldo-cantidad-invalida`, en PNG y HTML).

## T-185 Probar en Discord el historial, la auditoría y las confirmaciones del /paneladmin (#1348)

- [ ] Abrir `/paneladmin` → 🏦 Banco y economía → 📜 Historial global: cada movimiento sale en su fila y se pagina con ⏮️ / ⏭️; con más de 10 movimientos se ve la página 2, una página fuera de rango se ajusta a la última y sin movimientos sale «Sin movimientos.». Al abrir queda en Auditoría una fila `consulta.historial_global` y pasar de página o volver al banco no añade más.
- [ ] Abrir 🧾 Auditoría: cada acción sale en su fila, con filtro por familia, ◀ / ▶ y 🔄; con 25 acciones hay 3 páginas, una fuera de rango se ajusta a la última y sin registros sale el aviso. Con detalles muy largos no pasa de 40 componentes ni 4.000 caracteres.
- [ ] Recorrer las confirmaciones destructivas: Niveles → 👤 Usuarios → Reset XP (formulario), Config Global → ⚠️ Moderación → 🔎 consultar a alguien → 🧹 Limpiar todos, ⏳ Roles temporales → ➖ Quitar ya, 🗳️ Elecciones → ✖️ Cancelar (o ⚖️ Destituir) y 🎟️ Más economía → ✖️ Cancelar torneo. Todas salen en V2 con Sí y Cancelar; cancelar vuelve a su sección (en XP, «Acción cancelada» con ◀ Usuarios; nunca al banco), confirmar hace exactamente lo de antes y deja un botón para volver a su sección; pulsar confirmar dos veces no rompe ni cambia las reglas, y sin permiso de admin no ejecuta nada.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1348/` (`1348-01-historial-global-p1` a `1348-12-confirmar-cancelar-torneo`, en PNG y HTML).

## T-186 Probar en Discord Economía y Más economía por filas del /paneladmin (#1349)

- [ ] Abrir `/paneladmin` → 🏦 Banco y economía → 🛡️ Economía y depósito: sale en V2 con la cabecera dibujada **ECONOMÍA Y DEPÓSITO**, una fila para 🛡️ Seguro antirrobo con su resumen y **✏️ Editar**, otra para 📈 Depósito a plazo con **✏️ Editar** y otra para 🎟️ Más economía con **Abrir ▸**, más **◀ Banco**, **⚙️ Config Global** y **◀ Panel principal**. Al guardar seguro o depósito (válido y fuera de rango) se repinta el mismo mensaje con el aviso o el error; abrir los formularios desde el panel edita el mensaje y si no viene de él responde en privado V2.
- [ ] Desde ⚙️ Config Global → 🛡️ Economía se llega a la misma pantalla y se puede volver a Config Global y al panel. Abrir 🎟️ Más economía: sale con cabecera dibujada y filas para 🎟️ Lotería, 🏆 Torneo de casino, ✖️ Cancelar torneo, 🏇 Carreras y 🎱 Bingo, cada una con su botón y vuelta a Economía, Banco, Config Global y panel. Sin torneo, crear está activo y cancelar deshabilitado; en inscripción se ve el canal (o «sin canal») y el estado, crear se deshabilita y cancelar se habilita; en curso y terminado cancelar queda deshabilitado. Cancelar pide confirmación V2, devuelve la inscripción y deja el aviso en Más economía.
- [ ] Probar valores fuera de rango en los formularios de lotería, carreras, bingo y torneo: avisan en el mismo mensaje sin guardar ni auditar. Con un mensaje del panel abierto antes del cambio, pulsar Economía o Más economía lo pasa a V2 (o lo abre en privado si no se puede editar); sin permiso de admin no abre ninguna pantalla ni guarda formularios.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1349/` (`1349-01-economia-deposito`, `1349-02-mas-economia-sin-torneo`, `1349-03-mas-economia-inscripcion`, `1349-04-mas-economia-sin-canal`, `1349-05-mas-economia-en-curso`, `1349-06-mas-economia-terminado`, `1349-07-loteria-fuera-de-rango`, `1349-08-loteria-guardada`, `1349-09-confirmar-cancelar-torneo` y `1349-10-torneo-cancelado`, en PNG y HTML).

## T-187 Probar en Discord Impuestos, patrimonio, meta y sueldos del /paneladmin (#1350)

- [ ] Abrir `/paneladmin` → ⚙️ Config Global → 🏛️ Impuestos: sale en V2 con la cabecera dibujada **MOTOR DE IMPUESTOS** y el nombre del servidor, la explicación, el bote, una fila para 🎯 Meta del bote con **✏️ Editar** y una fila por regla con su estado (🟢/🔴), ámbito, porcentaje, destino, tramos (o «Sin tramos») y su botón **🔁 Activar** / **🔁 Desactivar** según el estado, que abre el modal con su ID ya puesto sin cambiar nada con una sola pulsación. En un servidor sin reglas se ve la regla por defecto (5 % sobre ingresos, al bote); si no hay ninguna sale «No hay ninguna regla todavía.». Abajo están **➕ Añadir regla**, **🔁 Activar/desactivar**, **🗑️ Quitar**, **📊 Tramos** y **🔄 Refrescar**, más **🏦 Patrimonio**, **💼 Sueldos**, **◀ Config Global** y **◀ Panel principal**. Con 100 reglas se pagina de 4 en 4 con ◀ / ▶ sin pasar de 40 componentes ni 4.000 caracteres, una página fuera de rango se ajusta a la última, y tras activar una regla de la página 2 vuelve a su página; si la regla ya no existe al pulsar su botón avisa sin abrir el modal.
- [ ] Probar los formularios de regla, tramo, meta y patrimonio (válidos y con error, incluida una regla con ID inexistente): conservan los mismos campos, validaciones y auditoría y repintan la pantalla del panel con el aviso o el error (o responden en privado V2 si no vienen de su mensaje). Abrir 🏦 Patrimonio: sale por filas con umbral e impuesto, interés y ciclo, destino y roles exentos, cada uno con su botón (**✏️ Editar** y **🎭 Roles exentos**) y vuelta a **◀ Impuestos**, **⚙️ Config Global** y **◀ Panel principal**; al guardar se repinta con el aviso. Abrir 💼 Sueldos: cada rol con sueldo sale en su fila con su botón **✏️ Editar** (abre el modal con ese rol y su cantidad puestos) y abajo **✏️ Fijar sueldo** y vuelta a **◀ Impuestos**, **⚙️ Config Global** y **◀ Panel principal**; fijar uno nuevo lo añade y poner 0 lo quita y audita; sin sueldos sale el aviso y con 80 se pagina de 6 en 6 sin perder ninguno; si el rol ya no tiene sueldo al pulsar su botón, avisa.
- [ ] Un mensaje del panel abierto antes del cambio pasa a V2 al pulsar Impuestos, Patrimonio o Sueldos (o se abre en privado si Discord no deja editarlo); sin permiso de admin no abre ninguna pantalla ni guarda formularios.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1350/` (`1350-01-impuestos-home`, `1350-02-impuestos-meta-guardada`, `1350-03-impuestos-regla-inexistente`, `1350-04-impuestos-sin-reglas`, `1350-05-patrimonio`, `1350-06-patrimonio-exentos`, `1350-07-sueldos`, `1350-08-sueldo-quitado`, `1350-09-impuestos-pagina-2`, `1350-10-regla-ya-no-existe` y `1350-11-rol-ya-no-existe`, en PNG y HTML).

## T-188 Probar en Discord Niveles y XP por secciones y filas del /paneladmin (#1351)

- [ ] Abrir `/paneladmin` → 📈 Niveles y pase → 📈 Niveles y XP: sale en V2 con la cabecera dibujada **NIVELES Y XP**, la fila **Niveles / XP** con «Sección abierta» y **◀ Secciones**, y una fila por apartado (**Configuración**, **Recompensas**, **Usuarios**, **Ignorados** y **Ventajas por nivel**) con su resumen y **Abrir ▸**, más **◀ Panel principal** abajo. Con la racha desactivada o sin ignorados los resúmenes se leen bien («racha desactivada», «Sin canales ni roles ignorados ni multiplicadores»).
- [ ] Abrir ⚙️ Configuración: cada ajuste en su fila con su botón (**✏️ Editar** y **📢 Elegir** en el canal), con los valores actuales; en racha desactivada dice «Desactivada», sin canal dice «No configurado» y si el canal configurado se borró añade «· el canal ya no existe». Los formularios conservan sus campos, validaciones y auditoría, y **📈 Vista previa de la curva** abre en privado una pantalla V2 paginada con ◀ / ▶, fórmulas, LVL, títulos, coste y XP acumulado, y vuelta a Configuración y Niveles. Pulsar **▶** dos veces seguidas no falla y una página fuera de rango se ajusta a la última.
- [ ] Abrir 👤 Usuarios: las cuatro acciones en filas con su botón (**± Ajustar XP**, **🔄 Resetear XP**, **👤 Ver perfil XP**, **⚙️ Multiplicador de coste**). Ver perfil abre una pantalla V2 privada con nivel, XP, ranking, multiplicador y **◀ Usuarios**; reset pide confirmación en V2 con Sí/Cancelar y vuelve a Usuarios; ajustar y multiplicador conservan validaciones y auditoría.
- [ ] Abrir 🚫 Ignorados: sin ignorados avisa y deja los botones de siempre; con canales, roles y multiplicadores sale una fila por elemento con **➖ Quitar** o **✏️ Editar**. Con 12 canales o más se pagina de 5 en 5 con ◀ / ▶ y se ven todos; quitar un canal o rol desde su fila audita y repinta (pulsar dos veces seguidas avisa sin romper); **🧹 Limpiar** deja la pantalla vacía con su aviso. Abrir el **✏️ Editar** de un multiplicador o quitar un canal/rol desde la página 2 y guardar devuelve a esa misma página con el aviso; los valores fuera de rango avisan sin guardar ni auditar.
- [ ] Un mensaje del panel abierto antes del cambio pasa a V2 al pulsar Niveles, Configuración, Usuarios o Ignorados (o se abre en privado si Discord no deja editarlo); sin permiso de admin no abre ninguna pantalla ni ejecuta las acciones de fila.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1351/` (`1351-01-niveles-home`, `1351-02-config`, `1351-03-config-sin-canal-racha-off`, `1351-04-config-canal-borrado`, `1351-05-usuarios`, `1351-06-perfil-xp`, `1351-07-ignorados-vacio`, `1351-08-ignorados-filas`, `1351-09-ignorados-pagina-2`, `1351-10-ignorados-mult-guardado`, `1351-11-curva-preview` y `1351-12-curva-pagina-2`, en PNG y HTML).

## T-189 Probar en Discord Recompensas y Ventajas por filas del /paneladmin (#1352)

- [ ] Abrir `/paneladmin` → 📈 Niveles y pase → 📈 Niveles y XP → 🎭 Recompensas: sale en V2 con la cabecera dibujada **RECOMPENSAS**, cada recompensa en su fila con nivel, rol, emoji y descripción (o «Sin descripción · se muestra como rango») y su **➖ Quitar**, más la nota «No aparece un rol» y abajo **➕ Añadir/editar**, **🔎 Buscar rol**, **🆔 Añadir por ID**, **🗑️ Quitar**, **📝 Descripción**, **◀ Niveles** y **◀ Panel principal**. Sin recompensas dice «No hay recompensas configuradas.»; un rol que ya no existe lo avisa en su fila.
- [ ] Con 80 recompensas y descripciones largas se pagina con ◀ / ▶ sin pasar de 40 componentes ni 4.000 caracteres, una página fuera de rango se ajusta a la última y todas se pueden ver. Pulsar **➖ Quitar** en una fila quita esa recompensa, la audita y repinta en su página con el aviso; pulsar el mismo botón dos veces seguidas avisa de que ya no estaba sin romper ni auditar de más. El **🗑️ Quitar** de abajo, con el rol vacío, sigue quitando todas las de un nivel y responde en V2 con vuelta.
- [ ] **🔎 Buscar rol** busca por nombre y enseña los resultados en V2 paginados de 25 en 25 con el desplegable de roles; cambiar de página conserva la búsqueda y una página sin sesión avisa «Sesión caducada». Elegir un rol de la búsqueda lo guarda y lo audita como siempre. Los formularios de añadir por ID, descripción y quitar abiertos desde una página que no es la primera vuelven a la página de esa recompensa con su aviso (o responden en privado V2 si no vienen de un mensaje); los mensajes y botones ya publicados siguen funcionando.
- [ ] Abrir 🎁 Ventajas por nivel: sale en V2 con la cabecera dibujada **VENTAJAS POR NIVEL**, una fila por ventaja con su nombre, escalones legibles y **✏️ Editar**, el desplegable de ventajas y vuelta a **◀ Niveles** y **◀ Panel principal**. Con escalones enormes o más de 40 ventajas se pagina con ◀ / ▶ sin pasar de 40 componentes ni 4.000 caracteres (el desplegable no pasa de 25 opciones). Abrir **✏️ Editar** o elegir la ventaja en el desplegable abre su formulario con los escalones actuales; guardar, restablecer por defecto o escribir escalones inválidos vuelve a la página de esa ventaja con el aviso o el error, conserva validaciones y auditoría, y un formulario abierto desde la página 2 vuelve a ella. Pulsar dos veces seguidas un botón de página no falla.
- [ ] Sin permiso de admin no se abren Recompensas ni Ventajas ni se ejecutan sus botones de fila. Un mensaje del panel abierto antes del cambio pasa a V2 al pulsar Recompensas o Ventajas (o se abre en privado si Discord no deja editarlo).
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1352-1798876337/` (`1352-01-recompensas-filas`, `1352-02-recompensas-vacio`, `1352-03-recompensas-rol-borrado`, `1352-04-recompensas-quitar-fila`, `1352-05-recompensas-80-pagina-1`, `1352-06-recompensas-80-ultima`, `1352-07-buscar-rol-pagina-1`, `1352-08-buscar-rol-pagina-2`, `1352-09-buscar-rol-caducada`, `1352-10-ventajas-filas`, `1352-11-ventajas-largas-pagina-1` y `1352-12-ventajas-largas-pagina-2`, en PNG y HTML).

## T-190 Probar en Discord Config Global, mantenimiento y eventos del /paneladmin (#1353)

- [ ] Abrir `/paneladmin` → ⚙️ Configuración global: sale en V2 con la cabecera dibujada **CONFIGURACIÓN GLOBAL**, la fila **Configuración global** con «Sección abierta» y **◀ Secciones**, la fila **Mantenimiento** con su estado y **✏️ Mensaje de mantenimiento** / **🔄 Refrescar** abajo, y filas de apartados con su resumen y **Abrir ▸** paginadas de 4 en 4 con ◀ / ▶ (la página fuera de rango se ajusta a la última). En todas las páginas sale también el desplegable **Ir a un apartado…** con los 18 apartados en el mismo orden, etiquetas y emojis que las filas: elegir uno (p. ej. 🗳️ Elecciones o 🤖 Duende IA) abre su pantalla en una sola pulsación más, igual que su botón **Abrir ▸**; sin permiso de admin avisa «No tienes permisos.» y no navega. Con el mantenimiento activo se ve **🚨 Mantenimiento activo** y el aviso **ACTIVO** en la cabecera de la pantalla; pulsar dos veces seguidas el interruptor lo deja como estaba y audita las dos acciones.
- [ ] Comprobar todas las entradas en sus páginas y desde el desplegable **Ir a un apartado…** (Duende IA, Cripto, Casino, Tienda, ACL, Logros, Impuestos, Semanal, Eventos, Comunidad, Economía, Autoroles, Sorteos, Roles temporales, Estadísticas, Moderación, Calendario y Elecciones); cada una abre su pantalla y vuelve a Config Global o al panel. **✏️ Mensaje de mantenimiento** guarda el texto y repinta la pantalla en V2 con su aviso y vuelta; un mensaje vacío avisa sin guardar.
- [ ] Abrir 🎉 Eventos: sale en V2 con una fila para **⚡ Happy hour de XP** y otra para **🎰 Fin de semana del casino**, con su estado, horas, multiplicador o % y **🟢 en marcha** cuando toca (probar una happy hour de 22:00 a 01:00 de madrugada y un fin de semana); guardar cualquiera de los dos formularios repinta la pantalla con el aviso y el estado nuevo. Con el mantenimiento activo, textos largos en los módulos y todas las páginas de Config Global no se pasa de 40 componentes ni 4.000 caracteres. Sin permiso de admin no se abren las páginas ni se cambia el mantenimiento.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1353-1798877232/` (`1353-01-config-global`, `1353-02-config-global-pagina-2`, `1353-03-config-global-mantenimiento`, `1353-04-mantenimiento-mensaje-guardado`, `1353-05-config-global-largos`, `1353-06-eventos-inactivos`, `1353-07-eventos-activos`, `1353-08-eventos-en-marcha` y `1353-09-config-global-eventos-en-marcha`, en PNG y HTML).

## T-191 Probar en Discord Duende IA, tono, voz y probabilidad por canal del /paneladmin (#1354)

- [ ] Abrir `/paneladmin` → ⚙️ Configuración global → 🤖 Duende IA: sale en V2 con su cabecera dibujada y una fila por apartado con su botón — **🧠 Modelo** (con OpenCode activo enseña el de OpenCode y el de Gemini de respaldo; si no, el del servidor), temperatura e historial, **📺 Canal permitido**, **💬 Mensajes solos**, **🕐 Tono** (madrugada y canales formales), **🔊 Voz** (con la voz por defecto o los ajustes guardados) y **🎯 Probabilidad por canal** — más **🏷️ Apodos**, **🧠 Perfiles**, **🗣️ Pronunciación**, **▶️ Escuchar**, **⚙️ Config Global** y **◀ Panel principal**. Los formularios de **✏️ Editar** abren los mismos campos y validaciones que antes (en Modelo se sigue probando el modelo al cambiarlo).
- [ ] **✏️ Editar** de Tono y Voz guarda y repinta el panel en V2 con el aviso o el cambio (si el formulario no viene de un mensaje, contesta en privado como antes); **▶️ Escuchar** manda su audio con la voz global y, si el TTS falla, avisa en privado sin romper. Con textos muy largos (modelo, canal permitido o 40 canales formales) y con el nombre del servidor largo cabe en 40 componentes y 4.000 caracteres; si falla el dibujo sale sin imagen con el título y las filas. Sin permiso de admin no abre ni guarda nada.
- [ ] Abrir **🎯 Probabilidad por canal**: sin ajustes avisa en V2 con **➕ Ajustar canal** y **🗑️ Quitar ajuste**; con canales ajustados cada uno sale en su fila con su porcentaje (0 % dice «solo si le hablan»), aviso si el canal ya no existe y **➖ Quitar** en la fila. Quitar desde la fila audita y repinta con el aviso; pulsar dos veces seguidas avisa sin auditar de más. Con 20 canales se pagina de 6 en 6 con ◀ / ▶ sin perder ninguno y una página fuera de rango se ajusta a la última; los formularios de ajustar o quitar abiertos desde una página que no es la primera vuelven a la página de su canal. Sin permiso de admin no abre ni ejecuta acciones ni formularios. Un mensaje del panel abierto antes del cambio pasa a V2 (o se abre en privado si Discord no deja editarlo).
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1354-1798879849/` (`1354-01-duende-panel`, `1354-02-duende-voz-sin-ajustes`, `1354-03-duende-opencode`, `1354-04-duende-largos`, `1354-05-probabilidad-vacia`, `1354-06-probabilidad-filas`, `1354-07-probabilidad-20-p1`, `1354-08-probabilidad-20-ultima`, `1354-09-probabilidad-quitar-fila`, `1354-10-probabilidad-guardada-pagina-2` y `1354-11-voz-guardada`, en PNG y HTML).

## T-192 Probar en Discord Apodos, Perfiles y Pronunciación del /paneladmin (#1355)

- [ ] Abrir `/paneladmin` → ⚙️ Configuración global → 🤖 Duende IA → 🏷️ Apodos: sale en V2 con su cabecera dibujada, una fila por persona con su mención, nombre y apodos y su botón **➕ Apodo** (abre el formulario de esa persona), más **➕ Añadir**, **🗑️ Quitar**, **🔄 Refrescar**, **◀ Duende** y paginación de 6 en 6 con ◀ / ▶. Sin apodos dice «No hay apodos todavía.». Con más de 25 personas se ven todas por páginas y una página fuera de rango se ajusta a la última. Si una persona tiene muchísimos apodos, su fila avisa de que está recortada y su botón pasa a **👁️ Ver**, que muestra todos sus apodos (paginados si hacen falta). Añadir o quitar desde los formularios devuelve a la pantalla con el aviso; quitar pide confirmación con **🗑️ Sí, quitar** / **❌ Cancelar** y vuelve a Apodos; cancelar no borra; pulsar confirmar dos veces o quitar un apodo que ya no existe avisa sin auditar de más.
- [ ] Abrir **🧠 Perfiles**: una fila por perfil con su nombre, persona vinculada o «sin vincular», descripción y número de notas, y **Ver ▸**; **🔎 Elegir en lista**, **🔄 Refrescar**, **◀ Duende** y paginación. Sin perfiles dice «No hay perfiles todavía.». Un nombre muy largo se avisa recortado en la lista y se ve entero en la ficha. La ficha sale por secciones legibles (**Nombre**, **Descripción**, **Apodos**, **Notas**) con Discord, username, nº de perfil y lo que recibe el Duende (avisando si se corta), sin perder texto en el perfil lleno (4.000 de descripción y 15 notas): se pagina con ◀ / ▶ y una página fuera de rango se ajusta a la última; un perfil sin descripción, sin notas o sin vincular lo indica; abrir la ficha deja la fila `consulta.perfil` en Auditoría. **✏️ Editar todo** guarda y vuelve a la ficha con el aviso; **🧹 Borrar notas** y **🗑️ Borrar perfil** conservan la auditoría; borrar pide confirmación con **🗑️ Sí, borrar todo** / **❌ Cancelar** y vuelve a la lista, cancelar deja la ficha; pulsar confirmar dos veces o abrir un perfil borrado avisa con vuelta a Perfiles sin auditar de más.
- [ ] Abrir **🗣️ Pronunciación**: una fila por entrada con `escrito → pronunciado` y **✏️ Cambiar**, más **➕ Añadir**, **✏️ Cambiar**, **🗑️ Quitar**, **🔄 Refrescar**, **◀ Duende**, **⚙️ Config Global** y paginación de 5 en 5; sin entradas avisa y deshabilita cambiar y quitar. Con 50 entradas largas se ven todas por páginas sin pasar de 40 componentes ni 4.000 caracteres y una página fuera de rango se ajusta a la última. Editar desde la fila abre el formulario con sus valores y al guardar vuelve a la página de esa entrada con el aviso (también al añadir, a la página de la entrada nueva); con 50 entradas añadir está deshabilitado y avisa. Quitar desde el selector o desde **🗑️ Quitar** pide confirmación con **🗑️ Sí, quitar** / **❌ Cancelar** y vuelve a la página de la entrada; cancelar no borra; una entrada ya borrada desde otro mensaje avisa sin auditar de más; pulsar confirmar dos veces no duplica la auditoría.
- [ ] Comprobar las cabeceras de **Niveles → Usuarios** y **Probabilidad por canal**: sus subtítulos se leen enteros, sin «…». Sin permiso de admin no se abren estas pantallas ni sus formularios, botones de fila o confirmaciones. Un mensaje del panel abierto antes del cambio pasa a V2 (o se abre en privado si Discord no deja editarlo).
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1355-1798881206/` (`1355-01-apodos-filas`, `1355-02-apodos-anadir-resultado`, `1355-03-apodos-confirmar-quitar`, `1355-04-apodos-recortado`, `1355-05-apodos-detalle`, `1355-06-apodos-vacio`, `1355-07-perfiles-filas`, `1355-08-perfil-vacio`, `1355-09-perfil-confirmar-borrar`, `1355-10-perfil-borrado`, `1355-11-perfil-lleno-p1`, `1355-12-perfil-lleno-ultima`, `1355-13-perfiles-nombre-largo`, `1355-14-diccionario-filas`, `1355-15-diccionario-vacio`, `1355-16-diccionario-confirmar-quitar`, `1355-17-diccionario-quitada`, `1355-18-usuarios-xp`, `1355-19-probabilidad-canal`, `1355-20-cabecera-usuarios` y `1355-21-cabecera-probabilidad`, en PNG y HTML; las dos últimas también solo cabecera).

## T-193 Probar en Discord Cripto, Casino, Tienda, ACL y Logros del /paneladmin (#1356)

- [ ] Abrir `/paneladmin` → ⚙️ Configuración global → 📈 Cripto: sale en V2 con su cabecera dibujada y una fila para el mercado (abierto o **en pausa**, bien visible), **💸 Comisiones y avisos**, **💱 Límites y cooldowns** (compra y venta, con sus cooldowns) y **🪙 TTCL** (reservas fijas del pool), cada una con su botón (pausar/reanudar y **✏️ Editar**), y vuelta a **⚙️ Config Global** y **◀ Panel principal**. Pausar o reanudar deja el estado nuevo a la vista y audita; pulsar dos veces seguidas lo deja como estaba auditando las dos acciones. Los formularios abren los mismos campos y valores que antes.
- [ ] Abrir **🎰 Casino**: cuatro filas con su botón (**💰 Límites y frecuencia**, **🎲 RTP**, **🎯 Tope de apuesta por juego** y **⏱️ Cooldown por juego**), con topes y cooldowns por juego («general»/«global» cuando no tienen propio) y el RTP con decimales tal cual se guardan (p. ej. 97.5 %). Abrir **🛒 Tienda**: estado **Activa** o **Desactivada** bien visible, cooldown, límite diario y canal, y su **✏️ Editar tienda**. Los formularios de ambas abren los mismos campos y valores que antes.
- [ ] Abrir **🔐 Comandos**: sin reglas avisa de que todo está permitido y deja **✏️ Editar una regla**; con más de 10 reglas sale una fila por regla (habilitado/desactivado, canales y roles) paginada con ◀ / ▶, se ven todas, una página fuera de rango se ajusta a la última y pulsar dos veces seguidas una página no falla. Abrir **🏅 Logros**: fila de ajustes con estado, multiplicador y canal, y **✏️ Editar logros**; sin categorías desactivadas dice «ninguna»; con categorías desactivadas largas se pagina con ◀ / ▶ sin perder ninguna y la página fuera de rango se ajusta a la última.
- [ ] Sin permiso de admin no se abre ninguna de las cinco pantallas ni se pausa el mercado ni se ejecutan sus botones; un mensaje del panel abierto antes del cambio pasa a V2 al pulsar (o se abre en privado si Discord no deja editarlo). Con textos y listas largas ninguna pantalla pasa de 40 componentes ni 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1356-1798882058/` (`1356-01-cripto-filas`, `1356-02-cripto-en-pausa`, `1356-03-casino-rtp-decimales`, `1356-04-tienda-filas`, `1356-05-tienda-desactivada`, `1356-06-acl-vacia`, `1356-07-acl-22-pagina-1`, `1356-08-acl-22-ultima`, `1356-09-logros-filas`, `1356-10-logros-categorias-largas-p1` y `1356-11-logros-categorias-largas-ultima`, en PNG y HTML).

## T-194 Probar en Discord Sugerencias, Tickets, Autoroles y Sorteos del /paneladmin (#1357)

- [ ] Abrir `/paneladmin` → ⚙️ Configuración global → 📣 Comunidad: sale en V2 con su cabecera dibujada y una fila para **🎂 Cumpleaños**, **👋 Bienvenida** (con el texto entero), **💡 Buzón de sugerencias**, **📋 Sugerencias pendientes** (con el número) y **🎫 Tickets**, cada una con su botón y vuelta a **⚙️ Config Global** y **◀ Panel principal**. Sin pendientes avisa y deshabilita revisar; con 25 sugerencias largas se ven todas por páginas con ◀ / ▶ sin perder ninguna y una página fuera de rango se ajusta a la última. Cada sugerencia sale en su fila con autor, 👍/👎 y **Ver ▸**; el detalle muestra el texto entero y los botones **✅ Aceptar** / **❌ Descartar** (abren el motivo) y **📋 Volver a la lista**. Al aceptar o descartar se audita, el mensaje público se repinta igual que antes (botones deshabilitados), el autor recibe el DM (o el aviso dice que no llegó) y se vuelve a la misma página de la lista; si el canal o el DM fallan, resuelve y avisa igual. Una sugerencia ya resuelta (desde un panel viejo o repitiendo el formulario) no se cambia ni audita de más.
- [ ] Abrir **🎫 Tickets** sin configurar: dice qué falta, muestra **General** y deshabilita **📤 Publicar panel**; pulsar publicar tampoco publica. Configurado y publicado, el panel público que se manda al canal es el de siempre; las categorías largas se ven enteras y los abiertos salen en filas paginadas sin perder ninguno.
- [ ] Abrir **🎭 Autoroles**: sin roles avisa y deshabilita quitar; con 12 roles salen en filas paginadas con **🗑️ Quitar** en cada uno. Quitar (desde la fila o desde **➖ Quitar rol** de siempre) pide confirmación; cancelar vuelve a la misma página sin tocar nada y confirmar quita, audita y vuelve a la misma página; repetir no audita de más. **➕ Añadir rol** guarda, audita y vuelve con el aviso.
- [ ] Abrir **🎁 Sorteos**: los 21 activos salen por filas paginadas con **🛑 Cancelar** en cada uno. Cancelar pide confirmación (aún no cancela ni audita); cancelar la confirmación vuelve a su página sin tocar nada; confirmar cancela, audita, repinta el mensaje público como cancelado (si el canal o el mensaje se borraron, sigue) y vuelve a la misma página. Un sorteo ya terminado o cancelado al confirmar avisa de que ya no está activo sin auditar de más; repetir la confirmación tampoco. El mensaje público del sorteo y su botón de entrar siguen igual.
- [ ] Sin permiso de admin no se abre ninguna de las cuatro pantallas ni se ejecutan sus botones; un mensaje del panel abierto antes del cambio pasa a V2 (o se abre en privado si Discord no deja editarlo). Con textos y listas al máximo ninguna pantalla pasa de 40 componentes ni 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1357-1798883343/` (`1357-01-comunidad-filas`, `1357-02-sugerencias-revisar-filas`, `1357-03-sugerencias-detalle`, `1357-04-sugerencias-vacio`, `1357-05-sugerencias-25-p1`, `1357-05-sugerencias-25-ultima`, `1357-06-tickets-sin-publicar`, `1357-07-tickets-configurado`, `1357-08-autoroles-filas`, `1357-09-autoroles-vacio`, `1357-10-autoroles-confirmar-quitar`, `1357-11-sorteos-21-p1`, `1357-11-sorteos-21-ultima`, `1357-12-sorteos-confirmar-cancelar` y `1357-13-sorteos-cancelado`, en PNG y HTML).

## T-195 Probar en Discord Moderación, Roles temporales, Calendario y Elecciones del /paneladmin (#1358)

- [ ] Abrir `/paneladmin` → ⚙️ Config Global → ⚠️ Moderación: sale en V2 con su cabecera dibujada, **🔎 Consultar a alguien**, las personas con strikes vigentes en filas con **Ver ▸** (sin ninguna dice «Nadie tiene strikes vigentes.»), **📏 Umbrales y caducidad** y **🛡️ Staff y canal** con **✏️ Editar**, y vuelta a Config Global y al panel. El historial de una persona sale en filas paginadas con el desplegable para retirar (sin recortar los motivos), **🧹 Limpiar todos** con confirmación que vuelve a la persona y a Moderación; con 30 strikes largos se pagina sin pasar de 40 componentes ni 4.000 caracteres. Retirar o limpiar dos veces seguidas no audita de más y una página inexistente se ajusta a la última.
- [ ] Abrir **⏳ Roles temporales**: los activos (30 o más) salen en filas paginadas con **Ver ▸**; sin ninguno avisa. El detalle enseña persona, rol, quién lo dio, vencimiento y aviso por DM, con **🔁 Renovar** y **➖ Quitar ya**; quitar pide confirmación que vuelve al detalle y a la lista, quitar dos veces no audita de más y un rol borrado o un id inexistente no rompen la pantalla. El desplegable de mensajes viejos sigue abriendo el detalle.
- [ ] Abrir **📅 Calendario**: recordatorios y competiciones salen en una fila con **✏️ Editar**, y los eventos propios en filas paginadas con **🗑️ Borrar** y confirmación que vuelve a la misma página; borrar el último de la página 2 vuelve a la última válida sin romperse. Un evento con fecha antigua no válida se ve como «Sin fecha válida» y se puede borrar igual; borrar dos veces no audita de más y el desplegable de mensajes viejos sigue borrando.
- [ ] Abrir **🗳️ Elecciones**: sin elección se ve el aviso y las acciones deshabilitadas; con elección en mandato se ve al presidente y **⚖️ Destituir** en vez de cancelar. La confirmación de cancelar pide **✖️ Sí, cancelar** y su botón de volver se llama «↩️ No, dejarlas» (no «Cancelar»); confirmar dos veces no audita de más. Los cuatro formularios de ajustes validan, guardan en V2 y auditan igual.
- [ ] Sin permiso de admin no se abre ninguna de las cuatro pantallas ni se ejecuta nada; con los peores datos (motivos y nombres largos, 30+ filas, fechas raras) ninguna pasa de 40 componentes ni 4.000 caracteres y todas las páginas se pueden pulsar.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1358-1798886317/` (`1358-01-moderacion-sin-strikes`, `1358-02-moderacion-filas`, `1358-03-moderacion-persona`, `1358-04-moderacion-confirmar-limpiar`, `1358-05-roles-temporales-filas`, `1358-06-roles-temporales-detalle`, `1358-07-roles-temporales-confirmar-quitar`, `1358-08-calendario-filas`, `1358-09-calendario-confirmar-borrar`, `1358-10-calendario-fecha-invalida`, `1358-11-elecciones-sin-eleccion`, `1358-12-elecciones-mandato` y `1358-13-elecciones-confirmar-cancelar`, en PNG y HTML).

## T-196 Probar en Discord Estadísticas del servidor con el diseño nuevo (#1359)

- [ ] Abrir `/paneladmin` → ⚙️ Config Global → 📊 Estadísticas: sale en V2 con la cabecera dibujada **ESTADÍSTICAS**, la gráfica grande debajo del título, el resumen por secciones (**📈 Resumen** con Total, media diaria, mejor día y variación, y en ⌨️ Comandos **Más usados** y **👻 Sin usar**), la hora de los datos y los selectores en filas: el desplegable de métrica y los botones de 7, 30 y 90 días, 🔄 Actualizar deshabilitado los primeros 5 minutos y ⚙️ Config Global.
- [ ] Cambiar de métrica y de rango (también a 90 días con comandos y leyendas largas): la gráfica y los números cambian, el rango actual queda marcado y deshabilitado, y cada combinación se guarda 5 minutos sin redibujar. En una métrica sin datos se ve «Sin datos en este periodo.» con el total a 0 y la pantalla sigue en 40 componentes y 4.000 caracteres. Abrir la pantalla deja la fila `consulta.estadisticas` en Auditoría y cambiar de rango o de métrica no añade más; pulsar dos veces seguidas el mismo rango no falla ni redibuja.
- [ ] Si falla el dibujo de la gráfica o el de la cabecera (sin imagen), se ve igual el resumen en texto y los selectores; sin cabecera queda el título con el nombre del servidor. Un botón o desplegable de un mensaje del panel abierto antes del cambio sigue funcionando y pasa a V2 (o se abre en privado si Discord no deja editarlo); sin permiso de admin no se abre ni calcula nada.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1359-1798887483/` (`1359-01-estadisticas-mensajes`, `1359-02-estadisticas-comandos-90`, `1359-03-estadisticas-sin-datos`, `1359-04-estadisticas-sin-grafica` y `1359-05-estadisticas-sin-cabecera`, en PNG y HTML).

## T-197 Probar en Discord Catálogo por filas y ficha dibujada del /paneladmin (#1360)

- [ ] Abrir `/paneladmin` → 🛒 Catálogo y tienda: sale en V2 con la cabecera dibujada **CATÁLOGO DE LA TIENDA**, el resumen de objetos, ofertas y agotados y una fila por objeto (de 4 en 4) con nombre, emoji, precio, tipo, rareza, stock (0 como **❌ Agotado**), oferta si la tiene y **Abrir ▸**; abajo **➕ Crear objeto**, **🏷️ Ofertas**, **💱 Precios**, **🎟️ Códigos**, paginación y **🔄 Refrescar** / **◀ Panel principal**. Sin objetos dice «No hay objetos. Crea uno con ➕.» y no hay filas ni paginación.
- [ ] Con 9 objetos y nombres largos: las páginas se recorren con ◀ / ▶ sin pasar de 40 componentes ni 4.000 caracteres y una página fuera de rango se ajusta a la última. Pulsar **Abrir ▸** en un objeto de la página 2 abre su ficha y **◀ Catálogo** vuelve a la página 2.
- [ ] La ficha enseña su dibujo de objeto de la tienda (fijo, sin animación); si falla el dibujo sale igual en texto con su título y todos los datos (descripción, precio, oferta, stock, efecto, rol, único, estado e imagen). Una descripción muy larga se pagina sin recortarse. **✏️ Editar**, **🏷️ A la venta** y **❌ Quitar de la venta** abren los mismos formularios de siempre con el ID puesto; guardar audita y vuelve a la ficha con el aviso (y a la misma página al volver). **🏷️ Oferta temporal** abre su formulario de siempre.
- [ ] **🗑️ Eliminar** pide confirmación; cancelar deja el objeto y vuelve a la ficha; confirmar borra, audita y vuelve a la página donde estaba (si era la última de la página 2, queda en la 1). Si el objeto está a la venta o alguien lo tiene en el inventario, avisa sin borrar ni auditar y deja volver a la ficha. Pulsar confirmar dos veces o abrir una ficha de un objeto ya inexistente avisa sin auditar de más.
- [ ] Crear un objeto desde **➕ Crear objeto** lo guarda con auditoría y abre su ficha; editar o vender avisa a quien sigue el objeto igual que antes. Los botones y formularios de mensajes anteriores al cambio (`paneladmin_cat_*`, incluidos los modales globales con ID y la paginación `paneladmin_cat_pag_N`) siguen funcionando en V2; sin permiso de admin no se abre ninguna pantalla ni se ejecuta nada.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1360-1798891557/` (`1360-01-catalogo-lista`, `1360-02-catalogo-lista-pagina-2`, `1360-03-catalogo-ficha`, `1360-04-catalogo-ficha-agotado`, `1360-05-catalogo-confirmar-eliminar`, `1360-06-catalogo-eliminar-bloqueado`, `1360-07-catalogo-ficha-larga-p1`, `1360-08-catalogo-ficha-larga-p2`, `1360-09-catalogo-ficha-sin-dibujo`, `1360-10-catalogo-inexistente`, `1360-11-catalogo-eliminar-hecho` y `1360-12-catalogo-vacio`, en PNG y HTML).

## T-198 Probar en Discord Ofertas, precios y códigos del /paneladmin (#1361)

- [ ] Abrir `/paneladmin` → 🛒 Catálogo y tienda → **🏷️ Ofertas**: sale en V2 con la cabecera dibujada **OFERTAS TEMPORALES**, los objetos a la venta en filas paginadas de 6 en 6 con su estado (oferta activa con precio rebajado, programada, caducada o sin oferta) y **🏷️ Oferta** en cada una, más **◀ Catálogo**; sin objetos a la venta avisa. **🏷️ Oferta** abre el mismo formulario con el ID del objeto puesto; guardar (también con fechas vacías o en hora de Madrid) audita, avisa a quien sigue el objeto y vuelve a su ficha con el aviso; un descuento 0 quita la oferta y vuelve a la ficha; una fecha no válida o un descuento fuera de rango avisa con vuelta a la ficha sin guardar.
- [ ] Abrir **💱 Precios y recompra**: sale en V2 con una fila por ajuste (recompra, subida por compra, bajada por hora y tope) con su valor y su estado (p. ej. sin recompra o precio fijo con 0 %) y **✏️ Editar**; cada botón abre el formulario de siempre con los cuatro valores, guardar audita y vuelve a precios con el aviso, y un valor fuera de 0-1000 avisa con vuelta sin guardar.
- [ ] Abrir **🎟️ Códigos**: sale en V2 con los códigos en filas paginadas de 6 en 6 con estado (activo, caducado, agotado o desactivado), premio, usos, caducidad y **🚫 Desactivar** por fila (deshabilitado si ya no vale), más **➕ Crear**, **🚫 Desactivar** y **◀ Catálogo**; sin códigos avisa. **🚫 Desactivar** de una fila abre su formulario con el código puesto; guardar audita y vuelve a códigos con el aviso, y repetirlo avisa sin auditar de más. **➕ Crear** acepta fechas vacías o en hora de Madrid, valida las malas con vuelta a códigos y el código nuevo sale arriba. Con una lista larga de premios largos se pagina con ◀ / ▶ sin pasar de 40 componentes ni 4.000 caracteres y una página fuera de rango se ajusta a la última.
- [ ] Los botones y formularios de mensajes anteriores al cambio (`paneladmin_cat_oferta`, `paneladmin_cat_precios`, `paneladmin_cat_codigos`, `paneladmin_cat_codigos_p_N`, `paneladmin_cat_codigo_crear`, `paneladmin_cat_codigo_off` y sus modales) siguen funcionando en V2 o en privado si Discord no deja editarlos; pulsar dos veces seguidas no audita de más y sin permiso de admin no se abre ni se ejecuta nada.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1361/` (`1361-01-ofertas-filas-p1`, `1361-02-ofertas-filas-p2`, `1361-03-ficha-oferta-guardada`, `1361-04-ficha-oferta-quitada`, `1361-05-oferta-error-fecha`, `1361-06-ofertas-vacia`, `1361-07-precios-filas`, `1361-08-precios-guardados`, `1361-09-precios-error`, `1361-10-codigos-estados`, `1361-11-codigos-desactivado`, `1361-12-codigos-creado`, `1361-13-codigos-error-fecha`, `1361-14-codigos-vacio`, `1361-15-codigos-largos-p1` y `1361-15-codigos-largos-ultima`, en PNG y HTML).


## T-199 Probar en Discord Apuestas por secciones del /paneladmin (#1362)

- [ ] Abrir `/paneladmin` → ⚽ Apuestas: sale en V2 con la cabecera dibujada **APUESTAS**, el resumen por apartados (**⏳ Apuestas pendientes** por deporte, **🧾 Quinielas abiertas** con jugadores y bote, **↩️ Caducados (7 días)**) y una fila por acción con su botón: **💸 Liquidar ahora**, **🚦 Límites por jugador**, **🏆 Premios de la liga**, **🧾 Crear quiniela** y **📢 Avisos**; abajo **🔄 Refrescar** y **◀ Panel principal**. Sin partidos se ve «Ninguna.» y «0 partidos sin resultado (reembolsados)».
- [ ] **🧾 Crear quiniela** abre la lista de los 7 deportes en filas, paginada de 6 en 6 con ◀ / ▶ y **◀ Apuestas**; cada fila avisa si ya hay quiniela abierta y su botón **🧾 Crear** crea la jornada (con auditoría) o muestra el aviso de error en V2 con vuelta.
- [ ] **📢 Avisos** enseña en filas **📢 Canal de resultados**, **🔕 No publicar** (deshabilitado si no hay canal), **⏰ Recordatorio por DM** y **⭐ Partido destacado del día**, con sus mismos prompts y formularios; **🚦 Límites** y **🏆 Premios** abren sus modales de siempre y, al guardar válidos, vuelven a Apuestas con su aviso V2 y auditoría (un valor fuera de rango avisa sin guardar).
- [ ] **💸 Liquidar ahora**: con partidos cerrados en la API sale el resultado en V2 (**💸 Pago de apuestas deportivas**) con ganadoras, perdedoras, total, partidos finalizados, quinielas, premios y deportes, **◀ Apuestas**, sin detalle de partidos ni paginación; con otra liquidación en marcha avisa «⏳ Ya hay una liquidación en marcha» con vuelta; si falla (p. ej. falta `ODDS_API_KEY`) o la API no responde sale en V2 sin romper; repetir la pulsación no duplica cobros ni auditoría de más por pasada.
- [ ] Los botones de mensajes anteriores al cambio (`paneladmin_apu_home`, `_apu_liquidar`, `_apu_premios`, `_apu_limites`, `_apu_recordatorio`, `_apu_canal`, `_apu_canal_quitar`, `_apu_destacado`, `_apu_quiniela_<deporte>` y sus modales) siguen funcionando y pasan a V2; sin permiso de admin no se abre ni se ejecuta nada; con los textos y listas al máximo ninguna pantalla pasa de 40 componentes ni 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1362-1798894248/` (`1362-01-apuestas-home`, `1362-02-apuestas-sin-partidos`, `1362-03-crear-quiniela-p1`, `1362-03-crear-quiniela-ultima`, `1362-04-avisos`, `1362-05-avisos-sin-canal`, `1362-06-liquidar-resultado`, `1362-07-liquidar-en-curso` y `1362-08-liquidar-error`, en PNG y HTML).


## T-200 Probar en Discord Plex por secciones del /paneladmin (#1363)

- [ ] Abrir `/paneladmin` → 🎬 Plex, Seerr y comunidad → **🎬 Plex**: sale en V2 con la cabecera dibujada **PLEX Y TAUTULLI** y una fila por cosa con su estado y un solo botón: 🔌 **Conexión** (servidor Tautulli y **Test conexión**), 🔗 **Vínculos** (cuántos y **Abrir ▸**), 📢 **Canales** (novedades, ranking semanal y dónde se puede preguntar, con **Abrir ▸**), 📼 **Historial para los logros** (reproducciones, última sincronización y **Sincronizar**), 🏆 **Trofeos** (**Abrir ▸**) y ⭐ **Reseñas** (**Abrir ▸**); abajo solo **🔄 Refrescar** y **◀ Panel principal**. Sin vínculos dice «Nadie vinculado todavía.» y sin canales permitidos «todos (sin restricción)».
- [ ] **🔗 Vínculos** abre su subpantalla con la lista en líneas de texto normales paginada de 5 en 5 (con 100 vinculados se recorren todas las páginas con ◀ / ▶ y una página fuera de rango se ajusta a la última), **➕ Vincular**, **🗑️ Quitar** y **🔄 Resincronizar IDs**; vincular, desvincular y resincronizar salen en V2 con vuelta a **◀ Vínculos** (también con Tautulli caído, sin dejar de responder) y los desplegables y formularios de siempre.
- [ ] **📢 Canales** abre su subpantalla con tres bloques (**📢 Novedades**, **📣 Ranking semanal** y **📺 Dónde se puede preguntar**) y sus botones justo debajo: **📢 Canal novedades**, **🚫 Desactivar novedades**, **📣 Ranking semanal**, **📺 Permitir canal**, **➖ Quitar canal** y **🧹 Sin restricción**; cada acción guarda, audita y vuelve a **◀ Canales** (pulsar dos veces seguidas no rompe ni duplica de más).
- [ ] **📣 Ranking semanal** (desde Canales) enseña la vista previa, el selector de canal y **📣 Publicar ahora en el canal** (deshabilitado sin canal), cambia de canal y publica con resultado en V2 y vuelta a **◀ Canales**.
- [ ] **📼 Historial** (desde la portada) y **📼 Sincronizar ahora** (desde Trofeos) salen en V2 con **◀ Plex** o **◀ Trofeos** según de donde se pulsaron; con Tautulli caído el título es corto (p. ej. «❌ No se pudo sincronizar el historial») y el mensaje de la excepción va en el detalle. Igual en test de conexión y resincronizar.
- [ ] **🏆 Trofeos** sale en V2 con fichas, biblioteca repasada, idiomas, anime, importación, roles de Gordos y creados por tipo y dificultad, los trofeos de admin en líneas normales paginadas de 5 en 5 y las acciones en bloques con su texto encima (**✍️ Trofeos de admin**: **➕ Crear trofeo** y **🗑️ Borrar trofeo** · **📦 Datos e importación**: **📼 Sincronizar ahora**, **🪙 % de la importación** y **🎌 Bibliotecas de anime** · **🔎 Consultas**: **🎰 Roles de Gordos** y **🔍 Idiomas**) y **Condiciones**; con 25 trofeos de admin se recorren todas las páginas, **🗑️ Borrar trofeo** ofrece 25 opciones por página y borrar uno vuelve con **◀ Trofeos** (repetirlo o un trofeo ya borrado avisa sin romper). **🎌 Bibliotecas de anime**, **🔍 Idiomas**, **🪙 % de la importación** y **➕ Crear trofeo** abren los mismos prompts y formularios y vuelven con su resultado.
- [ ] **⭐ Reseñas** sale en V2 con avisos, tope diario, mínimo de votos, feed de reseñas y contadores; activar/desactivar avisos, cambiar el canal y quitar el canal repintan la pantalla, y los formularios de tope y votos avisan sin guardar valores fuera de rango. **🗑️ Borrar reseña** abre el formulario de título y año, muestra las reseñas en un selector paginado de 25 en 25 (sin perder ninguna si hay más), pide confirmación con el texto entero de la reseña y **🗑️ Sí, borrarla** / **✖️ Cancelar** / **◀ Reseñas**; borrar audita y vuelve a Reseñas, cancelar no borra, y confirmar dos veces o elegir una reseña borrada entre medias avisa sin auditar de más.
- [ ] Los botones, desplegables y formularios de mensajes anteriores al cambio (`paneladmin_plex_*`, `paneladmin_plex_vinculos`, `paneladmin_plex_canales`, `paneladmin_plex_historial_trofeos`, paginación `paneladmin_plex_home_p_N`, `paneladmin_plex_trofeos_p_N`, `paneladmin_plex_trofeo_borrar_p_N`, `paneladmin_plex_trofeo_borrar_select`, `paneladmin_plex_anime_select`, `paneladmin_plex_gordos_rol_N`, `paneladmin_plex_ranking_canal_select`, `paneladmin_plex_resenas_pick`, `paneladmin_plex_resenas_si_<token>` y sus modales) siguen funcionando y pasan a V2 o se abren en privado si Discord no deja editarlos; sin permiso de admin no se abre ninguna pantalla ni se ejecuta nada y todas las pantallas caben en 40 componentes y 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1363-1798896410/` (`1363-01-plex-home`, `1363-02-plex-vinculos`, `1363-03-plex-canales`, `1363-04-plex-home-sin-vinculos`, `1363-05-plex-vinculos-100-p1`, `1363-05-plex-vinculos-100-ultima`, `1363-06-trofeos`, `1363-07-trofeos-25-p1`, `1363-07-trofeos-25-ultima`, `1363-08-trofeo-borrar`, `1363-09-trofeo-borrado`, `1363-10-gordos`, `1363-11-ranking`, `1363-12-anime-prompt`, `1363-13-anime-resultado`, `1363-14-idiomas`, `1363-15-resenas`, `1363-16-resenas-selector`, `1363-17-resenas-confirmar`, `1363-18-resenas-borrada` y `1363-19-test-tautulli-caido`, en PNG y HTML).

## T-201 Probar en Discord Seerr por filas del /paneladmin (#1364)

- [ ] Abrir `/paneladmin` → 🎬 Plex, Seerr y comunidad → 🍿 Seerr: sale en V2 con la cabecera dibujada **SEERR** y una fila por ajuste con su estado y su botón: 🔌 **Conexión** (servidor y si está configurado o falta URL/clave, **🔌 Test conexión**), 🔢 **Límite diario** (valor en `/día` o **0 (sin límite)**, **🔢 Límite diario**), 🔔 **Avisos al llegar** (sí por mencionar en el canal de novedades, por DM o no, **🔕 No avisar** / **🔔 Avisar**) y 📺 **Canales permitidos** (lista o «todos (sin restricción)», **Abrir ▸**), con la atribución debajo y en la última fila solo **🔄 Refrescar** y **◀ Panel principal**. Sin configurar se ve «Servidor Seerr: no configurado».
- [ ] **🔌 Test conexión**: correcto muestra título corto «✅ Conexión con Seerr correcta» con la versión en el detalle y **◀ Seerr**; fallido o sin respuesta muestra «❌ No se pudo conectar con Seerr» con el motivo en el detalle y no en el título; sin configurar explica qué falta (SEERR_URL/SEERR_API_KEY).
- [ ] **🔢 Límite diario** abre el formulario de siempre; guardar 0 lo deja en «sin límite», otro entero lo guarda y audita, y un valor no entero o negativo avisa en V2 con vuelta sin guardar. **🔔 Avisos al llegar** alterna al pulsar, repinta la portada con el botón cambiado y audita cada vez (también pulsado dos veces seguidas).
- [ ] **📺 Canales permitidos** → **Abrir ▸** abre **📺 Canales de Seerr** en V2 con el estado y una fila por acción: **📺 Permitir canal**, **➖ Quitar canal** y **🧹 Sin restricción** (deshabilitadas Quitar y Sin restricción si no hay canales). Permitir abre el prompt V2 con su selector de canal y al elegir uno guarda, audita y vuelve a **◀ Canales**; Quitar abre el modal de siempre y sin elegir canal avisa; Sin restricción vacía la lista, audita y vuelve a **◀ Canales**.
- [ ] Con 100 canales permitidos la portada resume la lista (remite a Canales) y **📺 Canales de Seerr** se pagina con ◀ / ▶ sin pasar de 40 componentes ni 4.000 caracteres y sin perder ninguno. Los botones de mensajes anteriores (`paneladmin_seerr_home`, `paneladmin_seerr_home_p_N`, `paneladmin_seerr_test`, `paneladmin_seerr_limit`, `paneladmin_seerr_avisos`, `paneladmin_seerr_channel_add`, `paneladmin_seerr_channel_remove`, `paneladmin_seerr_channel_clear` y sus modales) siguen funcionando en V2; sin permiso de admin no se abre ni se ejecuta nada.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1364-1798897269/` (`1364-01-seerr-home`, `1364-02-seerr-sin-configurar`, `1364-03-seerr-limite-0`, `1364-04-seerr-canales`, `1364-05-seerr-canales-sin-canales`, `1364-06-seerr-canal-permitir-prompt`, `1364-07-seerr-canal-permitido`, `1364-08-seerr-test-ok`, `1364-09-seerr-test-fallido`, `1364-10-seerr-sin-respuesta`, `1364-11-seerr-sin-configurar-test`, `1364-12-seerr-limite-guardado`, `1364-13-seerr-limite-invalido`, `1364-14-seerr-quitar-canal`, `1364-15-seerr-sin-restriccion`, `1364-16-seerr-avisos-apagados`, `1364-17-seerr-muchos-canales-p1`, `1364-17-seerr-muchos-canales-ultima` y `1364-18-seerr-home-muchos-canales`, en PNG y HTML).

## T-202 Probar en Discord Diagnóstico, TTCL, latencias y alertas del /paneladmin (#1365)

- [ ] Abrir `/paneladmin` → 🩺 Sistema y sonidos → 🩺 Sistema: sale en V2 con la cabecera dibujada **DIAGNÓSTICO DEL BOT** y las secciones **🖥️ Servidor**, **🌐 Externos** y **⚙️ Ajustes** con su icono y color por estado (✅, ⚠️ o ❌), los datos de siempre (uptime, memoria, comandos, guilds, BD, usuarios del banco, logs, último error, Gemini, Odds API, mantenimiento, alertas y ajustes de Duende/Cripto/Tienda/Logros) con los cortos en una línea y el último error debajo de su nombre, el **selector de nivel de log** en su fila y los botones agrupados con encabezado (**📈 Datos**: 💎 TTCL, ⏱️ Latencias, 🔔 Alertas · **🧪 Pruebas**: 🤖 Probar IA, 🔊 Probar voz · **🗄️ Programado**: 💾 Copias, 🕒 Tareas, ✉️ Mensajes) y abajo **🔄 Refrescar** y **◀ Panel principal**. Cambiar el nivel de log lo aplica al momento, audita una vez y repinta con el aviso; dos veces seguidas deja dos pantallas válidas. Con ajustes muy largos se pagina con ◀ / ▶ sin perder datos y con el aviso caben en 40 componentes.
- [ ] **Casos raros del diagnóstico**: si la BD falla, la pantalla sale en rojo con ❌ y el detalle del error; si el último error es muy largo se recorta o pagina sin pasar de 40 componentes ni 4.000 caracteres; sin permiso de admin no se abre ni ejecuta nada; si Discord no deja editar, se abre en un privado V2.
- [ ] **💎 TTCL** sale en bloques (Mercado, Gráfica, Carteras y Actualización) con sus datos y **◀ Sistema**; **⏱️ Latencias** sale en bloque de código con la tabla de los 15 más lentos, el event loop y **🔄 Refrescar** / **◀ Sistema** (en las muestras el dibujante no pinta monoespaciada; el texto del payload sí lleva las tres comillas).
- [ ] **🔔 Alertas** sale en V2 con estado, a quién, canal de respaldo y últimas enviadas, una fila por acción con título, frase corta y botón (**⚙️ Configuración**, **📨 Prueba**, **📊 Resumen semanal**), una fila por categoría con su botón para activarla/silenciarla, y la vista previa del resumen semanal (también con la semana vacía). Alternar una categoría repinta y audita; pulsada dos veces seguidas vuelve al estado anterior. **📨 Probar** dice a cuántos llegó (o si faltan DMs, no hay a quién o falla el envío) en V2 con título corto y vuelta.
- [ ] **🤖 Probar IA** con Gemini correcto, modelo inexistente, sin herramientas o caído y con OpenCode caído: resultado o error en V2 con título corto, motivo debajo y **◀ Sistema**. Con un error muy largo o ajustes largos la pantalla sigue cabiendo en 40 componentes y 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1365-final-v2/` (`1365-01-diagnostico`, `1365-02-diagnostico-db-error`, `1365-03-diagnostico-ultimo-error`, `1365-04-diagnostico-largo-p1`, `1365-04-diagnostico-largo-ultima`, `1365-05-diagnostico-log-cambiado`, `1365-06-ttcl`, `1365-07-latencias`, `1365-08-alertas`, `1365-09-alertas-categoria-silenciada`, `1365-10-alertas-resumen-vacio`, `1365-11-probar-gemini-ok`, `1365-12-probar-gemini-no-existe` y `1365-13-probar-opencode-caido`, en PNG y HTML).

## T-203 Probar en Discord Copias, tareas y mensajes programados del /paneladmin (#1366)

- [ ] Abrir `/paneladmin` → 🩺 Sistema y sonidos → 🩺 Sistema → 💾 **Copias**: sale en V2 con su cabecera dibujada **COPIAS DE SEGURIDAD**, el estado de la copia de hoy (⚠️ todavía no existe o ✅ ya existe), la explicación de las últimas 7 y la automática de las 04:30, una fila por copia con su nombre y tamaño, la fila **💾 Hacer copia ahora** y abajo solo **🔄 Refrescar** y **◀ Sistema**. Sin ninguna copia se ve «Todavía no hay ninguna copia.».
- [ ] **💾 Copias con la de hoy ya existe**: al pulsar **💾 Hacer copia ahora** sale la confirmación «¿Sustituir la copia de hoy?» con **✅ Sustituir la de hoy**, **❌ Cancelar** y **◀ Sistema**; cancelar vuelve a la lista sin auditar, y confirmar hace la copia con `deferUpdate` + `editReply`, audita `backup.manual` con `sustituida: true` y muestra «✅ Copia hecha» con el fichero, KB y ms. Si la copia no pasa la integridad o falla la excepción, el título es corto («❌ La copia no pasó la comprobación» o «❌ No se pudo hacer la copia») y el motivo va en el detalle, con vuelta a **◀ Copias**.
- [ ] **🕒 Tareas** sale en V2 con su cabecera **TAREAS PROGRAMADAS**, una fila por tarea con su estado (⚪ sin ejecutar, ⏳ en curso, ✅ correcta o ❌ fallida con el error), cuándo fue, cuánto tardó y la próxima, **Lanzar ▸** en cada fila y abajo **🔄 Refrescar**, **📄 Exportar** (el CSV sigue como adjunto) y **◀ Sistema**. Con 25 tareas se pagina de 6 en 6 con ◀ / ▶ sin perder ninguna ni sus botones. Pulsar **Lanzar ▸** abre «🕒 ¿Lanzar esta tarea ahora?» con sus avisos (no se repetirá / puede mandar DMs), **▶️ Lanzar** y **Cancelar**; lanzar audita `tarea.manual` y muestra «✅ Tarea lanzada», «⏳ Esa tarea ya está en marcha» (sin auditar) o «❌ La tarea falló» con el error debajo.
- [ ] **✉️ Mensajes** sale en V2 con su cabecera **MENSAJES PROGRAMADOS**: sin pendientes explica cómo programarlos con `/mensaje`; con pendientes muestra una fila por mensaje (número, destino, hora y caracteres, sin el texto) con **🗑️ Cancelar**, paginadas de 6 en 6 si hay más. **🗑️ Cancelar** abre la confirmación «¿Cancelar el mensaje #N?» con destinatario, hora y caracteres (nunca el texto), **🗑️ Sí, cancelar** y **↩️ No, volver** (también desde el desplegable `paneladmin_sis_msgs_cancelar` de un mensaje viejo); solo al confirmar se borra, audita `mensaje.cancelado` y repinta la lista con el aviso, y confirmar dos veces o si ya salió muestra «❌ Ese mensaje ya no está pendiente» sin auditar de más. Con 20 mensajes de destino largo se recorren todas las páginas dentro de 40 componentes y 4.000 caracteres.
- [ ] Los botones, desplegables y formularios de mensajes anteriores al cambio (`paneladmin_sis_copias`, `paneladmin_sis_copia_hacer`, `paneladmin_sis_copia_confirmar`, `paneladmin_sis_tareas`, `paneladmin_sis_tareas_pN`, `paneladmin_sis_tareas_csv`, `paneladmin_sis_tarea_sel` con su valor, `paneladmin_sis_tarea_ok_N`, `paneladmin_sis_msgs`, `paneladmin_sis_msgs_pN`, `paneladmin_sis_msgs_cancelar` y `paneladmin_sis_msgs_cancelar_ok_N`) siguen funcionando en V2; sin permiso de admin no se abre ni se ejecuta nada, y todo cabe en 40 componentes y 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1366-1798901113/` (`1366-01-copias-sin-copias`, `1366-02-copias-con-hoy`, `1366-03-copias-confirmar`, `1366-04-copias-hecha`, `1366-05-copias-no-integra`, `1366-06-copias-error`, `1366-07-tareas-lista`, `1366-08-tareas-confirmar`, `1366-09-tareas-en-curso`, `1366-10-tareas-fallida`, `1366-11-tareas-lanzada`, `1366-12-tareas-25-p1`, `1366-12-tareas-25-ultima`, `1366-13-mensajes-sin-mensajes`, `1366-14-mensajes-lista`, `1366-15-mensajes-confirmar`, `1366-16-mensajes-cancelado`, `1366-17-mensajes-ya-no-pendiente`, `1366-18-mensajes-20-p1` y `1366-18-mensajes-20-ultima`, en PNG y HTML).

## T-204 Probar en Discord Sonidos y propuestas por filas del /paneladmin (#1367)

- [ ] Abrir `/paneladmin` → 🩺 Sistema y sonidos → 🔊 **Sonidos**: sale en V2 con su cabecera dibujada **SONIDOS**, el total de sonidos, formatos, estado del silencio y del caos, y una fila por cosa con su botón (**➕ Subir sonido**, **▶ Probar**, **✏️ Editar**, **🗑️ Borrar**, **🔔 Eventos**, **📊 Más usados**, **📥 Propuestas** y **⚙️ Ajustes**), con **🔄 Refrescar** y **◀ Panel principal** abajo. Sin ningún sonido, Probar, Editar y Borrar salen deshabilitados.
- [ ] **Elegir sonido** (probar, editar, borrar o evento) muestra una fila por sonido con su botón y se pagina de 6 en 6 con ◀ / ▶; con más de 25 sonidos se llega a todos sin perder ninguno. **✏️ Editar** abre las opciones por filas (**Renombrar**, **Cambiar archivo**, **Volumen**, **Categoría** y **Roles**), cada una con su formulario; guardar deja el resultado en V2 con vuelta **◀ Editar sonido**, y un valor fuera de rango (volumen 500, XP negativa, horario 99:00) muestra título corto y el motivo debajo. Si el sonido se borra mientras se edita, pulsar su botón, el desplegable anterior o enviar el formulario avisa «❌ Ese sonido ya no existe» con vuelta a Sonidos.
- [ ] **🗑️ Borrar** pide dos pasos (abrir la pantalla de borrar y pulsar la fila del sonido); al borrar vuelve a Sonidos con «🗑️ Borrado **nombre**.» y, si se pulsa otra vez la fila, avisa de que ya no existe. **▶ Probar** sigue sin editar el mensaje del panel: envía un aviso privado V2 («🔊 Sonando…» o «❌ No se pudo probar» con «Entra en un canal de voz…» si no estás en voz); un nombre con `@everyone` no avisa a nadie.
- [ ] **⚙️ Ajustes** reúne en filas **🌙 Horario de silencio** (con su estado en una línea), **🌐 Sonidos de fuera**, **✨ XP por sonidos** y **🎲 Modo caos** (el botón cambia a activado/desactivado, repinta Sonidos con el aviso y audita `sonidos.caos`). **🔔 Eventos** tiene una fila por evento para elegir o cambiar su sonido y otra para quitarlo (deshabilitada si no tiene), más **⏱️ Intervalo**; asignar repinta Eventos con «✅ **sonido** suena con «evento»». **📊 Más usados** sale en V2 con el ranking y vuelta a Sonidos.
- [ ] **📥 Propuestas** sale en V2 con una fila por propuesta paginada de 6 en 6 y **Revisar ▸**; **👂 Escuchar** adjunta el fichero en privado sin editar el panel, **✅ Aprobar** y **❌ Rechazar** repintan la lista con el aviso y mandan el DM de siempre a quien la propuso. Repetir aprobar o rechazar, abrir una propuesta ya resuelta o usar el desplegable anterior muestra «❌ Esa propuesta ya no está pendiente»; si se borró el fichero de la propuesta, escuchar avisa «❌ No se pudo escuchar la propuesta» con «No encuentro su archivo: recházala o vuelve a revisarla.» y aprobar avisa «❌ No se pudo aprobar la propuesta» con el motivo.
- [ ] Los botones, desplegables y formularios de mensajes anteriores al cambio (`paneladmin_sonidos_home`, `paneladmin_sonidos_home_p_N`, `paneladmin_sonidos_probar/editar/borrar`, sus `*_select`, `paneladmin_sonidos_evento_<evento>`, `paneladmin_sonidos_evento_<evento>_select`, `paneladmin_sonidos_evento_quitar_<evento>`, `paneladmin_sonidos_horario/fuera/xp/caos/intervalo`, `paneladmin_sonidos_prop`, `paneladmin_sonidos_prop_select`, `paneladmin_sonidos_renombrar_<id>`, `paneladmin_sonidos_archivo_<id>`, `paneladmin_sonidos_volumen/categoria/roles_<id>` y sus modales) siguen funcionando en V2 y pasan a V2 desde un mensaje anterior; sin permiso de admin no se abre ni se ejecuta nada, pulsar dos veces seguido deja dos pantallas V2 válidas y todo cabe en 40 componentes y 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1367/` (`1367-01-home-sin-sonidos`, `1367-02-home-con-sonidos`, `1367-03-ajustes`, `1367-04-elegir-editar`, `1367-05-elegir-30-p1`, `1367-05-elegir-30-ultima`, `1367-06-editar-opciones`, `1367-07-editar-renombrado`, `1367-08-volumen-invalido`, `1367-09-sonido-ya-no-existe`, `1367-10-borrado`, `1367-11-eventos`, `1367-12-elegir-evento`, `1367-13-evento-asignado`, `1367-14-ranking`, `1367-15-horario-guardado`, `1367-16-propuestas`, `1367-17-propuesta-detalle`, `1367-18-propuesta-aprobada`, `1367-19-propuesta-ya-resuelta`, `1367-20-propuesta-sin-fichero`, `1367-21-propuestas-25-p1`, `1367-21-propuestas-25-ultima` y `1367-22-probar-sin-voz`, en PNG y HTML).

## T-205 Probar en Discord Pase de batalla por filas del /paneladmin (#1368)

- [ ] Abrir `/paneladmin` → 📈 Niveles y pase → 🛡️ **Pase**: sale en V2 con su cabecera dibujada **PASE DE BATALLA** y una fila por cosa con su botón (**🟢 Pase activo** / **🔴 Pase desactivado** con **⏸️ Desactivar** / **▶️ Activar**, **📊 Topes diarios** en una línea por categoría con **📊 Cambiar un tope**, **📈 XP por nivel** con **📈 XP por nivel**, **📢 Anuncios de nivel** con su selector de canal y **🎒 Objetos por nivel** con **🎒 Objetos**), con **🔄 Refrescar** y **◀ Panel principal** abajo.
- [ ] Con el pase desactivado se ve «🔴 Pase desactivado» y el botón **▶️ Activar**; al pulsarlo se guarda el ajuste, audita `pase.activo` y repinta con «🟢 Pase activo». Con un tope en 0 se ve «**0** XP/día (por defecto 120)» y el formulario lo guarda en 0 sin cambiarlo a otro número.
- [ ] **📊 Cambiar un tope** abre en privado el prompt V2 **📊 Cambiar un tope diario** con el desplegable de categorías y **◀ Pase**; elegir una abre su formulario con el valor actual, y guardar deja «✅ Tope guardado» con el detalle y vuelta **◀ Pase**. Un valor no entero o fuera de 0–100000 muestra «❌ Tope no válido» con el motivo debajo y no cambia el ajuste; una categoría desconocida en el desplegable o en un formulario antiguo muestra «❌ Esa categoría no existe».
- [ ] **📈 XP por nivel** abre el formulario con la base y el paso actuales; guardar deja «✅ Curva guardada», audita `pase.curva` y la portada enseña los valores nuevos con «(por defecto 280 y 40)» si cambian. Fuera de rango (base 0, paso 1001) muestra «❌ Curva no válida» con el detalle. **🎒 Objetos** guarda «nivel:objeto» con su nombre actual, rechaza un nivel que no existe («El nivel 21 no existe: del 1 al 20.»), un objeto desconocido o un formato malo con «❌ Objetos no válidos» y el motivo debajo, y vacío los quita (la portada muestra «ninguno»).
- [ ] El selector **📢 Anuncios de nivel** guarda el canal (o lo quita) y audita `pase.canal`; la portada muestra `<#canal>` o «no se anuncian». Los botones, desplegables y formularios de mensajes anteriores (`paneladmin_pase_home`, `paneladmin_pase_activo`, `paneladmin_pase_topes`, `paneladmin_pase_curva`, `paneladmin_pase_objetos`, `paneladmin_pase_tope_sel`, `paneladmin_pase_canal_select` y los tres modales) siguen funcionando, pasan a V2 desde un mensaje antiguo; pulsar dos veces deja pantallas válidas y sin permiso de admin no se abre ni se ejecuta nada; todo cabe en 40 componentes y 4.000 caracteres.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1368/` (`1368-01-home`, `1368-02-pase-desactivado`, `1368-03-tope-0`, `1368-04-cambiar-tope-prompt`, `1368-05-tope-guardado`, `1368-06-tope-invalido`, `1368-07-curva-guardada`, `1368-08-curva-invalida`, `1368-09-objetos-guardados`, `1368-10-objetos-nivel-inexistente`, `1368-11-categoria-desconocida`, `1368-12-canal-elegido` y `1368-13-home-vacio`, en PNG y HTML).

## T-206 Probar en Discord las cabeceras dibujadas de todas las secciones (#1345)

- [ ] Recorrer las cabeceras dibujadas de la portada, las intermedias y todas las secciones y subpantallas (🏦 Banco y economía, 📈 Niveles y pase y sus Configuración/Ignorados/Recompensas/Usuarios/Ventajas, 🛒 Catálogo y tienda, ⚽ Apuestas, 🎬 Plex y sus subpantallas, 🍿 Seerr, ⚙️ Configuración global, 🩺 Sistema, 🔊 Sonidos, 🛡️ Pase y ⚠️ Moderación): cada una es fija (sin animación), con el icono de su sección a la derecha, el nombre del servidor debajo y el título y el subtítulo enteros, **sin «…»** (en especial la portada de Sonidos dice «Subir, probar, editar y ajustar los sonidos del servidor» entero). Con un servidor sin nombre no deja la línea vacía y con un nombre muy largo lo recorta sin romper la cabecera.
- [ ] Si el dibujo falla, cada pantalla sale sin imagen pero con su título en texto, su contenido y sus filas; no se queda «pensando…» ni sin responder. Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1369/` (`1369-00-cabecera-*`, PNG de todas las secciones y de Sonidos).

## T-207 Probar en Discord el remate del /paneladmin (#1369)

- [ ] Abrir `/paneladmin` y recorrer **⚙️ Config Global → 🏆 Semanal**: sale en V2 con la cabecera dibujada **CLASIFICACIÓN SEMANAL**, el canal (o «Ninguno: no se publica ni se paga nada»), los premios general y por categoría, la última semana y quién ganaría si fuera ahora, con **📢 Canal** (prompt V2 con su selector y **◀ Semanal**), **🔕 Quitar canal** (deshabilitado sin canal), **🪙 Premio general**, **🪙 Por categoría** y **⚙️ Config Global**; elegir canal, quitar canal, guardar el premio general (válido y fuera de rango) y los premios por categoría (válidos, vacíos y con valor inválido) guardan, auditan y devuelven el resultado en V2 con vuelta.
- [ ] En `🩺 Sistema` → `🔔 Alertas` → **📊 Resumen semanal** la vista previa sale en V2 con los mismos datos que el DM (errores, comandos más usados, Gemini, Odds API y aviso de logs rotados si toca) y **◀ Alertas**, sin embeds antiguos. En `⚙️ Config Global → 🎁 Sorteos`, **➕ Nuevo sorteo** enseña el borrador en V2 con **✅ Publicar sin requisitos**, **🎯 Añadir requisitos** y **❌ Cancelar**; al descartarlo sale «❌ Sorteo descartado» en V2 con **◀ Sorteos** y no se crea nada.
- [ ] Comprobar que los prompts de canal, rol y persona salen en V2 con su selector y su botón de vuelta: **📢 Elegir** del canal de anuncios de Niveles, canal y rol sin XP de Ignorados, el selector de rol al añadir una recompensa, **➕ Añadir** apodo, vincular/novedades/canal/anime de Plex y **📢 Canal** de Apuestas; ninguno depende ya de embeds ni de `content` clásico. Los avisos y errores de solo texto siguen saliendo en privado como antes, los adjuntos (CSV de Tareas, prueba de voz) se mandan igual y un mensaje del panel abierto antes del cambio pasa a V2 o se abre en privado si Discord no deja editarlo; sin permiso de admin no se ejecuta nada.
- [ ] Muestras sacadas del código en `/var/tmp/dev/opencode/muestras-1369/` (`1369-01-semanal-home` a `1369-15-prompt-canal-apuestas`, además de las cabeceras `1369-00-cabecera-*`, en PNG y HTML).
