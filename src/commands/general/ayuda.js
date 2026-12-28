const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const { CATALOG } = require("../../systems/achievementsSystem");
const log = require("../../core/logger").createLogger("ayuda");
const { esAdmin } = require("../../core/permisos");

// Guía del bot dentro de Discord. El contenido sigue a docs/FUNCIONALIDADES.md: si se
// añade o cambia un comando, actualizar las dos cosas.
const SECCIONES = {
    duende: {
        boton: "Duende",
        emoji: "🧙",
        titulo: "El Duende e IA",
        texto: [
            '**Hablar con el Duende**: escribe "duende" o menciónale y responde siempre. A veces se mete solo en la conversación, ve las imágenes que mandas y puede responder por voz si estás en un canal de voz.',
            'Puede mirar datos reales: tu nivel, saldo, logros, precio de TTCL y, en los canales permitidos, Plex y Seerr ("¿qué ha visto Raúl esta semana?", "pídeme Dune").',
            "`/duende` — un panel con 💬 Hablar, 🧠 Recuerdos (anotar, olvidar y ver lo que sabe de ti; los admins, de cualquiera) y 🎭 Personalidad del canal. Con `silencio:callar [minutos]` lo calla en el canal (y `silencio:levantar` lo despierta).",
            "`/ia prompt [agente] [generar_imagen]` — asistentes especializados (técnico, creativo, profesor, coach…).",
            "`/imagen descripcion [imagen1..5] [estilo]` — genera o edita imágenes (con 🔁 Otra versión; el Duende también dibuja si se lo pides en el chat). `/imagenes` lista las tuyas.",
            "`/resumen [mensajes]` — el Duende te resume lo que se ha hablado en el canal.",
            "`/bola8 pregunta` — la bola 8 mágica.",
        ],
    },
    voz: {
        boton: "Voz",
        emoji: "🎙️",
        titulo: "Voz",
        texto: [
            "`/voz` — el panel público de voz del canal en Components V2: enseña dónde está el bot y hasta cuándo, y permite **🔌 Entrar** a tu canal 30 minutos, **📍 Elegir** canal y duración (4 horas desde el nivel 12), **+30 min**, **+2 h** y **🔌 Salir**. **✍️ Decir** abre un formulario para leer en voz alta (texto de hasta 500 caracteres, voz, velocidad, efecto —sin efecto por defecto, robot, eco, ardilla o voz grave— y un sonido del panel opcional que suena justo antes escribiendo su nombre, sin distinguir mayúsculas ni tildes; respeta los roles del sonido y no cuenta como uso ni XP; si no existe, es ambiguo o no puedes usarlo avisa en privado sin leer nada; por defecto tu voz guardada o, si no, la del servidor), **🎧 Probar** abre el mismo formulario y te manda la frase en privado con su audio (con el efecto elegido y diciendo qué sonido irá delante si lo hay) y **▶ Soltar en el canal** (no suena ni se encola hasta confirmar; es solo para ti, caduca a los 10 minutos y al soltarla aplica las reglas de una lectura nueva; la prueba no cuenta como última lectura de 🔁 Repetir hasta soltarla; tanto al enviar ✍️ Decir como al soltar la prueba sale **💾 Guardar como sonido** para guardar esa lectura (con su efecto si lo tiene) en `/sonidos` con un nombre, directamente si eres admin o como propuesta si no, con los mismos topes de nombre, tamaño y propuestas), **⭐ Frases** guarda en privado hasta 10 frases con nombre por persona y servidor y las lanza sin escribirlas (solo las ves, lanzas y borras tú; al lanzarlas se aplican las reglas de ✍️ Decir y suena tu voz guardada o la del servidor, sin efecto), **🔁 Repetir** vuelve a encolar la última lectura de `/voz` del servidor con su mismo texto, voz, velocidad, efecto y sonido delantero durante 10 minutos (la puede pulsar cualquiera en el canal del bot; queda a nombre de quien pulsa y no se duplica si ya está en cola), **⚙️ Mi voz** guarda en privado tu voz favorita para ✍️ Decir o la quita para volver a la del servidor, **📋 Cola** enseña en privado las lecturas en espera (autor y principio de cada texto) y deja saltar una lectura concreta (quien la pidió o un admin), **🎵 Sonidos** publica el panel de `/sonidos`, **💬 Conversación** habla contigo por turnos y gratis (Vosk local + Duende + voz; por defecto te escucha a ti, o eliges a otra persona de tu canal en el formulario; corta tras 5 min sin hablar y a los 30 min como máximo; si `DUENDE_LIVE_MODEL` está activado usa la conversación en directo con modo, «solo con» y tertulia) y se cuelga con el mismo botón, que pasa a **📞 Colgar**; y **🛡️ Guardia** la pone en tu canal o en uno elegido (ventaja de nivel 20; misma regla que en `/duende`, en privado) y, si ya está puesta, deja moverla o dejarla.",
            "`/sonidos` — el panel de sonidos del servidor: 20 por página, selector de categoría, aleatorio, MyInstants y ⚙️ Opciones (Mi entrada, Favoritos, Escuchar, Decir, YouTube y Proponer archivo). Pulsas uno y el bot lo reproduce en tu canal de voz o en el donde esté conectado desde `/voz` (varios pueden sonar a la vez). Los sube un admin en `/paneladmin` → 🔊 Sonidos.",
        ],
    },
    progresion: {
        boton: "Niveles",
        emoji: "📈",
        titulo: "Niveles, rachas y logros",
        abrir: [
            ["perfil", "perfil", "Perfil", "👤"],
            ["perfil", "logros", "Logros", "🏅"],
            ["perfil", "rankings", "Rankings", "🏆"],
            ["perfil", "ajustes", "Mis ajustes", "⚙️"],
            ["perfil", "pase", "Pase", "🛡️"],
        ],
        texto: [
            "Ganas XP escribiendo (una vez cada 15 s) y en voz (5 XP/min, sin mute y con alguien más en el canal). Al subir de nivel desbloqueas rangos y roles.",
            "**Racha diaria**: cada día seguido ganando XP suma +2 % de XP (hasta +50 %). Te aviso por DM si está en peligro o si la pierdes, y se guarda tu mejor racha (🏆 Rankings → 🔥 Rachas).",
            "`/perfil [usuario] [seccion]` — todo lo tuyo (o de otra persona) en pestañas: 👤 Perfil (nivel, progreso, rango, racha y recompensas de nivel) · 💰 Economía · 🎲 Juegos · 🏅 Logros · 🏆 Rankings. Con Plex vinculado, 👤 Perfil → 🍿 Plex: tus horas, en qué idiomas lo ves y lo que te falta poco. También con clic derecho (o mantener pulsado en el móvil) en una persona → Apps → **Ver perfil**: abre su perfil en privado con las mismas pestañas (sobre un bot avisa de que los bots no tienen perfil) y vale el mismo permiso que `/perfil`.",
            `**Logros**: ${CATALOG.length}, con recompensa en monedas; en 🏅 Logros se ven (también los secretos), se filtran por categoría o dificultad, y su premio se cobra solo al conseguirlos. Los de 🍿 Plex (horas vistas, películas, series, anime, maratones...) cuentan lo que ves si tienes la cuenta de Plex vinculada; además hay **trofeos** por terminar cada temporada, serie o saga, por géneros, directores y décadas, y los que crean los admins (algunos con fechas, como eventos), con lo raros que son; **por idioma**: en inglés, VOSE o castellano, y el anime doblado o en japonés con subtítulos; y **sociales**: la misma película que otro el mismo día, verlo en cuanto llega a Plex o ser el primero en ver un estreno. Cada uno tiene dificultad: 🟢 Fácil, 🟡 Normal o 🎰 Gordo del Plex (con rol al llegar a 1, 5 y 10, si los admins lo ponen). Lo que sale al importar tu historial da menos monedas. Con 🍿 Ocultar mis logros de Plex no se anuncian ni los ven los demás.`,
            "`/perfil` → ⚙️ Mis ajustes — elige qué avisos te manda el bot por DM o apágalos todos con 🌙 no molestar. Las alertas de administración no se pueden apagar.",
            '`/recordar nuevo cuando texto` te deja un aviso por DM a una hora ("18:30", "mañana 09:00", "en 45 min"; hasta 24 h) y `/recordar lista` los enseña y los borra.',
            "`/perfil` → ⚙️ Mis ajustes → 🎂 Cumpleaños: guarda tu cumpleaños (sin año; por servidor), ve los próximos cinco y bórralo; el bot te felicita en su canal.",
            "`/encuesta pregunta opcion1 opcion2 [..opcion5] [horas]` — una encuesta con un botón por opción y el recuento en vivo (se cierra a las 24 h, o cuando la cierra quien la creó). `/sugerencia` — envía una idea al buzón del servidor, con 👍 y 👎; un admin la acepta o la descarta y te avisa por DM.",
            "🎫 **Tickets**: en el canal de soporte, 🎫 Abrir ticket (eliges la categoría y cuentas qué pasa) crea un hilo privado solo para ti y el staff. Lo cierras tú o el staff con 🔒 Cerrar ticket, y la conversación queda guardada. Uno abierto a la vez y una hora de espera tras cerrarlo.",
            "`/perfil` → ⚙️ Mis ajustes → ✏️ Presentación: una frase sobre ti (hasta 150) que sale en 👤 Perfil; vacía se borra. También con ✏️ Presentación en tu perfil.",
            "**Rankings**: nivel, riqueza, casino, logros, TTCL, 🍿 Plex (logros, Gordos, políglota y horas) y ⚽ apostadores (beneficio, acierto y racha), 🔥 rachas, 📅 la clasificación de esta semana, 🗓️ ganadores de las últimas semanas y 🏦 patrimonio neto, con un menú. En 💰 Economía puedes ocultar tu dinero: los demás no lo verán ni en tu perfil ni en los rankings de dinero. En 👤 Perfil, aviso del domingo si vas primero en la clasificación.",
            "`/perfil` → **Más** → 🛡️ Pase (solo en tu perfil y en privado) — el pase de batalla de la temporada (15 días): cada cosa que haces (escribir, voz, casino, cripto, apuestas, tienda, completar un logro) da XP con un tope diario, y cada nivel da monedas y a veces un objeto, que se cobran solos al subir de nivel. Cada día hay 3 misiones que dan XP extra (y un bonus y una racha si haces las tres seguidas), también ganar retos suma, y puedes ver tus topes del día, tu posición y las temporadas pasadas. El último día de la temporada un aviso recuerda el cierre y que las recompensas se cobran solas.",
        ],
    },
    plex: {
        boton: "Plex",
        emoji: "🍿",
        titulo: "Plex",
        abrir: [["plex", "", "Plex", "🍿"]],
        texto: [
            "`/plex` — todo lo de Plex en un panel: 🎬 Sesión de cine (una peli o serie a una hora, con recordatorio 10 minutos antes y botones para apuntarse), 🎯 Para ti (recomendaciones según lo que has visto, con 📥 para pedirlas a Seerr), 🎞️ Wrapped (del mes y, en enero, del año) y 🏅 Mi Plex, 📡 Ahora (qué se ve en este momento), 🗓️ Estrenos de la semana, 🏆 Campeones del ranking semanal y 📥 Mis pedidos de Seerr (para cancelarlos). Las sesiones de cine pueden tener varias películas para votar, sugerencias para el grupo y repetirse cada semana.",
            "**Wrapped mensual**: el día 1 de cada mes te llega por DM tu resumen del mes anterior. Es privado: nadie más lo ve.",
            "Si tu cuenta de Plex no está vinculada, el panel lo indica; con la vinculación, tus horas, logros y recomendaciones salen de tu propio historial.",
        ],
    },
    economia: {
        boton: "Economía",
        emoji: "💰",
        titulo: "Economía",
        abrir: [
            ["perfil", "eco", "Economía", "💰"],
            ["tienda", "catalogo", "Tienda", "🛒"],
        ],
        texto: [
            "Empiezas con **1.000 monedas** en 💵 efectivo. Se juega y se compra con el **efectivo**; el 🏦 **banco** es el sitio seguro (hay que sacar el dinero para gastarlo).",
            "`/perfil` → 💰 Economía: 🏦 Ingresar · 💵 Sacar · 💸 Transferir · 📜 Movimientos (con filtro y exportar a CSV) · 🛡️ Límite de pérdidas (un tope que te pones tú en el casino, las apuestas y los retos), más lo ganado en el casino y tu cartera cripto. En el casino, la tienda y la cripto también hay un botón 💵 Sacar del banco.",
            "`/tienda` — un panel con pestañas: 🛒 Catálogo (compra con los botones, filtra por categoría y rareza, o busca por nombre), 🎒 Inventario (tus objetos, con un botón para usarlos: los de rol te dan un rol, los consumibles un efecto) y 🧾 Mis compras. También 🏷️ Mercado (vende y compra objetos entre jugadores), 🎁 Gestionar en el inventario (regalar, vender a la tienda), ⭐ lista de deseos con aviso por DM y 🎟️ Canjear códigos.",
            "📋 **Encargos semanales** en `/perfil` → 💰 Economía: cada lunes, tres retos (fácil, medio y difícil) como ganar en el casino, acertar apuestas, trabajar o pasar rato en voz. Avanzan solos con lo que haces y se cobran solos al completarlos (de 100 a 500 🪙). Los que no completes caducan el domingo, sin penalización.",
            "`/prestamo proponer usuario cantidad interes dias` — 🤝 presta dinero de tu banco a otra persona (hasta el 25 % de tu banco, interés de 0 a 50 % y de 1 a 30 días); le llega por DM para aceptar o rechazar. Al vencer, el bot cobra solo (banco y luego efectivo) y lo que falte queda como deuda. `/prestamo ver` para pagar antes o ver los tuyos.",
            "`/subastas` — 🔨 la casa de subastas: subasta un objeto de tu inventario (precio de salida, incremento mínimo y 24 o 48 h) o puja con tu efectivo; si te superan, te lo devuelven al momento y te aviso por DM. Una puja en los 2 últimos minutos alarga el cierre. El ganador recibe el objeto y el vendedor el dinero menos un 5 %.",
            "`/perfil` → 💰 Economía → **📨 Invitaciones** — cuando alguien entra con tu enlace de invitación y se queda (7 días y nivel 5), cobras 500 🪙, con premios extra a los 5, 10 y 25 invitados. Ves tus invitados, los pendientes y quién invita más.",
            "`/loteria` — 🎟️ la lotería semanal: compra boletos de 4 números del 1 al 20 (al azar o eligiéndolos, con efectivo y un tope por persona). El domingo a las 21:00 se sortea: quien acierta los 4 se lleva el bote (a partes iguales si hay varios); si nadie acierta, se acumula. Al sortear se suma una parte del bote de impuestos.",
        ],
    },
    casino: {
        boton: "Casino",
        emoji: "🎰",
        titulo: "Casino",
        abrir: [
            ["casino", "juegos", "Juegos", "🎰"],
            ["casino", "salas", "Salas", "🃏"],
            ["casino", "lomio", "Lo mío", "📋"],
        ],
        texto: [
            "`/casino` — todo lo que es apostar monedas, en cinco pestañas: 🎰 Juegos · 🃏 Salas · ⚽ Apuestas · ⚔️ Retos · 📋 Lo mío.",
            "**🃏 Salas** (`/casino` → 🃏 Salas): **🎱 Bingo** abre una sala en el canal (de 2 a 6 jugadores, con la entrada del servidor, que forma el bote; cada uno recibe un cartón de 5×5, el bot canta una bola cada 3 segundos y marca solo, y gana quien complete el cartón entero; si no entra nadie más en 2 minutos, se devuelve la entrada). **🃏 Póker** pide en un formulario las fichas con las que te sientas (de 1.000 a 10.000; 2.000 si no se tocan) y abre una mesa de Texas hold'em en el canal (de 2 a 6, ciegas 50/100): al levantarte cobras las fichas, 45 segundos por turno y tus cartas se ven en privado. **🏇 Carreras** enseña en privado la carrera abierta para apostar a un caballo antes de la salida (cuota fija; una apuesta por carrera) y las últimas. **🏆 Torneo** enseña el torneo de casino en marcha, con su botón de inscribirse (la inscripción forma el bote y se reparte 50 % / 30 % / 20 %).",
            "Cada sala conserva su permiso por canal y rol (`bingo`, `poker`, `carreras` y `torneo`) además del de `casino`; si una sala está apagada o restringida, no se abre desde otro canal y sus botones tampoco funcionan ahí.",
            "**Juegos**: blackjack (×2, blackjack ×2,5; con seguro, rendirse y 💡 consejo), tragaperras con jackpot (y tirada automática), ruleta (×2 · docenas ×3 · número ×36), adivinar la carta (hasta ×20), rasca y gana (×2 a ×50) y piedra, papel o tijera (×2).",
            "**Ruleta**: también a **calle** (3 números de una fila del tapete, ×12). **Piedra, papel o tijera** se puede jugar **al mejor de 3** (misma apuesta, gana quien llegue a 2 manos). Tras ganar, 🎲 **Doble o nada**: te juegas la ganancia a cara o cruz (solo una vez por victoria).",
            "🔒 **Autoexclusión**: desde el resumen del casino puedes bloquearte el casino 1 día, 1 semana o 1 mes; no se puede levantar antes de tiempo. Los admins pueden poner un tope de apuesta y un cooldown propios a cada juego.",
            "Eliges juego e importe con botones; al acabar: 🔄 Repetir · 🎲 Otra apuesta · 📊 Stats · ◀ Casino.",
            "📋 **Lo mío** junta tus jugadas y tus estadísticas: ⏳ En juego, 📋 Resueltas y 📊 Stats (casino, apuestas, retos y póker) en la misma pestaña.",
            "Una partida sin tocar 15 min se da por perdida; si el bot se reinicia a mitad, se te devuelve lo apostado.",
        ],
    },
    apuestas: {
        boton: "Apuestas",
        emoji: "⚽",
        titulo: "Apuestas deportivas y retos",
        abrir: [
            ["casino", "apuestas", "Apuestas", "⚽"],
            ["casino", "retos", "Retos", "⚔️"],
            ["casino", "lomio", "Lo mío", "📋"],
        ],
        texto: [
            "Partidos reales de LaLiga, Premier y Champions con cuotas reales: `/casino` → ⚽ Apuestas. También al **🎯 marcador exacto**: si lo aciertas, ×8 lo apostado.",
            "**Quiniela** de la jornada (botón 🧾): el 90 % del bote se reparte entre quien más acierte (mínimo la mitad de aciertos; si nadie llega, se devuelve lo apostado). Puedes rellenar los favoritos con un botón, y lo que eliges se guarda como borrador. En la 🏅 Liga hay una clasificación por competición.",
            "**⚔️ Retos** (`/casino` → ⚔️): apuesta contra otra persona a un partido («a que gana el Betis»; el otro va con lo contrario), un duelo de piedra-papel-tijera, dados o blackjack, o una **porra** con opciones que resuelve un admin. El dinero se guarda hasta que se resuelve y el ganador se lo lleva todo; si nadie acepta en 24 h, se devuelve. Los duelos pueden ser **abiertos** (lo acepta el primero), **al mejor de 3**, se pueden **rendir** y, en blackjack, **doblar**, y al acabar puedes pedir la **🔁 revancha**; el rival puede hacer una **💬 contraoferta** de cantidad, y puedes **🚫 bloquear** a quien te reta o ver tu **🆚 cara a cara** con alguien. Te aviso por DM cuando te toca jugar y cuando un reto está a punto de caducar. Las porras pueden cerrarse solas a una hora.",
            "**Lo mío** (`/casino` → 📋): lo que tienes en juego (cuánto, lo que podrías cobrar y tu beneficio del mes), con tus pronósticos de la quiniela, tus 🧩 combinadas y los aciertos que llevas, y lo ya resuelto. Una apuesta a un partido que aún no ha empezado se puede ↩️ cancelar, con un 10 % de comisión (una combinada, sin comisión). Ahí mismo: 🔁 repetir tu última apuesta, 📤 exportarlas a CSV, 📊 Stats (casino, apuestas, retos y póker) y tus 🔔 alertas de cuota (el botón 🔔 está en la ficha de cada partido).",
            "`/perfil` → ⚙️ Mis ajustes → ⭐ Equipos favoritos — sigue hasta 10 equipos y te aviso por DM cuando aparece un partido suyo, con la hora y las cuotas 1X2. Ese aviso se apaga en 🔔 Avisos por DM.",
            "Se pagan solas cada hora cuando acaban los partidos, y te aviso por DM si ganas.",
        ],
    },
    cripto: {
        boton: "Cripto",
        emoji: "📊",
        titulo: "Cripto",
        abrir: [["cripto", "", "Cripto", "📊"]],
        texto: [
            "`/cripto` — panel con precios, gráficos, compra, venta (por porcentaje o por monedas), cartera e historial, y 🔔 órdenes: alertas de precio por DM, stop-loss y compra recurrente de TTCL.",
            "**$TTCL**, la moneda del servidor: su precio sube cuando se compra y baja cuando se vende.",
        ],
    },
    elecciones: {
        boton: "Elecciones",
        emoji: "🗳️",
        titulo: "Elecciones a la presidencia",
        texto: [
            "🗳️ **Elecciones a la presidencia**: cuando un admin las abre, `/elecciones inscribirse` (o 🙋 en el panel) para presentarte. En las primarias pasan los 4 más votados; los finalistas escriben su programa (`/elecciones programa`), que te llega por DM al empezar las generales. Al votar eliges si tu voto es 🔒 secreto o 📢 público. `/elecciones estado` te dice en qué fase están.",
            "👑 `/presidente` — los poderes de quien gana, durante su mandato: `mover`, `desconectar`, `silenciar` y `ensordecer` en voz (nunca a admins ni staff, y con un máximo de minutos), `liberar`, y `crear-canal` / `borrar-canal` en su categoría. `/presidente estado` lo puede ver cualquiera.",
        ],
    },
    admin: {
        boton: "Admin",
        emoji: "🛠️",
        titulo: "Administración",
        soloAdmin: true,
        abrir: [["paneladmin", "", "Panel admin", "🛠️"]],
        texto: [
            "`/paneladmin` — todo en un panel: banco, niveles y XP, configuración (Duende, cripto, casino, tienda, logros, permisos de comandos), ⚽ Apuestas (liquidar ahora, crear quinielas, premios de la liga, límites), 🛒 Catálogo (objetos y lo que está a la venta), 🔊 Sonidos (subir, editar, volumen, roles, horario y eventos), 🩺 Sistema (diagnóstico, TTCL, nivel de log), Plex, Seerr y auditoría.",
            "`/duende` → 🎭 Personalidad — los admins añaden, quitan y eligen las personalidades del canal.",
            "`/avisar usuario motivo` — staff (Moderar miembros, admins o el rol de staff): avisa a alguien con un motivo; le llega por DM y suma un strike que caduca a los 90 días. Al llegar a 3, 5, 7 y 10 se avisa a los admins con la medida sugerida, pero el bot no sanciona solo. Se consultan y retiran en /paneladmin → ⚙️ Config Global → ⚠️ Moderación.",
            "`/calendario` — lo que hay programado en el servidor: sesiones de cine, cumpleaños, partidos, el cierre de las quinielas y los eventos que añaden los admins. Por semanas o por meses, con ◀ ▶ y el detalle de cada uno (con enlace al mensaje si lo hay). Las horas salen en la tuya. Los admins lo configuran en /paneladmin → ⚙️ Config Global → 📅 Calendario.",
            "`/mensaje [usuario] [canal]` — manda un DM de parte del bot a alguien (`usuario`) o publica el texto en un canal (`canal`, sin menciones que notifiquen): escribes el texto en un formulario y se manda tal cual. Solo admins; cada envío queda en la auditoría. Con `cuando` (DD/MM/AAAA HH:MM, hora de Madrid) el DM sale más tarde; se cancela en /paneladmin → 🩺 Sistema → ✉️ Mensajes.",
        ],
    },
};

function seccionesVisibles(interaction) {
    return Object.entries(SECCIONES).filter(([, s]) => !s.soloAdmin || esAdmin(interaction));
}

function botones(interaction, activa) {
    const secciones = seccionesVisibles(interaction);
    const todos = [
        new ButtonBuilder()
            .setCustomId("ayuda_inicio")
            .setLabel("Inicio")
            .setEmoji("🏠")
            .setStyle(activa ? ButtonStyle.Secondary : ButtonStyle.Primary),
        ...secciones.map(([id, s]) =>
            new ButtonBuilder()
                .setCustomId(`ayuda_${id}`)
                .setLabel(s.boton)
                .setEmoji(s.emoji)
                .setStyle(id === activa ? ButtonStyle.Primary : ButtonStyle.Secondary),
        ),
    ];
    const filas = [];
    for (let i = 0; i < todos.length; i += 5) filas.push(new ActionRowBuilder().addComponents(todos.slice(i, i + 5)));
    // En una sección, una fila con sus paneles: cada botón abre el comando como si se hubiera escrito.
    const abrir = activa && SECCIONES[activa].abrir;
    if (abrir) {
        filas.push(
            new ActionRowBuilder().addComponents(
                abrir.map(([cmd, sec, texto, emoji]) =>
                    new ButtonBuilder()
                        .setCustomId(`ayuda_abrir_${cmd}_${sec}`)
                        .setLabel(`Abrir ${texto}`)
                        .setEmoji(emoji)
                        .setStyle(ButtonStyle.Success),
                ),
            ),
        );
    }
    return filas;
}

// Abre el panel de /cmd [seccion] como respuesta nueva, con quien pulsa como dueño. La interacción del botón hace de
// la del comando: se le cambian las opciones y deja de ser un botón (para que el comando responda y no edite la ayuda).
async function abrirPanel(client, interaction, cmd, sec) {
    const comando = client.slashCommands?.get(cmd);
    if (!comando) {
        await interaction.reply({ content: `No encuentro /${cmd}.`, flags: MessageFlags.Ephemeral });
        return;
    }
    const acl = guildSettings.isCommandAllowed(interaction, cmd);
    if (!acl.ok) {
        await interaction.reply({ content: acl.message || "⛔ Acción no permitida aquí.", flags: MessageFlags.Ephemeral });
        return;
    }
    const falsa = Object.create(interaction);
    falsa.commandName = cmd;
    falsa.isButton = () => false;
    falsa.isChatInputCommand = () => true;
    falsa.options = {
        getString: (nombre) => (nombre === "seccion" && sec) || null,
        getSubcommand: () => sec || null,
        getUser: () => null,
        getBoolean: () => null,
        getInteger: () => null,
        getNumber: () => null,
    };
    log.info(`Abre /${cmd}${sec ? ` ${sec}` : ""} desde la ayuda · ${interaction.user?.tag}`);
    await comando.run(client, falsa);
}

function embedInicio(interaction) {
    return new EmbedBuilder()
        .setTitle("🤖 Guía de El Duende")
        .setDescription(
            "Pulsa una sección para ver sus comandos y abrir sus paneles.\n\n" +
                seccionesVisibles(interaction)
                    .map(([, s]) => `${s.emoji} **${s.titulo}**`)
                    .join("\n") +
                "\n\n`/ping` — comprobar que el bot responde · `/ayuda` — volver aquí",
        )
        .setColor(0x00b894);
}

function embedSeccion(id) {
    const s = SECCIONES[id];
    return new EmbedBuilder()
        .setTitle(`${s.emoji} ${s.titulo}`)
        .setDescription(s.texto.map((l) => `• ${l}`).join("\n\n"))
        .setColor(0x00b894);
}

// Secciones antiguas de /casino (antes de #1016): casino → Juegos; jugadas y stats → Lo mío.
const SECCIONES_ANTIGUAS = { casino: "juegos", jugadas: "lomio", stats: "lomio" };

const MIN_BUSQUEDA = 2;
const MAX_RESULTADOS = 8;
const MAX_LINEA = 280;

/** Sin tildes ni mayúsculas, para que «tienda», «Tienda» y «ECONOMÍA»/«economia» se encuentren. */
const normalizar = (t) =>
    String(t || "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();

const recortar = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/**
 * Las líneas de la guía que mencionan `termino`, sin tildes ni mayúsculas, solo de las secciones que ve quien pregunta
 * (la de Admin, solo a admins). `{ seccion, linea }[]`, en el orden de la guía.
 */
function buscarEnGuia(termino, interaction) {
    const buscado = normalizar(termino).trim();
    if (buscado.length < MIN_BUSQUEDA) return [];
    const encontradas = [];
    for (const [seccion, s] of seccionesVisibles(interaction)) {
        for (const linea of s.texto) {
            if (normalizar(linea).includes(buscado)) encontradas.push({ seccion, linea });
        }
    }
    return encontradas;
}

/** La respuesta de `/ayuda buscar:…`: las líneas encontradas y un botón por cada sección donde están. */
function pantallaBusqueda(interaction, termino) {
    const buscado = String(termino).trim();
    if (normalizar(buscado).trim().length < MIN_BUSQUEDA) {
        return {
            embeds: [embedInicio(interaction).setDescription(`Escribe al menos ${MIN_BUSQUEDA} letras para buscar en la guía.`)],
            components: botones(interaction, null),
        };
    }
    const encontradas = buscarEnGuia(buscado, interaction);
    if (!encontradas.length) {
        return {
            embeds: [
                new EmbedBuilder()
                    .setTitle(`🔎 «${recortar(buscado, 60)}»`)
                    .setDescription("No lo encuentro en la guía. Prueba con otra palabra, o pulsa 🏠 Inicio para ver todas las secciones.")
                    .setColor(0x00b894),
            ],
            components: botones(interaction, null),
        };
    }
    const mostradas = encontradas.slice(0, MAX_RESULTADOS);
    const descripcion = mostradas.map(({ seccion, linea }) => `${SECCIONES[seccion].emoji} ${recortar(linea, MAX_LINEA)}`).join("\n\n");
    const resto = encontradas.length - mostradas.length;
    const embed = new EmbedBuilder()
        .setTitle(`🔎 «${recortar(buscado, 60)}»`)
        .setDescription(
            descripcion + (resto > 0 ? `\n\n…y ${resto} línea${resto === 1 ? "" : "s"} más. Pulsa una sección para verlas.` : ""),
        )
        .setFooter({ text: "Pulsa una sección para ver su guía completa." })
        .setColor(0x00b894);
    const secciones = [...new Set(encontradas.map((e) => e.seccion))];
    const filas = [];
    for (let i = 0; i < secciones.length; i += 5) {
        filas.push(
            new ActionRowBuilder().addComponents(
                secciones
                    .slice(i, i + 5)
                    .map((id) =>
                        new ButtonBuilder()
                            .setCustomId(`ayuda_${id}`)
                            .setLabel(SECCIONES[id].boton)
                            .setEmoji(SECCIONES[id].emoji)
                            .setStyle(ButtonStyle.Primary),
                    ),
            ),
        );
    }
    filas.push(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("ayuda_inicio").setLabel("Inicio").setEmoji("🏠").setStyle(ButtonStyle.Secondary),
        ),
    );
    return { embeds: [embed], components: filas };
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["ayuda_"], method: "handleButton" }],
    data: new SlashCommandBuilder()
        .setName("ayuda")
        .setDescription("Guía de todo lo que puede hacer el bot")
        .addStringOption((o) =>
            o.setName("buscar").setDescription("Una palabra para buscar en la guía (tienda, sonidos, apuesta…)").setMaxLength(50),
        ),

    async run(client, interaction) {
        const termino = interaction.options?.getString?.("buscar");
        if (termino) {
            await interaction.reply(pantallaBusqueda(interaction, termino));
            return;
        }
        await interaction.reply({
            embeds: [embedInicio(interaction)],
            components: botones(interaction, null),
        });
    },

    async handleButton(client, interaction) {
        if (interaction.customId.startsWith("ayuda_abrir_")) {
            const [cmdRaw, sec] = interaction.customId.slice("ayuda_abrir_".length).split("_");
            // Botones de la ayuda enviados antes de que /juegos pasara a llamarse /casino (#1015) o de la
            // reorganización de pestañas (#1016): siguen abriendo la pantalla que les corresponde.
            const cmd = cmdRaw === "juegos" ? "casino" : cmdRaw;
            const secVisible = cmd === "casino" ? SECCIONES_ANTIGUAS[sec] || sec : sec;
            const permitido = Object.values(SECCIONES).some(
                (s) => (!s.soloAdmin || esAdmin(interaction)) && s.abrir?.some(([c, x]) => c === cmd && x === secVisible),
            );
            if (permitido) await abrirPanel(client, interaction, cmd, sec);
            else await interaction.reply({ content: "Ese panel no está disponible.", flags: MessageFlags.Ephemeral });
            return;
        }
        const id = interaction.customId.replace("ayuda_", "");
        const s = SECCIONES[id];
        if (!s || (s.soloAdmin && !esAdmin(interaction))) {
            await interaction.update({ embeds: [embedInicio(interaction)], components: botones(interaction, null) });
            return;
        }
        await interaction.update({ embeds: [embedSeccion(id)], components: botones(interaction, id) });
    },

    // Para tests
    __test: { SECCIONES, buscarEnGuia },
};
