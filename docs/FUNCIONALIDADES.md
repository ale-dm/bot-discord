# El Duende — Qué hace el bot

Documentación funcional de todo lo que hace El Duende: comandos, sistemas automáticos,
configuración y datos. Refleja el código a fecha 2026-10-18.

> **Leyenda:** `*` = opción obligatoria · 🔒 = solo administradores · ⏱️ = tarea automática

## Índice

1. [Visión general](#1-visión-general)
2. [El Duende (IA conversacional)](#2-el-duende-ia-conversacional)
3. [IA y multimedia](#3-ia-y-multimedia)
4. [Niveles y XP](#4-niveles-y-xp)
5. [Logros](#5-logros)
6. [Perfil](#6-perfil)
7. [Economía: banco, tienda e inventario](#7-economía-banco-tienda-e-inventario)
8. [Casino](#8-casino)
9. [Apuestas deportivas y quinielas](#9-apuestas-deportivas-y-quinielas)
10. [Criptomonedas](#10-criptomonedas)
11. [Plex y Seerr](#11-plex-y-seerr)
12. [Administración](#12-administración)
13. [Tareas automáticas](#13-tareas-automáticas)
14. [Utilidades y comandos varios](#14-utilidades-y-comandos-varios)
15. [Configuración (.env)](#15-configuración-env)
16. [Datos, logs y despliegue](#16-datos-logs-y-despliegue)
17. [Referencia rápida de comandos](#17-referencia-rápida-de-comandos)

---

## 1. Visión general

El Duende es un bot de Discord para un grupo de amigos (un único servidor). Combina:

- **Un personaje con IA** (Gemini) que participa en el chat, con memoria de la gente, personalidades,
  herramientas que consultan datos reales del bot y respuestas por voz.
- **Progresión**: XP por mensajes y voz, niveles, rachas diarias, rangos con roles y logros.
- **Economía virtual**: banco, tienda de objetos, casino, apuestas de fútbol reales, retos entre jugadores y una
  criptomoneda propia ($TTCL) con mercado de pool de liquidez.
- **Integración con Plex** (vía Tautulli) y **Seerr** para consultar y pedir películas/series.
- **Panel de administración** para configurarlo todo desde Discord.

Casi todo se hace desde **nueve paneles** con pestañas y botones, enlazados entre sí: `/perfil` (perfil, economía,
juegos, logros y rankings), `/casino` (casino, apuestas, retos, mis jugadas y stats), `/tienda` (catálogo, inventario y
compras), `/cripto`, `/duende` (hablar, recuerdos, personalidad y guardia), `/plex` (sesión de cine, recomendaciones, Wrapped y
perfil de Plex), `/sonidos`, `/voz` y, para admins, `/paneladmin`. `/ayuda` explica cada parte y tiene botones para abrirlas.

**Público o privado:** de momento los paneles y las partidas son **públicos** (los ve todo el canal), pero solo quien
los abrió puede pulsar sus botones. Se quedan en privado los avisos de error, `/paneladmin`, lo que el Duende recuerda
de la gente (`/duende` → 🧠 Recuerdos), el editor de pronósticos de la quiniela (para que no se copien) y
las pantallas de ayuda de cada juego.

Idioma: todo en español. Zona horaria de referencia: Europe/Madrid (rachas, cron).

---

## 2. El Duende (IA conversacional)

### Cuándo responde

El Duende lee todos los mensajes de texto (no los que empiezan por `/`) y decide si contestar:

| Situación | Probabilidad de respuesta |
|---|---|
| Le mencionan (`@El Duende`) o escriben "duende" en el mensaje | Siempre |
| Conversación activa (esa persona le ha hablado o ha hablado en los últimos 3 min en ese canal) | 30 % (`DUENDE_ACTIVE_TEXT_REPLY_PROB`) |
| Resto de mensajes | 10 % (`DUENDE_TEXT_REPLY_PROB`) |

- **Conversación activa por persona**: la ventana de 3 min es de cada persona y canal; que una persona hable con él
  no sube la probabilidad de las demás en ese canal. Las menciones y llamarle por su nombre siguen valiendo para todos.
- **🎯 Probabilidad por canal (#670)**: en Config Global → 🤖 Duende → 🎯 Prob. por canal, un admin elige un canal y un
  porcentaje de 0 a 100 (o quita el ajuste para volver a la global). La pantalla enseña los canales ajustados. Sin
  ajuste se usa la global de siempre. Con un ajuste N %, N sustituye a `DUENDE_TEXT_REPLY_PROB` en ese canal; en
  conversación activa vale la mayor entre N y `DUENDE_ACTIVE_TEXT_REPLY_PROB`. **0 %** solo contesta si le hablan
  (mención o «duende»): ni ventana activa, ni reacciones con emoji, ni intervención cuando hablan entre ellos, ni
  mensajes espontáneos. `DUENDE_INTERVENE_PROB` (instrucción de meterse cuando hablan entre ellos), `DUENDE_GIF_PROB`
  y `DUENDE_VOICE_REPLY_PROB` solo actúan sobre una respuesta ya decidida; `DUENDE_ESPONTANEO_PROB` mantiene su
  probabilidad y su interruptor propios, salvo que 0 % lo apaga en ese canal. El canal permitido y el silencio temporal
  siguen mandando. Un canal borrado o un valor estropeado no rompen nada.
- **Mensajes de bajo esfuerzo** ("jajaja", "xd", "lol", un emoji suelto): en vez de gastar una llamada
  a la IA, solo reacciona con un emoji (😂 🤣 👀 💀 😏 🔥).
- **Imágenes**: si el mensaje trae imágenes (hasta 2), las "ve" y puede comentarlas.
- **Canal restringido**: si el admin fija un canal para el Duende, solo responde allí.
- **🔇 Silencio temporal en un canal (#668)**: cualquiera puede callarlo escribiendo «duende, cállate» (10 min por
  defecto), «duende, cállate 20 minutos» (de 1 a 60; volver a decírselo sustituye el plazo) o «duende, ya puedes hablar»,
  y desde `/duende silencio:callar [minutos]` o `/duende silencio:levantar`. Mientras dura, en ese canal no contesta a
  mensajes (tampoco con mención ni su nombre), no reacciona con emoji ni manda mensajes espontáneos; los demás canales y
  los slash explícitos (`/duende`, `/resumen`…) siguen funcionando. Se detecta sin IA y solo si la orden empieza por el
  imperativo dirigida a él, para no callarlo con preguntas o menciones de la palabra. Al callarlo confirma con la hora
  hasta la que dura; al acabar vuelve solo, sin anunciarlo. Está en memoria: un reinicio del bot lo levanta.
- **Límite diario**: 50 respuestas al día en total (`DUENDE_DAILY_LIMIT`) y 15 por persona (`DUENDE_DAILY_LIMIT_USER`). Al llegar al suyo, solo esa persona se queda sin respuesta. Los contadores sobreviven a los reinicios. Las respuestas que el Duende da por su cuenta (sin mención ni su nombre, incluida la conversación activa) no gastan ni dependen del cupo personal: solo cuentan para el global y nunca muestran el aviso de cupo personal. Las imágenes, `/resumen` y los comandos mantienen sus límites.
- **Imágenes desde el chat**: «dibújame…» genera una imagen con el mismo cooldown y cuota diaria que `/imagen`.
- **Notas de voz**: una nota de voz de menos de 60 s en un canal del Duende se transcribe y contesta como si fuera texto.
- **Mensajes duplicados** (reconexiones de Discord) se ignoran para no ejecutar dos veces una acción.

### Cómo responde

- Respuestas cortas (1–2 frases), en el tono de la **personalidad** activa en el canal.
- **Cita el mensaje**: cuando contesta a un mensaje del chat, la respuesta sale como respuesta de Discord a ese mensaje
  (sin volver a notificar a quien escribió y manteniendo las menciones a personas del texto). Los trozos largos, GIF,
  imágenes y propuestas salen sueltos; solo se cita la primera respuesta. Los avisos de error y el respaldo por texto de
  la voz también citan el mensaje si lo hay. Si el original ya no existe, se envía suelta.
- **👎 Borrar una respuesta (#669)**: reaccionar con 👎 a una respuesta de chat del Duende la borra. Puede hacerlo
  quien la provocó (también si la respuesta no era pedida) o un admin o alguien con **Gestionar mensajes**; a las demás
  personas no les hace nada y no se les contesta. Solo se borran respuestas de chat del Duende (nunca paneles, avisos ni
  mensajes de otras funciones): si la respuesta salió en varios mensajes (trozos, GIF, imágenes, respaldo) se borran
  todos juntos; las propuestas con botones no. La respuesta borrada se quita del historial de contexto (el cupo ya gastado
  no se devuelve). Los mensajes espontáneos no tienen dueño: solo los borra un admin o alguien con Gestionar mensajes. El
  registro de quién provocó cada respuesta es en memoria, con tope de 1.000 respuestas y caducidad de 24 h: tras
  reiniciar el bot las respuestas antiguas ya no se borran así. Quitar el 👎 no hace nada. Usa el intent de reacciones y
  los partials que ya estaban activos, sin permisos ni cambios en el portal de Discord.
- **No notifica roles ni a todos**: las respuestas que escribe la IA (chat, trozos, GIF, avisos y respaldo por texto de
  la voz, `/trabajar`, mensajes espontáneos) solo pueden mencionar a **personas**: `@everyone`, `@here` y las menciones
  a roles se ven en el texto pero no notifican. `/resumen`, el resumen de la conversación en directo, los recuerdos automáticos y
  las propuestas mantienen su límite estricto (sin menciones). Las menciones a personas y los nombres convertidos en
  menciones siguen funcionando igual.
- **Contexto del mensaje citado** (#672): si le hablas respondiendo a un mensaje del chat (con la función «responder» de
  Discord), el Duende lee ese mensaje como contexto: autor (su nombre visible, o «El Duende» si es él), texto y, si no
  tiene texto, el de sus embeds (recortado si es largo), más sus imágenes (hasta el cupo de 2 imágenes; las del mensaje
  actual tienen prioridad). La cita se marca y delimita como contenido de otra persona, no como instrucciones, y no se
  guarda en el historial como mensaje de quien le habla. Si el citado está borrado o no se puede leer, contesta sin él.
  No cambia cuándo decide contestar.
- **🕐 Tono según la hora o el canal** (F-DU-02; Config Global → Duende → 🕐 Tono, desactivado por defecto): encima de la
  personalidad, 🌙 **más borde de madrugada** (de 00:00 a 07:00 en hora de Madrid, configurable; puede pasar la
  medianoche) y 👔 **más formal en los canales elegidos** (sin tacos ni insultos, aunque mantenga la ironía). Si se dan
  las dos cosas, las dos a la vez. Cambiar la personalidad entera de un canal se hace desde `/duende` → 🎭 Personalidad.
- Recuerda los últimos 20 mensajes de cada canal (`history_limit`); el historial de un canal se borra
  tras 24 h sin actividad.
- Usa los **perfiles de personas** (descripción escrita por un admin en Panel admin → Config Global → Duende →
  🧠 Perfiles, más las notas de 🧠 Recuerdos de `/duende`) para tratar a cada uno según lo que sabe de él, y relaciona
  a quien habla con quien se menciona. Cada perfil va ligado al **Discord ID**: cambiar de username no lo pierde.
- Convierte en **menciones reales** de Discord el nombre de la gente cuando lo escribe en una respuesta
  (el nombre principal de sus apodos, no los motes).
- **Apodos** (Panel admin → Config Global → Duende → Apodos): el nombre con el que llama a cada uno y otras
  formas de referirse a esa persona ("el perro", "coneyo"...), para entender de quién habláis. La pantalla va en
  Components V2 con una fila por persona y su **➕ Apodo** (o **👁️ Ver** con detalle completo si la fila se recorta),
  paginada; quitar pide confirmación y vuelve a la lista.
- A veces (8 %, `DUENDE_GIF_PROB`) acompaña la respuesta con un **GIF** de Giphy.
- **Voz**: si quien le habla está en un canal de voz, a veces (10 %, `DUENDE_VOICE_REPLY_PROB`) entra y
  dice la respuesta en voz alta (Edge TTS; Gemini de respaldo). Se queda conectado 5 min por si sigue la charla. En voz dice los nombres
  (no las menciones), sin enlaces, emojis del servidor ni formato, y como mucho 200 caracteres. En una charla de voz
  (💬 Conversación de `/voz`), si no puede hablar (el TTS falla, no hay conexión...), contesta por texto en el canal ("🗣️ …").
- **Diccionario de pronunciación** (`/paneladmin` → Config Global → 🤖 Duende → 🗣️ **Pronunciación**): hasta 50 pares
  «se escribe → se pronuncia» por servidor (tabla `voz_diccionario`, migración 118; todo queda en Auditoría), en
  filas paginadas con **✏️ Cambiar** en cada entrada y quitar con confirmación que vuelve a su página. Solo un
  admin lo edita y lo que se oye cambia por palabra entera, sin distinguir mayúsculas, sin encadenar reemplazos ni
  interpretar lo escrito como expresión regular; las menciones de Discord no se tocan. Se aplica a `/voz`, 🗣️ Decir,
  🎧 Probar, 💾 Guardar como sonido y el Duende por voz, sin cambiar lo que se ve en la cola, las frases o los avisos;
  sin entradas, todo suena igual que antes y el resultado nunca pasa del límite de caracteres del texto original.
- **🔊 Cómo suena** (voz, velocidad, tono y volumen; voces de Edge: Álvaro, Elvira y Ximena de España, Jorge y Dalia de
  México, y Andrew y Ava multilingües): hay una **voz global** por servidor en `/paneladmin` → Config Global → 🤖 Duende →
  **🔊 Voz** (la usan el Duende y `/voz`), y cada personalidad puede cambiar cualquiera de los cuatro ajustes en `/duende`
  → 🎭 Personalidad → **🗣️ Voz** (solo admins; «Como el global» hereda). **▶️ Escuchar**, en los dos sitios, manda una
  muestra con lo guardado. Velocidad de -50 % a +100 %, tono de -30 % a +30 % y volumen de -50 % a +50 %. Si Edge falla y
  responde Gemini, suena con su voz más parecida y sin velocidad, tono ni volumen. Edge gratuito no tiene estilos ni
  emociones. Las voces de Gemini guardadas antes (#396) suenan con su equivalente de Edge. Migración 100.
- Si Gemini bloquea la respuesta por contenido, reintenta con un tono neutro manteniendo las herramientas.
- **Mensajes espontáneos** (Config Global → Duende → 💬 Mensajes solos): de vez en cuando, sin que nadie le hable, se
  dirige en el canal elegido a alguien al azar de quien tenga perfil (🧠 Perfiles, con descripción o notas de
  🧠 Recuerdos de `/duende`), mencionándole, para picarle y que conteste. Solo si ese canal lleva un rato sin mensajes de
  verdad (no interrumpe una conversación activa) y con una probabilidad baja cada hora, de 11:00 a 23:00. Si no hay
  nadie con perfil al que dirigirse, no dice nada. No se dirige a quien ya recibió uno en las últimas 24 h ni a quien escribió el último mensaje del canal. Se activa o desactiva y se elige el canal ahí mismo.

### Herramientas (datos reales)

Durante una respuesta, el Duende puede consultar datos del bot. Las de solo lectura sobre el propio usuario
nunca permiten mirar datos de otro (el usuario sale del contexto de Discord, no del texto).

| Grupo | Herramientas | Dónde |
|---|---|---|
| Básicas | Nivel, XP y racha · saldo · precio de TTCL · logros · tirar un dado · lo que hay en la tienda · tu inventario · tus apuestas en juego y tu balance · tus últimas partidas del casino · si puedes cobrar la recompensa diaria (solo la consulta) | Siempre |
| Plex (Tautulli) | Qué ha visto alguien · qué se ve ahora · horas vistas · última conexión · novedades · comparar a dos personas · top del servidor · buscar en Plex · ranking de quién más ve · bibliotecas · día/hora de más actividad · **trofeos de Plex** (los de alguien, quién tiene el de una serie, saga o director —"¿quién ha terminado Breaking Bad?"— o quién tiene más; sin los de quien los oculta) | Solo en canales permitidos para Plex |
| Seerr | Buscar contenido · **pedir** película/serie (también "en nombre de" otra persona) · ver peticiones recientes | Solo en canales permitidos para Seerr |
| 🧙 Economía | **Proponer** un reto a piedra, papel o tijera, una apuesta a un partido o un préstamo a quien le habla (ver [El Duende en la economía](#-el-duende-en-la-economía-f-du-03)) | En el chat de texto (no por voz) |
| 🔊 Sonidos | **Poner** un sonido del panel (`/sonidos`), p. ej. «pon Escayola»: nombre aproximado (mayúsculas, tildes y erratas leves), coincidencia exacta gana, con varios parecidos pregunta cuál y si no hay ninguno lo dice. Solo sonidos que quien habla puede usar; mismos roles, silencio, presencia/guardia, contador, historial y XP que el botón del panel | En el chat y por voz (💬 Conversación de `/voz`); en la conversación en directo usa a quien habla en cada turno (en tertulia no sabe quién habla) y respeta la regla del panel si la llamada ocupa la voz |
| 🔌 Voz | **Entrar** al canal de voz de quien habla («ven al canal») y **salir** («vete» del canal): mismas reglas que el panel `/voz` y su botón «Que venga el bot» (30 min con aviso de salida, ACL/roles de `voz`, mantenimiento, permisos, canal lleno); nunca toca una guardia ni una conversación, sonido o `/voz` en marcha, y un «vete» en broma no dispara nada | En el chat y por voz (💬 Conversación de `/voz`); en la conversación en directo no toca la llamada (para colgar está `colgar_llamada`); en la gratis, «vete» solo la cuelga si quien lo pide es quien la abrió, un admin o la persona a la que escucha |

- Pedir contenido en Seerr está limitado a 5 peticiones diarias por persona (`seerr.daily_request_limit`), más los pedidos
  extra de la ventaja de nivel (hasta +3), y solo con un resultado de una búsqueda reciente en ese canal (el modelo no puede
  inventar IDs).
- Los nombres ("Raúl", "el perro"...) se resuelven a personas reales con los apodos del panel (sin
  importar tildes, mayúsculas ni artículo), los perfiles y los apodos/nombres de Discord.

### Comando `/duende`

| Subcomando | Qué hace | Permiso |
|---|---|---|
| `talk texto* [personality]` | Hablarle explícitamente (opcionalmente con otra personalidad) | Todos |
| `list` | Lista las personalidades | Todos |
| `set personality*` | Fija la personalidad del canal actual | 🔒 |
| `add id* title* systeminstructions*` | Crea o edita una personalidad | 🔒 |
| `remove id*` | Borra una personalidad | 🔒 |
| `recuerda usuario* nota*` | Guarda una nota sobre alguien (máx. 15 notas por persona, 200 caracteres cada una). Respuesta privada | Sobre uno mismo; un admin, sobre cualquiera |
| `olvida usuario*` | Borra las notas guardadas con `recuerda` (no el perfil base escrito a mano) | La propia persona, o un admin para cualquiera |
| `personas` | Lo que recuerda de ti; a un admin, de todos. Respuesta privada | Todos |

`/duende` también acepta las opciones opcionales `silencio` (`callar` o `levantar`) y `minutos` (1 a 60; por defecto 10)
para callar al Duende en ese canal o despertarlo antes de tiempo (#668). Sin la opción `silencio` abre el panel de
siempre.

### 🛡️ Guardia (`/voz` → 🛡️ Guardia y `/duende` → 🛡️ Guardia, #553, #933, #970)

El botón **🛡️ Guardia** del panel de `/duende` y el del panel público de `/voz` hacen que el bot entre al canal de voz en
el que estás y **se quede indefinidamente**, sin temporizador. Es una ventaja del **nivel 20** (#797): sin ese nivel
responde que se desbloquea ahí (una guardia que ya estuviera puesta no se quita y se sigue pudiendo dejar o mover). Si no
estás en ningún canal de voz, se abre un formulario para elegirlo (solo canales de voz); si lo cierras sin elegir, no se
conecta. Si le faltan permisos de Conectar o Hablar, lo dice en privado.

- **🛡️ Guardia del panel `/voz`** (#970): la respuesta es siempre privada. Sin guardia la pone en tu canal si estás en uno;
  si no, abre el formulario para elegir canal. Si ya hay una guardia, abre un menú privado con cuándo y quién la puso y
  botones para **🛡️ Mover a mi canal** (si estás en otro), **📍 Elegir canal** o **🚪 Dejar la guardia**. Solo quien la
  puso y los admins pueden moverla o dejarla; el resto recibe el aviso en privado. Usa el permiso de comando `voz` en
  botones y formulario, y cada acción suma en el uso de comandos.
- **`/guardia` ya no existe** (#970): poner, mover o dejar la guardia se hace desde 🛡️ Guardia en `/voz` o `/duende`.
  El botón de `/duende` se mantiene igual que antes, privado y con sus botones deshabilitados para quien no puede.
- Usa la misma conexión que la estancia de `/voz`, así que `/sonidos`, `/voz` y el Duende por voz suenan ahí. Si había una
  presencia de `/voz`, la guardia la sustituye.
- Mientras dura, las acciones de conexión del panel `/voz` no la sustituyen, ni la renuevan, ni la cierran: avisan de que
  el bot está de guardia. La 💬 Conversación no empieza («estoy de guardia y ahora mismo no puedo hablar») y la guardia sigue.
- **🚪 Dejar la guardia** se sale en el momento, solo para quien la puso o un admin, también sin tener ya
  el nivel 20. El bot lo comprueba también al pulsar.
- Sobrevive a los reinicios: al arrancar vuelve al mismo canal y el panel `/voz` lo enseña. Si el canal ya no existe o
  faltan permisos, se descarta (queda en el log). Si Discord echa al bot del canal o la conexión se cierra, la guardia se
  da por terminada.

Migración 076: `guardia_voz`. Tests: `tests/guardia.test.js`, `tests/guardiaPanel.test.js`, `tests/vozGuardia.test.js`.

---

### 🧠 Recuerdos automáticos (#15)

El Duende lee la conversación en segundo plano y, cuando algo merece recordarse de alguien (un gusto, un dato de su vida,
una manía), lo **propone** como nota de su perfil. Nada se guarda sin aprobación:

- Mira a cada persona cada **8 mensajes** con texto de verdad (30 caracteres o más; lo acumulado se olvida tras 12 h sin
  escribir), en el canal del Duende si hay uno configurado. Tope de llamadas a la IA por día y servidor.
- La propuesta llega por **DM a los admins** (`alertas.admin_ids`; sin ninguno, al dueño del servidor, como las alertas),
  con ✅ **Guardar** y ❌ **Descartar**. Lo decide un
  admin, una sola vez; si lo guarda, pasa a las notas de la persona (`/duende` → 🧠 Recuerdos).
- ✏️ **Editar** abre un formulario para corregir el texto antes de guardarlo (queda como aprobado). Una propuesta sin decidir en 7 días caduca y su DM pierde los botones.
- `DUENDE_RECUERDOS_AUTO=0` lo apaga; `DUENDE_RECUERDOS_MAX_DIA` (40 por defecto) limita las llamadas.

Migración 035: `duende_recuerdos_propuestos`. Tests: `tests/recuerdosAuto.test.js`.

## 3. IA y multimedia

| Comando | Qué hace |
|---|---|
| `/imagen descripcion* [imagen1..5] [estilo]` | Genera una imagen con IA (Gemini), o edita/combina hasta 5 imágenes adjuntas. Estilos: realista, óleo, lápiz, anime, pixel art, cyberpunk, fantasía épica, caricatura. Reintenta si la API está saturada; timeout de 2 min; cooldown de 45 s por usuario y 10 imágenes al día por persona (`IMAGE_GEN_DAILY_LIMIT`) y 15 en total (`IMAGE_GEN_DAILY_LIMIT_GLOBAL`). Trae un botón 🔁 Otra versión (15 min, solo quien la pidió) y cada imagen se apunta en el historial. |
| `/imagenes` | Tus últimas 10 imágenes generadas con `/imagen` (a un admin, las del servidor), con el enlace al mensaje. Privado |
| `/resumen [mensajes]` | El Duende resume lo hablado en el canal (1 a 200 mensajes, 50 por defecto), con el tono de la personalidad, sin menciones ni enlaces. Privado y cuenta para tu cuota de respuestas |
| `/voz` | Panel público de voz en el canal, en Components V2: enseña dónde está el bot y hasta cuándo (o que está de guardia o no está en ningún canal) y permite **🔌 Entrar** (al canal de quien pulsa, 30 minutos), **📍 Elegir** (formulario con canal de voz y duración: 15, 30, 60, 120 o 240 minutos; 4 horas desde el nivel 12), **+30 min**, **+2 h** (se suman a lo que quede) y **🔌 Salir**, con respuestas privadas; los botones `conectar_*` de mensajes antiguos y el aviso de salida con **+2 h** siguen funcionando. **✍️ Decir** abre un formulario con el texto (hasta 500 caracteres), la voz (las de Edge: Álvaro, Elvira, Ximena, Jorge, Dalia, Andrew y Ava; **La de siempre** usa tu voz guardada o, si no tienes, la global del servidor con su velocidad, tono y volumen, ver «🔊 Cómo suena» en El Duende; si eliges una concreta, manda sobre la guardada), la velocidad de esa lectura (opcional: **La de siempre**, la del servidor, o −30 %, −10 %, normal, +10 %, +30 % y +50 %; viaja con la lectura en la cola y no cambia la global) el efecto (opcional; **Sin efecto** por defecto, **🤖 Robot**, **🪞 Eco**, **🐿️ Ardilla** o **🐻 Grave**; se aplica con ffmpeg con los filtros compartidos de sonidos, viaja con la lectura y se conserva en 🎧 Probar, 🔁 Repetir y 💾 Guardar como sonido; sin efecto el audio es el de siempre) y un **sonido antes** opcional escribiendo su nombre (sin distinguir mayúsculas ni tildes; respeta los roles del sonido, no se salta el silencio, no cuenta como uso ni XP y no lleva el efecto; si no existe, es ambiguo o no tienes permiso, avisa en privado y no lee nada; si se borra o deja de estar permitido antes de sonar, se lee la frase sola; suena seguido de la frase en la misma mezcla, ⏭️ Saltar corta los dos y ⏹️ Parar de `/sonidos` no lo corta); la lectura entra en la cola compartida con 🗣️ Decir y suena mezclada con los sonidos (Edge TTS gratis; Gemini TTS solo si Edge falla, sin aplicar velocidad, tono ni volumen). **🎧 Probar** abre el mismo formulario que ✍️ Decir y manda la frase en un mensaje privado en Components V2 con el audio adjunto (ya con el efecto elegido) y **▶ Soltar en el canal**: no suena ni se encola hasta confirmar, la prueba es solo para su autor y vive en memoria 10 minutos (la clave va en el `customId`), confirmar dos veces no la lee dos veces, si se rechaza al confirmar se puede reintentar y al soltarla se aplican en ese momento las reglas de ✍️ Decir (canal, silencio, guardia y conversación); si la lectura lleva sonido delantero, la vista privada dice cuál irá delante y al soltarla viaja con ella (sin mezclarlo en el audio de la prueba); la privada no cuenta como última lectura de 🔁 Repetir hasta que se suelta. Tiene una generación a la vez por persona, 5 s de espera entre pruebas y como máximo 30 pendientes; el audio privado no deja ficheros temporales. La confirmación de ✍️ Decir y la de **▶ Soltar** traen **💾 Guardar como sonido**, que pide el nombre y guarda esa lectura en `/sonidos`: un admin lo guarda directamente y el resto lo propone con las mismas reglas de nombre, tamaño de 1 MB y propuestas de #637; guarda solo la voz (con su efecto), sin el sonido delantero; es solo para quien lanzó la lectura, caduca a los 10 minutos y no deja ficheros temporales. **🔁 Repetir** vuelve a encolar la última lectura hecha desde `/voz` en este servidor (mismo texto, voz, velocidad, efecto y sonido delantero) durante 10 minutos; la puede pulsar cualquiera que esté en el canal de voz del bot (o, si no está conectado, en el canal donde sonaría una lectura nueva), queda a nombre de quien pulsa para poder saltarla en **📋 Cola**, no se encola dos veces si la misma ya está sonando o esperando y, sin nada que repetir o caducado, fuera del canal del bot, en silencio, con guardia en otro canal o con una conversación en directo, avisa en privado. **📋 Cola** enseña en privado las lecturas en espera (autor y principio de cada texto) con **⏭️ Saltar** en cada una (solo quien la pidió o un admin, comprobado al pulsar). **⭐ Frases** abre en privado tus frases guardadas (hasta 10 con nombre por persona y servidor; solo las ves, lanzas y borras tú; lanzar aplica las reglas de ✍️ Decir con tu voz guardada o la del servidor, sin efecto). **🎵 Sonidos** publica el panel de `/sonidos`, que sigue aparte y respeta también el permiso de ese comando (si no se permite, avisa en privado sin publicarlo). **💬 Conversación** es el único botón de conversación (desaparecen **👂 Escuchar** y **👂 Escuchar a…**; los botones de paneles antiguos ya publicados siguen funcionando): abre un formulario donde se elige a quién escucha, vacío para ti o una persona de tu mismo canal, y la personalidad del Duende solo para esa conversación (las existentes, como mucho 25; sin elegir o si se borra antes de enviar, la del canal; no cambia la del canal ni la del chat escrito; el aviso público de inicio la nombra si se eligió y en la gratis la voz hablada usa los ajustes de voz de esa personalidad si los tiene), y habla **gratis y por turnos** con el Duende (Vosk local + chat del Duende, OpenCode si está activado o Gemini si no + Edge TTS). Transcribe lo que dice la persona y el Duende contesta por voz; tras cada respuesta se re-arma para la siguiente frase y, si pides «vete», sale y termina. Corta tras 5 minutos sin hablar y a los 30 minutos como máximo, sin tope diario; una transcripción vacía (una tos o un ruido) o un fallo de escucha vuelven a escuchar sin renovar los 5 min ni anunciar que se agotó el plazo, y si el TTS falla, contesta por texto en el canal. Las herramientas de voz del Duende (poner un sonido, entrar o salir del canal) funcionan en su propia sesión; `/voz` y las lecturas externas siguen bloqueadas mientras dura. No llama a Gemini Live ni recarga Gemini. No empieza si está de guardia, leyendo, con un sonido o con otra conversación en marcha, ni en un canal distinto al de `/voz`; enviar el formulario dos veces seguidas no deja dos conversaciones. Solo si `DUENDE_LIVE_MODEL` no está desactivado el mismo botón usa la conversación **en directo** con Gemini Live: formulario con la personalidad (opcional), el modo (por defecto solo contesta si dices «Duende»; o siempre), «solo con» una persona y tertulia (todo el canal a la vez, sin turnos; no se combina con «con»), se corta por inactividad y a los 30 min, al terminar publica un resumen y se cuelga con **📞 Colgar**. Con cualquiera de los dos modos, mientras hay conversación activa el botón pasa a **📞 Colgar** y la cuelga solo quien la abrió o un admin; a los demás les avisa en privado de quién puede colgarla. Pedir que cuelgue hablando («cuelga», «vete») aplica la misma regla, con la excepción de la conversación gratis: la persona a la que escucha puede pedir por voz que cuelgue. El panel dice si es por turnos o en directo. Al empezar (gratis o en directo) publica en el canal de texto desde el que se pide un aviso de que el bot está escuchando (en la gratis, a quién escucha) y al acabar publica otro con el motivo, sea cual sea (colgar, pedido por voz, 5 min sin hablar, tope de 30 min, fallo o conexión caída); los nombres van saneados y no mencionan ni notifican a nadie, hay un solo aviso de fin por conversación y, si no se puede escribir en el canal, la conversación sigue funcionando. Cuando quedan 2 minutos para el tope de duración (30 min, o el configurado en directo), publica también un aviso por texto, sin hablar encima de la conversación ni mencionar a nadie, una sola vez por conversación; si se cuelga antes no sale y con un tope de 2 minutos o menos no se avisa. **🛡️ Guardia** abre en privado la guardia del Duende: la pone en tu canal (o abre un formulario para elegir canal) con la ventaja de nivel 20 y, si ya está puesta, deja moverla a tu canal, elegir otro o dejarla con las mismas reglas que en `/duende` (solo quien la puso o un admin). **⚙️ Mi voz** abre en privado un formulario para guardar tu voz favorita de ✍️ Decir en este servidor o quitarla y volver a la del servidor; una voz guardada que ya no exista en el catálogo cae a la del servidor. Hay **un panel por canal** (el nuevo sustituye y borra el anterior, registrado en `panel_voz`), se repinta solo al cambiar la presencia y al arrancar, y todo el panel usa el permiso de comando `voz`; cada acción suma en el uso de comandos. El diccionario de pronunciación del servidor (Config Global → 🤖 Duende → 🗣️ Pronunciación, #708) cambia solo lo que se oye en ✍️ Decir, 🎧 Probar, 💾 Guardar como sonido y 🔁 Repetir, sin cambiar el texto que se ve. Las lecturas siguen las reglas de los sonidos: una sola cola por servidor, de una en una y mezcladas con los sonidos por la misma conexión y reproductor, respetan horario de silencio, volumen general y conexión de `/voz`, no las corta ⏹️ Parar de `/sonidos` y no cortan una conversación en directo; un fallo de voz o conexión avisa solo a quien la pidió. |
| `/bola8 pregunta*` | Respuesta al azar de la bola 8 mágica. |

---

## 4. Niveles y XP

### Cómo se gana XP

| Fuente | XP | Condiciones |
|---|---|---|
| Mensaje | 15 + hasta 10 según longitud (máx. a los 200 caracteres) | Máximo un mensaje cada 15 s. Las letras repetidas ("aaaaa") no cuentan para la longitud. |
| Voz | 5 XP por minuto | Sin mute ni ensordecer, y con al menos otra persona (no bot) en el canal. |
| Multiplicadores | × multiplicador global del servidor · × ⚡ happy hour (si está en marcha) · × bonus de racha | Configurables en el panel. |

- Los **canales ignorados** no dan XP (ni por texto ni por voz). Los **roles sin XP** tampoco (texto, reacciones y voz), y cada canal puede tener un **multiplicador** de ×0 a ×10 (×0 = ignorado).
- **Reacciones**: quien recibe una reacción de otra persona gana 3 XP (configurable; cooldown de 60 s por autor).
- **Tope diario**: opcional, de XP por persona y día (hora de Madrid); sin tope por defecto.
- Cada persona puede tener un **multiplicador de coste** propio (subir de nivel le cuesta más o menos).
- **⚡ Happy hour de XP** (F-EC-02): si un admin la activa (`/paneladmin` → ⚙️ Config Global → 🎉 Eventos), cada día
  de una hora a otra (hora de Madrid; de 20:00 a 22:00 por defecto, también puede pasar la medianoche) la XP se
  multiplica (×2 por defecto). Mientras dura sale en `/perfil` → 👤 Perfil → **📊 Más detalles**.

### Niveles

XP necesaria para pasar del nivel *n* al *n+1*:

```
100 × (n + 1)^1.5 × 1.6 × 10 × multiplicador_de_usuario
```

(base, exponente y multiplicadores configurables en Panel admin → Niveles → Config.)

Al subir de nivel: anuncio en el canal de anuncios configurado, y se asignan los **roles de recompensa**
de ese nivel. Al arrancar, el bot revisa y asigna los roles que falten (por si se configuraron después).
Todo se configura en Panel admin → Niveles; lo que se quita o cambia ahí se respeta (antes algunos valores
por defecto volvían solos). Un servidor nuevo empieza con los rangos pero sin roles ni canal de anuncios.

### Rangos (títulos) y roles de este servidor

| Nivel | Rango | Roles de permiso que se desbloquean |
|---|---|---|
| 2 | 🥉 BRONCE | |
| 3 | | Reaccionar |
| 5 | | Cambiarse el apodo |
| 6 | | Panel de sonidos |
| 10 | 🥈 PLATA | |
| 12 | | Mover usuarios |
| 15 | 🥇 ORO | |
| 16 | | Expulsar de voz |
| 20 | 💠 PLATINO | |
| 22 | | Cambiar apodos ajenos |
| 30 | 💎 DIAMANTE | |
| 32 | | Silenciar en voz |
| 40 | 🔷 MASTER | |
| 50 | 🔹 GRANDMASTER | |
| 60 | 🐶 PERRO | |
| 70 | 🦣 MAMUT | |

### Racha diaria

- Cada día (hora de Madrid) en que ganas XP suma un día de racha; si fallas un día, vuelve a 1, salvo que un admin haya puesto **días de gracia al mes** (0 por defecto): faltar un solo día no la rompe si queda alguno en el mes natural.
- Se guarda tu **mejor racha** y hay un ranking en 🏆 Rankings → 🔥 Rachas. Logros de 3, 7, 30 y 100 días.
- Bonus de XP: +2 % por día de racha, con un máximo de +50 %.
- A partir del segundo día, te avisa por DM de que la racha sigue.
- ⏱️ A las 17:00 avisa por DM a quien tenga racha de 2 días o más y aún no haya ganado XP ese día.
- 💔 A las 00:30 avisa una sola vez a quien acaba de perder una racha de 3 días o más.

Se ve en `/perfil` → 👤 Perfil: la tarjeta dibujada (nombre, rango, nivel, XP, puesto y vitrina) y, debajo, racha, voz,
dinero, próxima recompensa y presentación; **📊 Más detalles** reúne XP total, logros, premios semanales, ventajas,
últimos hitos, «a tu ritmo» (solo en tu perfil) y la evolución de XP de 30 días (antes era `/nivel`).

---

## 5. Logros

129 logros fijos en 7 categorías que se completan solos al hacer cosas, más los [trofeos de Plex](#trofeos-de-plex)
que se van creando; la recompensa en monedas se cobra sola al conseguirlos. Los de Plex (fijos y trofeos) tienen
[dificultad](#dificultad-de-los-logros-de-plex).

| Categoría | Logros (objetivo → recompensa) |
|---|---|
| Social | 1 mensaje → 100 · 100 → 400 · 1.000 → 1.500 · 2.500 → 2.500 · 5.000 → 5.000 |
| XP | Voz 60 min → 300 · 300 min → 1.200 · 1.000 min → 3.500 · XP total 1.000 → 300 · 5.000 → 1.500 · 20.000 → 5.000 · Nivel 10 → 500 · 25 → 1.500 · 40 → 3.500 · 60 → 7.000 · XP en un solo día 1.000 → 600 · 3.000 → 2.000 |
| Racha | 3 días seguidos → 300 · 7 → 1.000 · 30 → 5.000 · 100 → 20.000 |
| Casino | Primera apuesta → 150 · 10.000 apostadas → 800 · 50.000 → 3.500 · 25 victorias → 1.200 · 100 → 4.500 · 5.000 netas ganadas → 2.000 · 20.000 → 7.500 · *(oculto)* 50 derrotas → 1.800 |
| Cripto | Primera compra → 150 · 10 operaciones → 900 · 50 → 4.000 · 20.000 movidas → 1.500 · 100.000 → 7.000 · 25 ventas → 2.500 · *(ocultos)* tener 500 TTCL → 1.800 · 2.000 TTCL → 9.000 |
| Tienda | Primera compra → 120 · 20 compras → 1.100 · 50 → 3.200 · 5.000 gastadas → 1.300 · 20.000 → 6.000 |
| 🍿 Plex | Horas vistas 10 → 300 · 100 → 1.500 · 500 → 5.000 · 1.000 → 10.000 · Películas 1 → 100 · 25 → 1.200 · 100 → 4.000 · Episodios 50 → 800 · 250 → 3.000 · 1.000 → 9.000 · Series distintas 10 → 1.000 · 30 → 3.500 · Maratón (horas en un día) 6 → 800 · Atracón (episodios de una serie en un día) 5 → 700 · *(ocultos)* 10 horas en un día → 2.000 · 10 episodios de una serie en un día → 1.800 · 5 noches viendo algo entre las 3 y las 6 → 900 |
| 🍿 Plex: series y anime | Series terminadas (sin anime) 1 → 400 · 5 → 1.500 · 15 → 4.000 · 🎌 Películas de anime 1 → 150 · 10 → 1.200 · 25 → 3.000 · Series de anime distintas 3 → 600 · 10 → 2.000 · Episodios de anime 100 → 1.200 · 500 → 4.000 · Series de anime terminadas 1 → 500 · 5 → 2.500 |
| 🍿 Plex: por idioma | 51 logros, ver [Logros de Plex por idioma](#logros-de-plex-por-idioma) |
| 🍿 Plex: sociales | Cine compartido (la misma película que otro vinculado el mismo día) 1 → 300 · 10 → 1.500 · Sin spoilers (verlo en las 24 h desde que llega a Plex) 1 → 200 · 25 → 1.500 · 100 → 5.000 · Primero del servidor (el primero en ver un estreno, en su primera semana en Plex) 1 → 300 · 25 → 2.500. Ver [Trofeos sociales](#trofeos-sociales-de-plex) |

Las recompensas se multiplican por `logros.reward_multiplier` y se pueden desactivar categorías enteras (la de Plex
es `plex`).

**Logros de Plex**: solo para quien tiene su cuenta de Plex vinculada (Panel admin → Plex). Cada 30 minutos se copia
el historial de Tautulli a la BD (`plex_reproducciones`) y se recalculan. Películas y episodios cuentan una vez aunque
se vuelvan a ver, y solo si Tautulli los da por vistos (su % de "visto"); las horas cuentan todo lo reproducido, sin
pausas. Los días van en hora de Madrid (una sesión cuenta entera en el día en que empezó). La primera vez se importa
el historial entero: lo que sale de golpe se anuncia en un solo mensaje por persona.

**Primera importación** (`systems/plexImportacion`): lo que se desbloquea mientras se le calcula a alguien lo antiguo
da solo una parte de las monedas al cobrarse: el **50 %** por defecto (`plex.importacion_pct`, de 0 a 100, en Panel
admin → Plex → 🏆 Trofeos → 🪙 % de la importación; cuenta al cobrarlo, también para lo que ya está desbloqueado). La importación
de cada vinculado empieza con su primer cálculo y termina cuando ya no queda nada antiguo por revisar (las fichas del
servidor y los idiomas de lo que ha visto), como mucho a los 7 días. Quien se vincula más tarde tiene la suya, y
vincularse con otra cuenta de Plex empieza otra. En 🏅 Logros se ve "📼 de la importación"
(salvo al 100 %). Se multiplica además por `logros.reward_multiplier`.

### Trofeos de Plex

Además de los fijos, hay trofeos que salen de las **fichas** de Tautulli (`systems/plexFichas`, tabla `plex_fichas`):
cada 30 min, después de copiar el historial, se piden poco a poco (como mucho 300 llamadas; 1.200 con el botón 📼
Sincronizar) las fichas de todas las películas de las bibliotecas de películas (la lista se repasa cada 6 h) y de las
series que alguien ha visto, con los episodios de cada temporada sin los especiales (las vistas en el último mes se
vuelven a mirar cada 3 días por si hay episodios nuevos). Lo que alguien ha visto primero.

| Trofeo | Cuándo | Recompensa |
|---|---|---|
| 📺 Temporada | Terminar una temporada de una serie con 2 o más | 100 + 5 por episodio (máx. 300) |
| 📺 Serie | Terminarla entera (todas las temporadas que hay en Plex) | 250 + 10 por episodio (máx. 1.500) |
| 🎬 Saga | Ver todas las películas de una colección de Plex (de 2 a 40) | 100 por película (máx. 1.000) |
| 🎥 Director | Ver todas las suyas que hay en Plex (si hay 3 o más) | 100 por película (máx. 1.000) |
| 🎭 Género | 10 y 25 películas de un género (en español e inglés cuentan juntos: Terror = Horror) | 400 · 1.000 |
| 🌍 País | 5 y 10 películas de un país de producción (según TMDB; hace falta `TMDB_API_KEY`). El nombre: "Viajero de Japón" | 250 · 600 |
| 📼 Década | 10 películas de una década anterior a 2000 | 400 |
| 🗣️ Serie en un idioma | Terminar una serie entera en una versión: "Breaking Bad en inglés", "Frieren en japonés con subtítulos en castellano" (todos sus episodios vistos así alguna vez) | 300 + 15 por episodio (máx. 2.000) |
| ✍️ De admin | Lo que diga su condición (con fechas, solo lo visto entre ellas) | La que ponga el admin |

- **Anime** 🎌: series y películas de las bibliotecas de anime. Por defecto, las que tienen "anime" en el nombre y lo
  que tenga el género Anime; se pueden elegir en Panel admin → Plex → 🏆 Trofeos → 🎌 Bibliotecas de anime. Los trofeos
  de anime llevan 🎌 y cuentan en sus propios logros fijos (arriba), no en los de series.
- Cada trofeo se crea la primera vez que alguien lo consigue. Los de temporada, serie, saga, director y serie en un
  idioma con un nombre temático que propone **Gemini** ("Say my name" al terminar Breaking Bad; los de idioma, que
  jueguen con el idioma) y que se guarda para los siguientes; si Gemini falla, uno por defecto ("Breaking Bad:
  completada"). Los que se quedan con el de por defecto (Gemini falló o se pasó del tope de 150 nombres por
  sincronización) se vuelven a pedir en las siguientes sincronizaciones, hasta 40 cada vez. Los de género y década
  tienen nombres fijos.
- Solo los ve quien los tiene (tampoco con 👁️ Ver secretos), salvo los de admin, que se ven siempre con su progreso.
- **Rareza**: en 🏅 Logros, el porcentaje de miembros con actividad del servidor que tiene cada logro del resto de
  categorías (calculado sobre `xp_users` y quien tenga algún logro completado: «solo el 8 % del servidor lo tiene»); los de
  Plex usan la base de vinculados a Plex, igual que en el anuncio ("solo el 8 % del servidor lo tiene").
- "Todas las de un director" y las sagas esperan a que estén las fichas de todas las películas (si no, faltarían
  películas y saldrían antes de tiempo). Una película que sale de Plex deja de contar.
- **De admin** (Panel admin → Plex → 🏆 Trofeos → ➕ Crear trofeo): nombre, condición, recompensa, y descripción y
  dificultad opcionales (fácil, normal —por defecto— o gordo). Condiciones: `genero:Terror 20`,
  `director:Christopher Nolan` (o `director:Nolan 5`), `decada:1980 10`, `saga:Harry Potter`, `serie:Breaking Bad`,
  `pelicula:Titanic`, `peliculas 50`, `episodios 500`, `horas 200`, `series-completas 10`, `anime-peliculas 10`,
  `anime-series 5`, `anime-episodios 300`, `anime-completas 3`, y por idioma `idioma-episodios:<versión> N`,
  `idioma-peliculas:<versión> N` e `idioma-series:<versión> N` (versiones: `ingles`, `vose`, `ingles-sin-subs`,
  `castellano`, `anime-castellano`, `anime-jap-sub-es`, `anime-ingles`, `anime-jap-sub-en`, `anime-jap-sin-subs`). Se
  calcula al crearlo; 🗑️ Borrar trofeo lo quita (lo ya cobrado no se devuelve).
- **Con fechas** (eventos de temporada): cualquier condición puede llevar `desde:AAAA-MM-DD` y `hasta:AAAA-MM-DD`
  (días en hora de Madrid, incluidos) y solo cuenta lo que se empezó a ver entre esas fechas:
  `genero:Terror 5 desde:2026-10-01 hasta:2026-10-31` (Halloween), `genero:Familia 3 desde:2026-12-20 hasta:2027-01-06`
  (Navidad), `horas 10 hasta:2026-12-24`. La descripción dice las fechas. Pasado el `hasta`, solo lo ve quien lo
  consiguió.
- **🍿 Ocultar mis logros de Plex** (en tu 🏅 Logros y en ⚙️ Mis ajustes, si tienes Plex vinculado): tus logros de Plex no se anuncian, los
  demás no los ven en tu perfil (ni tu pantalla 🍿 Plex), no sales en los rankings de logros de Plex, el Duende no los
  cuenta y no se te dan los roles de Gordos. En el ranking semanal y en los de horas sí sales (no son logros).
- No hay trofeos por país: Tautulli no da el país de las películas.

### Logros de Plex por idioma

De cada reproducción vista por alguien con Plex vinculado se pide a Tautulli (`get_stream_data`, `systems/plexIdiomas`)
el idioma del **audio** que se oyó y de los **subtítulos** que se vieron (los forzados, que solo traducen carteles, no
cuentan). Se pide poco a poco, lo más reciente primero: 1.500 por sincronización y 5.000 con el botón 📼 Sincronizar
(solo lee la base de datos de Tautulli, no molesta a Plex). Cada reproducción cuenta en las versiones que cumpla:

| Versión | Series y películas | Anime |
|---|---|---|
| 🇬🇧 Inglés | audio en inglés (con o sin subtítulos) | doblado al inglés |
| 📝 VOSE | audio en inglés con subtítulos en castellano | — |
| 🎧 Sin subtítulos | audio en inglés sin subtítulos | audio en japonés sin subtítulos |
| 🇪🇸 Castellano | audio en castellano | doblado al castellano |
| 🇯🇵 Japonés subtitulado | — | japonés con subtítulos en castellano · japonés con subtítulos en inglés |

El español latino cuenta aparte cuando la pista lo dice ("Latino", "Latinoamérica", es-419) y no suma en castellano.
Un episodio o película visto en dos idiomas cuenta en los dos; visto dos veces en el mismo, una vez.

| Versión | Episodios | Películas | Series enteras |
|---|---|---|---|
| 🇬🇧 Inglés | 10 🟢 300 · 100 🟡 1.500 · 500 🎰 6.000 | 5 🟢 300 · 25 🟡 1.500 · 100 🎰 6.000 | 1 🟡 1.000 · 5 🎰 5.000 |
| 📝 VOSE | 10 🟢 300 · 100 🟡 1.500 · 500 🎰 6.000 | 5 🟢 300 · 25 🟡 1.500 | 1 🟡 1.000 · 5 🎰 5.000 |
| 🎧 Inglés sin subtítulos | 25 🟡 1.200 · 250 🎰 6.000 | 10 🟡 1.200 | 1 🎰 4.000 |
| 🇪🇸 Castellano | 10 🟢 200 · 100 🟡 1.000 · 500 🎰 4.000 | 5 🟢 200 · 25 🟡 1.000 · 100 🎰 4.000 | 1 🟡 800 · 5 🎰 3.500 |
| 🎌 Doblado al castellano | 12 🟢 300 · 100 🟡 1.500 · 500 🎰 6.000 | 3 🟢 300 | 1 🟡 1.000 · 5 🎰 5.000 |
| 🎌 Japonés + subtítulos en castellano | 12 🟢 300 · 100 🟡 1.500 · 500 🎰 6.000 | 3 🟢 300 | 1 🟡 1.000 · 5 🎰 5.000 |
| 🎌 Doblado al inglés | 12 🟢 300 · 100 🟡 1.500 | 3 🟢 300 | 1 🟡 1.000 |
| 🎌 Japonés + subtítulos en inglés | 12 🟢 300 · 100 🟡 1.500 · 500 🎰 6.000 | 3 🟢 300 | 1 🟡 1.000 |
| 🎌 Japonés sin subtítulos | 12 🟡 1.500 · 100 🎰 6.000 | — | 1 🎰 5.000 |

Además, el trofeo de [serie en un idioma](#trofeos-de-plex) de cada serie que alguien termina entera en una versión.

**🔍 Diagnóstico** (Panel admin → Plex → 🏆 Trofeos → 🔍 Idiomas): cuántas reproducciones de los vinculados hay de cada
audio y subtítulo (y cuántas sin dato o pendientes) y qué nombres de idioma no se reconocen (pregunta a Tautulli por
las últimas 15 guardadas como "otro"), para ajustar `plexIdiomas.codigoIdioma`. Para comprobarlo todo contra el
Tautulli de verdad sin tocar la BD: `npm run plex:check` (ver [Datos, logs y despliegue](#16-datos-logs-y-despliegue)).

### Trofeos sociales de Plex

Con la copia del historial de todo el servidor y cuándo llegó cada película y cada episodio a Plex (`added_at` de las
fichas de Tautulli, que se guarda desde la migración 018):

- **Cine compartido**: ver la misma película (aunque sea otra copia, p. ej. la 4K) que otro vinculado el mismo día
  (hora de Madrid). Cuenta cada vez.
- **Sin spoilers**: episodios y películas distintos vistos en las 24 h desde que llegaron a Plex.
- **Primero del servidor**: ser el primero de todo el servidor (vinculado o no) en ver un estreno, algo en su primera
  semana en Plex.

Lo que no tiene la fecha de llegada (fichas pedidas antes de la migración 018) no cuenta para los dos últimos hasta que
se vuelve a pedir su ficha (las series vistas en el último mes, cada 3 días; las películas, cada 30).

### Roles por Gordos del Plex

En Panel admin → Plex → 🏆 Trofeos → 🎰 Roles de Gordos se elige un rol para 1, 5 y 10 logros de Plex 🎰 (Gordo del
Plex) conseguidos (`plex.rol_gordos_1`, `_5` y `_10`; menú vacío = sin rol). Se dan después de cada cálculo de los
logros de Plex (cada 30 min, con 📼 Sincronizar y al elegir el rol), como los roles de nivel: solo se dan, no se quitan.
A quien oculta sus logros de Plex no se le dan. El bot necesita "Gestionar roles" y estar por encima de esos roles.

### Dificultad de los logros de Plex

Cada logro de Plex (fijo o trofeo) es 🟢 **Fácil**, 🟡 **Normal** o 🎰 **Gordo del Plex** (los más difíciles). Se ve
en `/perfil` → 🏅 Logros (junto a la categoría y, dentro del filtro 🍿 Plex, cuántos tienes de los que hay de cada
dificultad: «Fácil: **3**/26 · Normal: … · Gordo del Plex: …») y en el anuncio (allí con sus emojis 🟢 🟡 🎰). Los
trofeos automáticos: temporada 🟢; serie, serie en un idioma, saga y director 🟡, y 🎰 si son largos (100 episodios o
más, 8 películas de saga, 10 de un director); género 🟢 con 10 películas y 🟡 con 25; década 🟡. Los de admin, la que
elija el admin. Panel admin → Plex → 🏆 Trofeos cuenta los creados de cada dificultad.

**Anuncios**: cada logro desbloqueado (de cualquier categoría) se anuncia en el canal de logros mencionando a quien lo
consigue: "🎉 @alguien desbloqueó logros: 🏅 …". El canal se elige en Config Global → Logros; en este servidor es el
mismo que el de las subidas de nivel (`874776941000020018`, lo pone la migración 014). Sin canal, no se anuncia.

Se ven en `/perfil` → 🏅 Logros (antes era `/logros`) en **bloques que no repiten lo que pinta la imagen** (#1258):
arriba las **medallas dibujadas** de la página (#1075: las conseguidas con visto dorado, las pendientes con su aro y
porcentaje y las secretas con «?» y «???», sin revelar secretos sin conseguir ni logros de Plex ocultos a otra
persona); debajo, `Cobrados N · Página x/y` y una fila por logro con su **nombre en negrita**, descripción, categoría
(con la dificultad en 🍿 Plex), rareza (`solo el 9 %` o `nadie lo tiene todavía`) e importación (`📼 importación 50 %`),
sin barras ASCII ni «Completados»; con 🕒 Últimos conseguidos lleva además la fecha. Luego el desplegable **Qué logros
ver** —categorías y las vistas 🎯 A punto de conseguir (los que están en marcha, de los más cerca a los menos) y 🕒
Últimos conseguidos (del más reciente al más antiguo), con **⭐ Mi vitrina** en tu perfil y 🔎 **Buscar por nombre**
(sin tildes ni mayúsculas y sin secretos sin conseguir)— y, con 🍿 Plex elegido, otro desplegable **Qué logros de Plex
ver** (todos, 🏆 solo los trofeos o una dificultad) más el bloque `### 🍿 Plex por dificultad` (Fácil, Normal y Gordo
del Plex con cuántos tienes de los que hay). Debajo, `◀ ▶ 👁️ Ver secretos · 🔢 Ir a página · 🍿 Ocultar/Ocultar mis
logros de Plex · ℹ️` (el ℹ️ explica en privado la rareza, los secretos, ocultar Plex y la importación) y las pestañas
y **Más**. Sin imagen (si falla el dibujo) salen también `Completados N/M (P %)` y el estado y progreso de cada logro
en texto. Los premios en monedas se cobran solos al conseguir cada logro (con su impuesto de ingreso; los de la
importación de Plex con su %) y no hay menú de reclamar: los botones antiguos de mensajes ya enviados responden que ya
se cobra solo y no pagan. En el perfil de otra persona se ven sus logros. **A quien no tiene Plex vinculado no le
salen los logros de Plex que no tiene** (ni cuentan en su total de logros, en el perfil ni para el Duende); los que ya
consiguió, sí. El ranking de logros está en 🏆 Rankings.

**⭐ Vitrina de logros**: en tu 🏅 Logros, la opción **⭐ Mi vitrina** del menú de filtros abre una pantalla privada para
elegir hasta **3 logros conseguidos** (lista paginada, búsqueda por nombre sin tildes y 🧹 Vaciar para dejarla vacía).
Solo se pueden elegir logros completados. La pantalla (#1258) lleva la **vista previa dibujada** arriba (#1077: avatar,
apodo del servidor con su color de nombre, color elegido y vitrina, o «Vitrina: vacía»), `Página x/y · N logros`, el
desplegable «Elige hasta 3 logros», `◀ ▶ 🔎 Buscar · 🧹 Vaciar` y `👤 Perfil · ℹ️` (el ℹ️ explica en privado las
reglas); los nombres de la vista previa no se repiten en texto (sin imagen sí salen). **Elegir en el desplegable no
guarda**: repinta la pantalla con el aviso **⏳ Cambios sin guardar** y muestra **✅ Guardar** y **Cancelar**; sin
cambios pendientes no salen esos botones. Cancelar vuelve a lo guardado sin cambiar nada y 🧹 Vaciar sigue vaciando al
momento; Guardar comprueba otra vez que los logros son tuyos y visibles y los guarda (pulsarlo dos veces no rompe nada).
La selección pendiente viaja en el customId en un código corto (sobrevive a un reinicio, sin migración), respeta la
página y la búsqueda, y los menús de mensajes ya publicados también enseñan la vista previa. Se enseñan en `/perfil` →
👤 Perfil en el campo **⭐ Vitrina**; a otras personas no se les muestran los logros de Plex que quien los consiguió haya
ocultado.

---

## 6. Perfil

`/perfil [usuario] [seccion]` junta todo lo de una persona en pestañas, que salen siempre en la última fila (la
actual, resaltada). Sustituye a `/nivel`, `/logros` y `/banco`. Todas sus pantallas (Perfil, Economía y sus
subpantallas, Logros, Vitrina, Comparar, Color, Plex, Recompensas, Rankings, Mis ajustes y los avisos) usan **Components V2**; la
navegación edita el mismo mensaje (los mensajes antiguos en embed se convierten al pulsar) y solo **◄ Perfil** de la
portada del casino abre el perfil en un mensaje nuevo privado. Las menciones del texto no avisan a nadie y las
respuestas se difieren antes del trabajo lento. Con **`privado:sí`** la respuesta se ve solo quien lo
pide (no se publica en el canal) y todo lo que se abre desde ahí (pestañas, economía, juegos, apuestas, casino, Plex,
comparar, color, vitrina, presentación...) también queda en privado, aunque se reinicie el bot; sin la opción, todo
sigue en público igual que antes. Lo que es público por naturaleza (retos y revanchas, sesiones de cine, hablar al
Duende, mesas de póker o bingo, publicar un panel compartido) sigue saliendo al canal, y los demás paneles efímeros
(como `/duende` o `/plex`) no cambian. La preferencia no se recuerda: se elige cada vez. También se abre con **clic
derecho (o mantener pulsado en el móvil) en una persona → Apps → Ver perfil** (#990): abre su perfil en privado con las
mismas pestañas, respetando la economía y los logros de Plex que esa persona haya ocultado, y le valen las mismas
restricciones que a `/perfil` (ACL, canales, roles, comando desactivado y modo mantenimiento). Sobre un bot responde en
privado que los bots no tienen perfil. Con **`con:@otra`** (o desde
el botón **⚖️ Comparar con otra persona** de 👤 Perfil) enseña los dos perfiles lado a lado, con el nombre visible de
cada miembro en su columna:
nivel, XP, puesto, voz (total y del mes, con «desde el DD/MM» si hay voz registrada y el registro del mes es parcial), logros, racha, economía
y Plex, respetando en cada columna la economía y los logros de Plex que esa persona haya ocultado a quien mira. Encima se
dibuja la comparación (#1077/#1262): las dos personas enfrentadas con sus avatares y apodos y cinco barras (Nivel, XP del mes,
Logros, Racha y Horas en voz), sin economía ni Plex en la imagen ni en su descripción. Con imagen, cada bloque de persona
lleva solo lo que la imagen no pinta (rango y puesto, XP total y lo que falta para el siguiente, voz del mes, economía y
Plex), y sin imagen sale el texto completo de siempre. Los botones y selectores de comparar siguen funcionando igual y
conservan el origen `_sec_<sección>`.

| Pestaña | Qué hay |
|---|---|
| 👤 Perfil | Portada corta por secciones que se abren (#1148). Encabezada por la **tarjeta dibujada** (#684/#692): avatar, nombre (el apodo del servidor, el mismo que en la cabecera y en el respaldo en texto), rango (el título de nivel, sin emoji; «Sin rango» si no hay), nivel, XP, puesto, **⭐ Vitrina** con los logros elegidos (a otras personas sin los de Plex ocultos) y la gráfica **📈 XP · últimos 30 días** con su media (si no hay XP en esos 30 días o no hay historial, en la gráfica pone «Sin XP estos 30 días»); el fondo, el patrón, el marco, el anillo del avatar y el acento de rango, barra, «NIVEL», vitrina y gráfica son los de su rango de nivel (o los del estilo elegido en ⚙️ Mis ajustes), con nombre y nivel en blanco, y sin rango o con un título propio desconocido usa el estilo de serie gris. Al abrir `/perfil` la tarjeta hace una sola vez un **barrido de luz** diagonal (~1,5 s en fotogramas de 60 ms y 1,3 s quieta; GIF sin bucle de 700 px, con el reflejo y la paleta del color de cada rango y último fotograma igual a la tarjeta fija); al abrir o cerrar secciones, al volver a la pestaña o al repintar sale fija, y si tarda más de 2 s o falla sale la fija; el GIF o adjunto de la animación anterior no se reutiliza. Debajo va el aviso de la última acción si lo hay, **🗂️ Secciones** («Elige qué parte de tu perfil quieres ver.» / «…de su perfil…») y dos filas con **Abrir ▸**: **📈 Progreso** (🎯 próxima recompensa con nivel, rol y niveles que faltan; 🎙️ horas en voz y 🔥 racha si la hay) y **🙋 Sobre mí** (💬 presentación recortada a una línea y 💵 efectivo y 🏦 banco si se puede ver), y las pestañas y **Más**. Cada sección se abre en el mismo mensaje con la tarjeta fija, el aviso, la cabecera con **◀ Secciones** y sus filas: en Progreso, 🎯 **Próxima recompensa** (rol, niveles que faltan y descripción) con **🎭 Rangos**, 🎙️ **Voz** (total, mes con «desde el DD/MM» si toca y racha) con **📊 Récords**, **📊 Más detalles** y **⚖️ Comparar**; en Sobre mí, la presentación entera con **✏️ Editar** (solo propio), **💵 Efectivo**, **🏦 Banco**, **🏆 Premios semanales** si los hay, **💰 Economía** con **💰 Ver** y **🍿 Plex** (si está vinculado y no oculto). Lo vacío no se enseña (ni «Sin racha activa» ni «Sin recompensa siguiente»), pero sin próxima recompensa queda 🎭 Rangos y, sin presentación en el perfil propio, «Sin presentación» con ✏️ Editar. Lo que ya pinta la tarjeta no se repite en texto; sin imagen sale todo el dato en texto de respaldo. En el perfil ajeno no hay ✏️ ni Más, ni dinero, premios ni 💰 Ver si oculta su economía (tampoco nada que lo delate), y Plex solo si está vinculado y no oculto; un `customId` manipulado no da datos ni acciones. Las subpantallas abiertas desde una sección (Rangos, Récords, Más detalles, Comparar y su elegir, Plex…) vuelven con **◀ Progreso** o **◀ Sobre mí** a esa sección; tras ✏️ Editar se repinta Sobre mí con el aviso (modal `presentacion_modal_sec_sobremi`), y el botón/modal antiguos siguen funcionando. **📊 Más detalles** (#1262) es una portada con **🗂️ Secciones** y tres filas con **Abrir ▸**: **📈 Progreso** (✨ XP total, 🏅 logros X/Y, 🏆 premios semanales si los hay y 📈 XP de los últimos 30 días con su total y aviso de pocos días), **🎁 Ventajas** (las activas y las del siguiente nivel en dos bloques) y **🕒 Hitos y ritmo** (🕒 últimos hitos, ⏳ a tu ritmo solo en tu perfil según la XP de los últimos 7 días, y el evento ⚡ de XP si está activo). Cada sección lleva **◀ Secciones** y conserva el origen `_sec_<sección>` al volver a 👤 Perfil. Los botones y mensajes publicados antes siguen funcionando. |
| 💰 Economía | Portada corta con el **donut dibujado del patrimonio** (#1075/#1257): banco, efectivo, negocios (lo pagado) y cripto valorada, con el total en el centro y el apodo del servidor dentro; el anillo se llena y las cifras suben una sola vez al entrar (GIF sin bucle de ~1,5 s + 1,3 s quieto; al abrir o cerrar secciones y al repintar sale fijo, y si falla o tarda más de 2 s, fijo). Debajo, el aviso de la última acción si lo hay, el índice **🗂️ Secciones** con 💸 **Mover y guardar** (🏦 Ingresar · 💵 Sacar · 💸 Transferir), 🎯 **Retos y ajustes** (📋 Encargos · 📨 Invitaciones en privado · 🏪 Negocios), 🛡️ **Seguridad y ahorro** (🛡️ Límite de pérdidas · 🛡️ Seguro antirrobo · 📈 Depósito · 🙈/👁️ Ocultar/Enseñar mi economía y rankings), 📈 **Evolución y patrimonio** (📈 Últimos 30 días con 📜 Movimientos, 🏦 Patrimonio, ⏳ Próximo cobro) y 🧾 **Fuera del gráfico** (🥷 Dinero negro con ℹ️ privado, 🎰 Casino, 🎒 Objetos, 💹 Cartera cripto). Cada sección se abre en el mismo mensaje con sus filas (título, explicación y botón) y **◀ Secciones**; el **🧙 préstamo del Duende** queda fijo con 🧙 Devolver mientras lo haya. Lo vacío no se enseña (dinero negro, cartera, próximo cobro y 30 días); lo que pinta el donut no se repite en texto salvo que no haya imagen; sin imagen sale el texto con todas las cifras y acciones. En la economía ajena solo salen Evolución (con Movimientos) y Fuera del gráfico, sin acciones; oculta, como antes. Tras usar una acción que repinta la pantalla se vuelve a la sección donde se estaba, y las subpantallas conservan el origen `_sec_<sección>` (también tras paginar, filtrar, renovar, comprar o vender, confirmar o cancelar): negocios, encargos e invitaciones vuelven a Retos; límite, seguro y depósito a Seguridad; Movimientos a Evolución. Las subpantallas van por bloques y filas (#1263): **Movimientos** con la gráfica, `Página x de y · N movimientos`, la lista, los desplegables de tipo y `◀ ▶ ◀ Economía · 📤 Exportar` (lo que pinta la gráfica no se repite en texto; sin imagen sí); **Negocios** con `🏪 Tus negocios`, `📊 Tu dinero` y la capacidad de hoy en bloques, el desplegable de comprar o vender y `🧼 Depositar dinero negro · ◀ Economía · ℹ️`; **Seguro**, **Depósito** y **Límite de pérdidas** en bloques cortos con sus cantidades y botones (`🔁 Renovar seguro`, plazos de depósito, `✏️ Poner o cambiar` y `🗑️ Quitar`); **Depósito en curso** con importe, interés, vencimiento y `❌ Cancelar depósito`, y su confirmación con las cantidades a la vista; **Encargos** con un bloque por encargo (dificultad, premio y progreso); **Invitaciones** con Resumen, Recompensa, últimos invitados y quién más invita separados. Las explicaciones largas van en `ℹ️` privado. Los botones y `◀ Economía` publicados antes siguen funcionando; ver [Dinero](#7-economía-banco-tienda-e-inventario) |
| 🎲 Juegos | Abre `/casino` en un mensaje nuevo privado (casino, apuestas, retos, mis jugadas y stats) |
| 🏅 Logros | Página de medallas dibujadas (#1075/#1258) y filas con nombre, descripción, categoría, rareza e importación, filtros, búsqueda, secretos, páginas e ℹ️ privado; ver [Logros](#5-logros) |
| 🏆 Rankings | Uno a la vez, con un menú: 📈 Nivel (con páginas) · 🎙️ Voz (horas del mes y de siempre) · 💰 Riqueza (efectivo + banco) · 🎰 Casino · 🏅 Logros · 💎 TTCL · 🍿 Plex · ⭐ Valoraciones · ⚽ Apostadores · 🔥 Rachas · 📅 Esta semana · 📆 XP del mes (XP ganada cada día del mes en curso, desde el día 1 en hora de Madrid; si el historial empezó a mitad de mes lo dice con «desde el DD/MM») · 🗓️ Semanas · 🏦 Patrimonio neto. Cada pantalla va por bloques (#1259): los rankings con podio llevan la imagen arriba y, debajo, una fila por persona del 4.º al 10.º con su cifra, la flecha y el detalle en una segunda línea pequeña (nivel y rango, efectivo y banco, etc.), la página, el desplegable **Qué ranking** y `⏮️ ⏭️ ℹ️`; 🍿 Plex y ⭐ Valoraciones llevan un título `###` por ranking, separados, con «Nadie todavía.» donde no hay datos y sin soltar el título; 📅 Esta semana es un top 10 en filas con el aviso ⚠️ de canal sin configurar a la vista; 🗓️ Semanas va en un bloque por semana. Las reglas del pie se explican en privado al pulsar `ℹ️`. Sin imagen (si falla el dibujo), el podio sale en texto con los diez puestos. En todos, si participas y no sales en la lista visible, aparece al final «👤 Tu puesto» con tu posición y tu dato (en Plex, Valoraciones y Voz, al final del bloque en el que participas). Quien oculta su economía no sale en 💰 Riqueza, 🏦 Patrimonio neto ni 💎 TTCL (tampoco en /cripto) ni cuenta en el puesto de los demás; su propio «👤 Tu puesto» sale marcado «🙈 oculto para los demás» (en un mensaje público sin cifras; en privado, con ellas). Quien ya no está en el servidor no sale en los rankings actuales ni ocupa puesto (tampoco en la ficha 🏆 Ranking ni en ⚖️ Comparar, donde sale «Sin puesto»); si vuelve, reaparece con lo que tenía. Si no se puede saber quién está (miembros sin cargar, fallo, tardanza o respuesta parcial de Discord), no se filtra a nadie. El resto de rankings (casino, Plex y sus herramientas, cripto, apuestas, liga, invitaciones y sonidos) hacen lo mismo; el histórico 🗓️ Semanas conserva a sus ganadores |

**🖼️ Tarjeta y cabeceras** (#684): la tarjeta de 👤 Perfil se dibuja en el bot con `src/paneles/perfilDibujo/` y se sube como imagen del contenedor V2; el nombre del adjunto sale de los datos, así que si la imagen no cambia entre dos pulsaciones se reutiliza la ya subida (sin volver a dibujarla ni mandarla) y al cambiar de pestaña se sustituye sin dejar adjuntos huérfanos. Todas las pantallas del panel sin dibujo propio llevan la **cabecera pequeña** dibujada (avatar, título y nombre; la segunda línea es siempre la persona del perfil que se mira, con el color de nombre elegido si lo tiene): subpestañas, subpantallas, Mis ajustes, avisos, cumpleaños, equipos, color, lista y búsqueda, Más, 📌 Pendiente, Más detalles, las vistas del pase sin dibujo, los rankings sin podio y las subpantallas de 💰 Economía; **💰 Economía** (principal) no la lleva, ni los formularios; Logros, Movimientos, 💰 Economía, Recompensas, Comparar, Plex y Vitrina llevan su dibujo propio (#1075, #1077). Con imagen, el título de texto no se repite (tampoco en la vista previa del color de nombre); si el título lleva segunda línea, una mención, el servidor o texto que la cabecera recorta o vacía, se conserva aparte. Si el avatar tarda más de 1,5 s o falla se dibuja la inicial; los fallos no se cachean y una imagen sin avatar no comparte nombre con la que sí lo lleva. Los nombres largos, con emojis o raros y los perfiles vacíos no rompen la tarjeta. La tarjeta y la cabecera usan el apodo del servidor (`member.displayName`, con los mismos respaldos), también en el respaldo sin imagen de 👤 Perfil; si cambia el apodo se redibuja. Toda respuesta se difiere antes de dibujar o descargar y el dibujo usa resvg en async; se registra con `createLogger` cuánto tarda el dibujo y el envío (ms y KB). La subida y reutilización de imágenes queda en `src/paneles/perfil/imagenBase.js` e `imagen.js` para el resto de imágenes del panel (#1074, #1075, #1077).

**🖼️ Estilo de la tarjeta según el rango** (#692): los diez rangos de la serie (Bronce, Hierro, Plata, Oro, Platino, Diamante, Master, Grandmaster, Perro y Mamut) tienen degradado, acento y patrón propios (al 13 %, cubriendo todo el alto; los rayos del Oro, centrados en el avatar) en la tarjeta grande de 👤 Perfil; sin rango o con un título propio que no sea de la serie se usa el estilo de serie gris. El rango bajo el nombre sigue siendo el real: el estilo solo cambia colores y patrón, y los demás ven tu tarjeta con tu elección y tu apodo del servidor. En ⚙️ Mis ajustes, la fila **🖼️ Tarjeta** de 🎨 Perfil y lo personal enseña el estilo actual y abre un menú privado con una línea y el desplegable **Elige el estilo de tu tarjeta** con **Automática** y solo los rangos del servidor ya alcanzados, anteriores al actual y con diseño; **⚙️ Mis ajustes** vuelve a su sección e **ℹ️** explica en privado las reglas. Al elegir se dibuja la vista previa de la tarjeta grande real y se confirma con ✅ Confirmar o se cancela con ↩️ Cancelar (sin rangos anteriores se explica por qué en vez de un menú vacío; si falla el dibujo se puede confirmar sin imagen). La elección es por servidor y persona (tabla `perfil_tarjeta`, migración 120) y se valida al elegir, al confirmar y al dibujar: si bajas de nivel o el admin cambia los títulos y el rango ya no está alcanzado, se dibuja la automática sin borrar la elección; un menú antiguo con un rango no alcanzado se rechaza. Pedir un estilo o cambiar de rango redibuja la tarjeta (el nombre del adjunto incluye la clave del estilo) y el GIF de la tarjeta conserva el estilo y sigue dentro del límite de 2 s.

**🖼️ Pase y rankings dibujados** (#1074/#1259): en 🏆 Rankings, los de una sola lista (📈 Nivel en la página 1, 🎙️ Voz con sus dos bloques, 💰 Riqueza, 🎰 Casino, 🏅 Logros, 💎 TTCL, ⚽ Apostadores, 🔥 Rachas, 📆 XP del mes y 🏦 Patrimonio neto) llevan un **podio dibujado** con los tres primeros (nombre con el apodo del servidor y su cifra; 3.º, 2.º y 1.º suben al elegir el ranking, GIF sin bucle que acaba igual que la imagen fija, y si la animación tarda o falla sale la fija). El texto sigue desde el 4.º puesto, con el detalle en una segunda línea pequeña, y «👤 Tu puesto» se mantiene; 🍿 Plex, ⭐ Valoraciones, 📅 Esta semana (top 10 en filas) y 🗓️ Semanas (un bloque por semana) siguen en texto con la cabecera pequeña, y sin imagen el podio sale en texto con los diez puestos. El podio sale de la misma lista que el texto, también con la economía oculta (#997): quien la oculta no aparece en el podio ni en el texto de 💰 Riqueza, 🏦 Patrimonio neto ni 💎 TTCL, y no deja huecos; con menos de tres personas solo se pintan las columnas que hay; si no hay datos, no hay podio y sale el texto con la cabecera. En 🛡️ Pase, la vista Resumen lleva el **camino del pase** dibujado con diez niveles (1-10 o 11-20 según el nivel) y su estado (cobrado en dorado, alcanzado, por alcanzar), animado una sola vez hasta tu nivel al entrar; la vista 🏆 Top usa el mismo podio (nivel de cada uno). Las imágenes usan el apodo del servidor y no pintan emojis; si falla el dibujo o la subida se ve la pantalla sin imagen con todos los datos en texto. Las piezas comunes (`imagen.js` con imágenes animadas y fijas, `imagenPodio.js`, `imagenPase.js` y `rankingsPodio.js`) quedan reutilizables para #1077.

**🔺 Flechas en 🏆 Rankings** (#694): cada puesto visible de 📈 Nivel, 🎙️ Voz (los dos bloques), 💰 Riqueza, 🎰 Casino, 🏅 Logros, 💎 TTCL, ⚽ Apostadores, 🔥 Rachas, 📆 XP del mes y 🏦 Patrimonio neto dice cuánto ha subido o bajado desde la semana pasada: **▲N**, **▼N**, **=** o **🆕** si entra (también en el podio, dibujado con triángulos, «=» o NUEVO, y en «👤 Tu puesto»). No llevan flechas 🍿 Plex, ⭐ Valoraciones, 📅 Esta semana ni 🗓️ Semanas; 📆 XP del mes y 🎙️ Voz del mes no las llevan la primera semana del mes. La foto semanal de todos los puestos (tabla `ranking_fotos`, migración 122) se guarda una sola vez por semana (lunes desde las 10:00 de Madrid, o al arrancar esa misma semana si el bot estaba apagado) sin bloquear el bot ni pedir miembros uno a uno; sin foto anterior no hay flechas y una semana sin foto no inventa cambios. Quien oculta su economía queda fuera de la foto de riqueza, patrimonio y TTCL, y las flechas solo salen junto a quien ya aparece en el ranking, así que no delatan a nadie oculto.

**🖼️ Logros, economía y movimientos dibujados** (#1075): en 💰 Economía el **gráfico del patrimonio** es la única imagen de la pestaña (donut de banco, efectivo, negocios y cripto, total en el centro y el apodo del servidor dentro; «TU PATRIMONIO» en tu perfil y «SU PATRIMONIO» en el de otra persona), con las mismas cifras que los campos del texto, también con valores a 0 o negativos. En 🏅 Logros se dibujan las medallas de la página (3×2): conseguidas con visto dorado, pendientes con su aro y porcentaje, y «?» en las secretas; usa la misma lista y resumen que el texto y no revela secretos sin conseguir ni logros de Plex ocultos. Desde #1258 la imagen va arriba y las filas no repiten estado ni progreso cuando hay imagen (sí sin ella). En 📜 Movimientos se dibuja la **línea de tu dinero en 30 días** con el cambio neto y las fechas; con pocos días el texto y la imagen dicen «desde el DD/MM», con 0 o negativos no se rompe, y con la economía oculta no se dibuja la línea ni se enseña nada del dinero ajeno; en el perfil de otra persona dicen «SU DINERO · 30 DÍAS» y «Su dinero» («TU…» en el tuyo), también sin historial, y no comparten adjunto con la propia. Las de Logros y Movimientos son estáticas (sin GIF); el donut de Economía se anima una sola vez al entrar (#1257, ver la fila de 💰 Economía). Usan el apodo del servidor en lo que pinta nombres; si no cambian se reutiliza el adjunto, y si falla el dibujo o la subida sale todo en texto (con la cabecera pequeña donde la haya). Piezas: `perfilDibujo/economia.js`, `logros.js` y `movimientos.js`, y `perfil/imagenEconomia.js`, `imagenLogros.js` e `imagenMovimientos.js`; `patrimonioDiario.evolucion` añade `desde`, `hasta`, `parcial` y `puntos`; `patrimonio.valorNegocios` se exporta.

**🖼️ Recompensas, comparación, Plex y vitrina dibujados** (#1077/#1262): en 🎭 Recompensas, la **escalera de rangos** usa los títulos de `xp_level_titles` de cada servidor, con el nivel dentro de cada barra, el nombre debajo y el avatar de la persona sobre el rango en el que está (los futuros atenuados; dos filas de nombres si hay muchos); con imagen la escalera no se repite en texto y debajo queda `### 🔑 Roles y permisos` con los roles y permisos o «Sin recompensas · No hay roles configurados aún.»; sin imagen sale el texto completo con **🪜 Rangos de nivel** marcando el rango actual, y al mirar a otra persona dice «SU CAMINO DE RANGOS». En ⚖️ Comparar se dibujan las dos personas con **Nivel, XP del mes, Logros, Racha y Horas en voz**, sin economía ni Plex en la imagen ni en su descripción; con imagen el texto queda en un bloque por persona con rango y puesto, XP total y lo que falta, voz del mes, economía y Plex (sin repetir lo que pinta la imagen), y sin imagen sale el texto completo. En 🍿 Plex se dibujan horas, películas y series y la barra de idiomas con su leyenda («TU PLEX»/«SU PLEX»), sin carátulas; con imagen la cuenta, `### 📺 Series y logros`, `### 🔥 Récords` y `### 🎯 Te falta poco` van separados y no se repiten lo visto ni los porcentajes de idioma, solo el detalle de VOSE y sin subtítulos en letra pequeña; oculto y sin vínculo queda una línea, y sin imagen sale el texto completo. En ⭐ Vitrina se dibuja la vista previa de la tarjeta con avatar, apodo del servidor con su color de nombre, el color y la vitrina elegida. Las cuatro son estáticas, no pintan emojis, reutilizan el adjunto si no cambian y llevan descripción; si falla el dibujo o la subida sale la pantalla en texto. Piezas: `perfilDibujo/recompensas.js`, `comparar.js`, `plex.js` y `vitrina.js`; `perfil/imagenRecompensas.js`, `imagenComparar.js`, `imagenPlex.js`, `imagenVitrina.js` e `imagenPersonas.js`; `xp.nivelDe` y la descripción de cada galería en `imagenBase.js`.

**📊 Récords personales** (#995/#1262): el botón **📊 Récords** de 👤 Perfil → 📈 Progreso (también en el perfil de otra persona, con los mismos permisos y comprobación de quién abrió el panel) abre las tres mejores marcas —**📈 Mejor día de XP**, **🎙️ Mejor día en voz** y **🔥 Mejor racha**— con su valor y la fecha del día en que se lograron, dibujadas en una imagen con el apodo del servidor y la maqueta aprobada (tres bloques MEJOR DÍA, MÁS VOZ y MEJOR RACHA), con **ℹ️** que explica en privado cómo se apuntan y las pestañas y **Más**. Con imagen las cifras no se repiten en texto (sin imagen sí salen) y el mensaje de vacío sale cuando toca; si falla el dibujo o la subida sale la pantalla en texto. Van en la tabla `perfil_records` (migración 121), separada de `xp_diaria` (que solo guarda 62 días) y de `xp_voz_diaria`, con lo que hay al migrar: mejor día de XP, mejor día de voz y `streak_max` (la racha antigua sale sin fecha, no se inventa). Un día o una racha mejor sustituye el récord y limpiar los días antiguos no lo pierde; cortar y retomar una sesión de voz tampoco. Si el historial empezó a contarse a medias (había XP o voz de antes), la pantalla y la imagen avisan desde cuándo cuentan («Tus/Sus récords… desde el DD mmm»), y no se anuncia nada al batir un récord. La imagen no pinta emojis y reutiliza el adjunto si no cambia; la propia y la ajena no lo comparten. Piezas: `src/systems/xp/records.js`, `perfilDibujo/records.js`, `perfil/imagenRecords.js` y `perfil/records.js`.

**🏅 Logros que no comparten dos perfiles** (#994/#1258): en ⚖️ Comparar (y en `/perfil con:@otra`) el botón **🏅 Logros que no comparten** abre, en Components V2 con la cabecera pequeña de la persona del perfil, dos listas con páginas de 5 logros: **Solo tiene A** y **Solo tiene B**, con ◀ ▶ y **⚖️ Volver a la comparación**; la pantalla lleva `### Solo tiene X (N)`, la página, una fila por logro con título `nombre · categoría` (y la dificultad en 🍿 Plex), descripción y, si toca, **⏳ Tu progreso** en porcentaje en pequeño, y «Respeta lo que cada persona haya ocultado». Salen del mismo criterio de «conseguido» y de las mismas categorías activas que 🏅 Logros de cada persona; no revelan logros de Plex ocultos ni secretos que quien mira no tenga (ni nombre, ni descripción, ni recuento que los delate). Si quien mira es una de las dos personas, en los logros que le faltan sale su **⏳ Tu progreso**; si no es ninguna, no se muestra su progreso y lo avisa. Sin diferencias lo dice en una línea y deja el botón de volver, también al comparar a alguien consigo mismo o con una persona sin datos. Los botones conservan el origen `_sec_progreso` cuando se abre desde la sección Progreso. Piezas: `src/paneles/perfil/compararLogros.js`, los botones en `src/perfil/compararLogros.js` y el botón en `comparar.js`; los ids `perfil_clogros_*` y `perfil_compararver_*` se atienden desde `src/commands/progresion/perfil.js`.

**⚙️ Mis ajustes** (#998/#1072/#1261): en tu propio perfil, debajo de las pestañas, hay un desplegable **Más** (solo sale en tu perfil; lo que abre lo ves solo tú): **⚙️ Mis ajustes** se abre siempre en privado y `/perfil seccion:ajustes` entra directo, también en privado. Es una portada con **🗂️ Secciones** («Elige qué ajuste quieres cambiar.») y dos filas con **Abrir ▸**: **🔔 Avisos y privacidad** (el desplegable de los cuatro interruptores: 🔔 aviso del domingo, 📢 anunciar mis niveles, 🙈 ocultar mi economía y 🍿 ocultar mis logros de Plex, con su estado en las opciones y sin repetir las etiquetas en la portada; los dos últimos siguen también en 💰 Economía y 🏅 Logros; la fila **🔔 Avisos por DM** con su resumen de encendidos o no molestar, y **⭐ Privacidad de las reseñas de Plex**) y **🎨 Perfil y lo personal** (cinco filas con su valor actual y su botón: **🎨 Color de nombre**, **🖼️ Tarjeta**, **✏️ Presentación**, **🎂 Cumpleaños** y **⭐ Equipos favoritos**). Dentro de cada sección hay **◀ Secciones** para volver a la portada, y las subpantallas vuelven a su sección con `_sec_<sección>`. **🔔 Avisos por DM** (conserva la clave `avisos` para canal y rol, también en botones y menús ya publicados; sustituye al antiguo `/avisos`, que desapareció) muestra `🔔 N de 31 encendidos`, una línea por aviso con estado y nombre (sin el detalle, que va en las opciones de los desplegables), los desplegables, `🌙 No molestar · ⚙️ Mis ajustes · ℹ️` (la explicación en privado), y los ids `avisos_*` antiguos siguen funcionando. **🎨 Color de nombre** (desde el nivel 50; una línea y el desplegable; dibuja una vista previa de tu nombre y solo lo aplica al pulsar ✅ Confirmar, aunque si falla el dibujo se puede confirmar igualmente; los menús ya publicados siguen funcionando). **✏️ Presentación** (el formulario de siempre, hasta 150 caracteres; vacío la borra; sigue saliendo en 👤 Perfil y el botón y modal ya publicados siguen funcionando; al guardar desde Mis ajustes se repinta 🎨 Perfil y lo personal con el aviso, y desde 👤 Perfil público no se sobrescribe). **🎂 Cumpleaños** (tu cumpleaños y los próximos cinco del servidor en bloques separados, con `📝 Cambiar · 🗑️ Borrar · ℹ️ · ⚙️ Mis ajustes`; guardar con día y mes en un formulario; es por servidor, conserva su clave `cumpleaños` y los anuncios no cambian). **⭐ Equipos favoritos** (tus equipos y sus próximos partidos en bloques separados, desplegable para dejar de seguir, `➕ Seguir equipo · ⚙️ Mis ajustes · ℹ️`; buscar por nombre escribiendo y elegir de una lista de hasta 25 resultados, seguir hasta 10 sin duplicar y dejar de seguir; conserva su clave `favoritos`). **🖼️ Tarjeta** y **🎨 Color** se describen en sus apartados. Los comandos `/presentacion`, `/cumpleaños` y `/favoritos` desaparecieron. Nadie ve ni cambia los ajustes de otra persona, tampoco con `/perfil usuario:`.

**🛡️ Pase** (#1073/#1074): en el desplegable **Más** de tu perfil (solo en el tuyo y en privado) hay **🛡️ Pase**, que conserva sus seis vistas (resumen, niveles, misiones, top, topes e historial) y el menú de temporadas pasadas; el resumen lleva el camino del pase dibujado (niveles cobrados, alcanzados y por alcanzar, animado al entrar) y el top el mismo podio que los rankings; con el pase desactivado en `/paneladmin` la opción desaparece de todas las pantallas y los botones ya publicados muestran el aviso. `/perfil seccion:pase` entra directo y en privado; con `/perfil usuario:otro seccion:pase` avisa de que el pase es solo tuyo, y nadie ve el pase de otra persona. El comando `/pase` desapareció; los botones y menús `pase_*` ya publicados (también en mensajes antiguos en embed) siguen funcionando, se convierten a Components V2 y conservan su clave de permisos `pase` para canal y rol.

**📌 Pendiente** (#999/#1261): en el desplegable **Más** de tu propio `/perfil` hay **📌 Pendiente**, que se abre siempre en privado y también entra directo con `/perfil seccion:pendiente` (con `/perfil usuario:otro seccion:pendiente` avisa de que es solo tuyo; nadie ve el pendiente de otra persona). Enseña, en Components V2 y sin botones para cobrar, un bloque por cosa con su estado en pequeño (**🎁 Completado sin cobrar** si lo hay, **💼 /trabajar**, **📋 Encargos de la semana**, **🧩 Misiones del pase** y **🔥 Racha**) y al final «Solo informa: abrir esto no cobra ni consume nada.». Resume lo que puedes hacer o cobrar ahora y cuándo vuelve lo demás: 💼 **/trabajar** (disponible o cuándo termina su espera, con el mismo cooldown y la misma ventaja que el comando), 📋 **Encargos de la semana** (cuántos llevas hechos, cuándo caducan y si hay alguno completado sin cobrar), 🧩 **Misiones del pase** (cuántas llevas hoy, cuándo salen las siguientes y si hay recompensas del pase sin cobrar) y 🔥 **Racha** de XP (días, si hoy ya cuenta o aún no, y cuándo vuelve a contar). Solo informa: abrir la pantalla no cobra, no consume cooldowns ni crea encargos, misiones, saldos ni filas; no sale lo que esté desactivado en el servidor (pase, racha) ni lo que no tengas permiso de usar por canal o rol (`trabajar`, `pase`). Lleva la cabecera pequeña dibujada (avatar, título y nombre) como el resto de pantallas del panel sin dibujo propio (#684).

**📨 Invitaciones** (#1073/#1263): en tu 💰 Economía hay un botón **📨 Invitaciones** que abre en privado la pantalla de invitados (solo en tu propia economía; en la ajena o si la economía está oculta a los demás no sale), con Resumen, Recompensa, Tus últimos invitados y Los que más invitan en bloques separados, `◀ Economía · ℹ️` (la explicación en privado) y la vuelta a la sección de Economía donde estaba. Conserva su clave de permisos `invitaciones` para canal y rol, y el comando `/invitaciones` desapareció.

**📅 Resumen mensual**: el día 1 de cada mes, desde las 10:00, llega por DM un resumen privado de la actividad del mes
anterior (todos los mensajes de personas en canales no ignorados, XP, voz y logros conseguidos). Solo a quien tuvo
actividad y se puede apagar en `/perfil` → ⚙️ Mis ajustes → 📅 Resumen mensual. Si mensajes y voz empezaron a contarse a mitad y ese inicio
cae en el mes resumido (y no es el día 1), el DM añade «Mensajes y voz se cuentan desde el DD/MM»; el bloque «Este mes»
del ranking de voz dice «desde el DD/MM» igual que 👤 Perfil. Los mensajes y las horas de voz se empiezan a contar con las
migraciones 110 y 111.

**🍿 Plex** (desde 👤 Perfil, o `/perfil seccion:🍿 Plex`; no es una pestaña más porque una fila de botones de Discord
admite cinco): encabezada por el **resumen dibujado** (#1077: horas, películas, series e idiomas, sin carátulas;
«TU PLEX» en el propio y «SU PLEX» con el apodo en el ajeno); debajo, horas, películas y episodios vistos; series terminadas (y cuántas de anime); logros de Plex X/Y; 🎰 Gordos
del Plex y a cuántos está el siguiente rol; récords (horas en un día, atracón, noches); en qué idiomas lo ve ("🇬🇧 Inglés
55 % (📝 VOSE 40 %)") y **🎯 Te falta poco**: series a medias ("3 episodios para terminar *Dark* 📝 en VOSE", con la
versión si todo lo visto es en una) y los logros de Plex más avanzados ("13 películas para **Socio del videoclub**").
Con un botón a 🏅 Logros filtrado por Plex. La de quien oculta sus logros de Plex no la ven los demás y no dibuja nada
(como la de quien no tiene la cuenta vinculada).

**🍿 Rankings de Plex**: los 5 primeros en logros de Plex, 🎰 Gordos del Plex, políglota (logros de idioma) y horas
(este mes, desde el día 1 en hora de Madrid, y de siempre). Solo los vinculados que siguen en el servidor; quien oculta
sus logros de Plex no sale en los de logros. El ranking semanal de Plex tampoco corona ni menciona a quien se ha ido.

**Reseñas de series**: cuando terminas una temporada te llega el DM «Has terminado la temporada N de X», y cuando terminas la serie entera, otro «Has terminado X». Solo cuenta lo que ves desde que el admin activa los avisos, y un episodio suelto no genera ninguno. Con la misma nota de media estrella y las mismas opiniones y topes que las películas.

**📣 Feed de reseñas**: si el admin elige un canal (en `/paneladmin` → 🎬 Plex → ⭐ Reseñas; apagado por defecto), cada reseña nueva sale allí una vez: el título, la nota en estrellas, un extracto de la opinión (300 caracteres como mucho) y quién la ha escrito, mencionado sin aviso. Las que tienen spoilers salen sin texto, con «⚠️ contiene spoilers». Cambiar una reseña no la vuelve a publicar, y las de quien oculta sus reseñas (o las ocultas por moderación) no salen.

**El Duende y las reseñas**: si le preguntas por lo que opina el servidor («¿qué os pareció Dune 2?», «¿qué ha valorado Ana?», «¿cuál es la mejor valorada?»), responde con las reseñas públicas de `/plex` → ⭐ Reseñas. El texto de una reseña con spoilers no lo cuenta: te dice que la tiene.

**📊 Mi cine**: en `/plex` → ⭐ Reseñas, tus estadísticas de cine, solo para ti: cuántas reseñas has escrito (películas y series o temporadas), la media que das frente a la del servidor (solo con las reseñas públicas: las que oculta cada uno no cuentan), tu película mejor y peor valorada, el género y la década que más ves (películas y series vistas, una vez por título, con las fichas de Plex), tu racha de días seguidos viendo algo (la actual y la mejor) frente a la media de la mejor racha del servidor (sin contar a quien oculta sus logros de Plex) y el resumen de tu año hasta hoy: reseñas, horas, películas, episodios, tus series más vistas y la mejor racha del año. Con 🖼️ **Imagen del año**, la misma imagen del 🎞️ Wrapped con tus series del año en curso (solo si has visto alguna). Sin la cuenta de Plex vinculada solo salen tus reseñas.

**🎲 Ruleta de películas**: en `/plex` → ⭐ Reseñas, el «no sé qué ver»: una película al azar de las que hay en Plex y **no has visto** (según tu historial de Plex; lo empezado y no terminado sí puede salir). Con menús para filtrar por **género**, **década** y **duración máxima** (hasta 1 h 30, 2 h o 2 h 30; solo ofrecen lo que te queda sin ver con los otros filtros, y el de duración sale cuando las fichas de Plex ya saben cuánto dura cada película). La ficha enseña los géneros, el director, la biblioteca y la media de las reseñas del servidor, con 📝 **Quiero ver** (la apunta en tu lista de «quiero ver» como ya disponible en Plex), 🎬 **Otra** (nunca repite la que tenías delante) y ⭐ Puntuar desactivado: se puntúa al verla, con el DM que llega al terminarla. Hace falta tener la cuenta de Plex vinculada.

**📚 Listas** (#575): en `/plex` → ⭐ Reseñas, listas ordenadas al estilo de Letterboxd («Top 10 de Nolan», «Para ver en Halloween»). ➕ Nueva lista con título y descripción opcional; ➕ Añadir busca por título (sin tildes ni mayúsculas) **solo entre lo que hay en Plex**, películas y series, y lo pone al final. Eligiendo un título en el desplegable se puede ⬆️ subir, ⬇️ bajar, ❌ quitar o abrir su ⭐ ficha (con la media del servidor, aunque nadie la haya reseñado aún). Cada lista es 🌍 pública (sale en 🌍 Públicas con su dueño) o 🔒 privada (solo la ve quien la creó); se cambia con un botón, y ✏️ Editar y 🗑️ Borrar (con confirmación) son solo del dueño. Hasta 10 listas por persona y 50 títulos por lista; diez títulos por página.

**⭐ Valoraciones de Plex**: las mejor valoradas (con un mínimo de reseñas, el que ponga el admin en `plex.resenas_min_votos`,
3 por defecto), quién más valora, y quién da la media más alta (😇) y la más baja (😈). Solo reseñas públicas: quien las oculta
no sale.

**⚽ Ranking de apostadores**: los 10 con más beneficio en apuestas (partidos y quinielas ya resueltos, como en 📊
Stats), con su % de acierto y su mejor racha de partidos ganados seguidos (estos dos, solo de los partidos). Hacen
falta 5 apuestas resueltas para salir; a igualdad de beneficio, va antes quien acierta más.

**El perfil de otra persona se ve entero** (economía y movimientos incluidos), pero las acciones (ingresar, sacar,
Las acciones (ingresar, sacar, transferir) solo salen en el tuyo, y todos los botones llevan a su perfil, no al tuyo. Los botones de un
perfil solo los puede usar quien lo abrió.

---

## 7. Economía: banco, tienda e inventario

### Dinero: efectivo, banco y dinero negro

Cada uno tiene el dinero en tres sitios:

- **💵 Efectivo**: lo que se gasta. Casino, apuestas, quiniela, tienda, cripto y transferencias cobran de
  aquí, y los premios, reembolsos, ventas de cripto, recompensas de logros y objetos de monedas llegan aquí.
- **🏦 Banco**: el sitio seguro. Ahí no se gasta: hay que sacarlo antes.
- **🥷 Dinero negro** (F-EC-06b): lo robado con `/robar` (ver abajo). Se gasta igual que el efectivo en
  tienda, casino y apuestas (de hecho se gasta **antes** que el efectivo normal), pero no se puede meter
  en el banco ni cuenta como patrimonio hasta blanquearse: para eso están los 🏪 negocios (ver abajo).

Las devoluciones (cancelar o retirar una apuesta, partidos sin resultado, órdenes del exchange sin cruzar, una sala de
bingo sin gente, un empate o una partida interrumpida en el casino) vuelven al sitio del que salió el dinero: primero la parte que se pagó con
dinero negro y el resto, al efectivo. Los premios siguen llegando al efectivo.

Todo el mundo empieza con **1.000 monedas en efectivo** (la cuenta se crea al usarla por primera vez). El dinero
es único para todo el bot (no es por servidor).

**`/perfil` → 💰 Economía** (antes `/banco`): efectivo, banco, dinero negro y total, con los botones

| Botón | Qué hace |
|---|---|
| 🏦 Ingresar | Pasa efectivo al banco (formulario con la cantidad; máx. 1.000.000 por operación) |
| 💵 Sacar | Pasa dinero del banco al efectivo |
| 💸 Transferir | Eliges a quién (selector de personas) y la cantidad; va de tu efectivo al suyo |
| 📜 Movimientos | Tu historial con páginas y un filtro por tipo: casino, apuestas, tienda, cripto, banco, transferencias, logros, diario, trabajo, objetos, impuesto, robos, admin. Encima lleva la **línea dibujada de tu dinero en los últimos 30 días** con el cambio neto y las fechas; con pocos días el texto y la imagen dicen «desde el DD/MM» (#1075) |
| 🛡️ Límite de pérdidas | Un tope **que te pones tú** de lo que pierdes (netas, casino, apuestas y retos) por día o por semana, en hora de Madrid. Con el tope alcanzado, o si una apuesta lo pasaría, el casino (juegos, salas, torneos y retos) y las apuestas no te dejan jugar ni pagar hasta el periodo siguiente; lo que ya estaba en juego se puede terminar y cobrar. Bajarlo vale al momento; **subirlo o quitarlo tarda 24 h**. Migración 061 |
| 🛡️ Seguro antirrobo | Prima de **2.000 🪙** por **24 h** (configurable en el panel): mientras está activo, los robos contra ti fallan el 60 % de las veces y, si aciertan, se llevan **la mitad**. Renovar extiende desde el vencimiento, con 1 h de cooldown y un tope de 7 días por delante. Cobra del dinero gastable (🥷 negro primero y luego 💵 efectivo). Migración 072 |
| 📈 Depósito | Guarda dinero del **banco** a 7, 30 o 90 días: paga un 1 %, 3 % o 6 % al vencer (configurable). Al vencer vuelve solo al banco con el interés y llega un DM; cancelarlo antes devuelve el principal y pierde el interés. Un depósito activo por persona. Migración 073 |

**💼 `/trabajar`**: a diferencia del diario, se puede usar cada 30 min (`TRABAJAR_COOLDOWN_SEC`) — exige estar
activo, no es gratis una vez al día. Da entre 20 y 50 monedas al azar (`TRABAJAR_BASE_MIN`/`MAX`) más 2 por cada
nivel que tengas (`TRABAJAR_BONUS_NIVEL`), y un 12 % de las veces (`TRABAJAR_PROB_FALLO`) no da nada. El Duende
escribe con Gemini, cada vez, en qué has "trabajado" (con tu personalidad y tu perfil si tienes uno) — no es una
frase fija de una lista. Queda en Movimientos como 💼 Trabajo.

**📈 Depósito a plazo** (F-EC-13, #518): desde `/perfil` → 💰 Economía → 📈 Depósito. Se guarda dinero del **banco** (no del efectivo) a 7, 30 o 90 días: paga un **1 %**, **3 %** o **6 %** según el plazo (configurable). Mientras dura no se puede gastar; al vencer vuelve **solo** al banco con el interés y llega un DM. Cancelarlo antes devuelve el principal y pierde el interés. Solo un depósito activo por persona; de 1.000 a 100.000 🪙 (configurable). Queda en Movimientos como 🏦 Banco.

**🥷 `/robar @persona`** (F-EC-06b): cooldown de **2 horas, global** (da igual el servidor — el dinero ya es
global, así que el cooldown también). La víctima necesita al menos 150 de efectivo para que merezca la pena
robarle (si no llega, no se gasta el intento ni el cooldown). 65 % de probabilidad de éxito:

- **Si sale bien**: roba del **efectivo** de la víctima (nunca del banco) entre 50 y 150 monedas al azar más 2
  por cada nivel del ladrón, sin pasar de lo que la víctima tenga. Se guarda como **dinero negro** del ladrón,
  no como efectivo normal. Sin aviso a la víctima en el momento — solo se nota mirando su saldo o sus
  Movimientos (queda como 🥷 Robos, igual que lo que gana el ladrón).
- **Si sale mal**: el ladrón paga una multa de entre 30 y 80 de su propio efectivo (o lo que tenga, si es menos).
- **🛡️ Objetos de protección** (F-EC-06c): antes de cada intento se mira el inventario de la víctima. Funcionan con
  solo tenerlos (no se "usan"); si tiene varios del mismo tipo, se usa el más fuerte. Se compran en la tienda:
  - 🔒 **Candado** (150 🪙, efecto `antirrobo:30`): le quita 30 puntos a la probabilidad de éxito (del 65 % al 35 %).
    Se gasta con ese intento, salga bien o mal.
  - 💣 **Trampa para ladrones** (100 🪙, efecto `trampa:3`): si el robo falla, la multa se multiplica por 3. Se gasta
    solo cuando salta.
  El ladrón se entera en el mensaje de `/robar` ("🔒 Ana tenía **Candado**…", "💣 ¡Ha saltado su **Trampa**…").
- **🛡️ Seguro antirrobo** (F-EC-19, #526): se compra en `/perfil` → 💰 Economía (y se ajusta en
  `/paneladmin` → Config Global → 🛡️ Economía). Mientras está activo, un robo que iba a salir bien tiene un
  **60 %** de fallar del todo (el ladrón ve un fallo normal, paga su multa y no sabe por qué) y, si no falla, se
  lleva **la mitad**. No se gasta con el robo: dura lo que dura la prima. La víctima sí lo ve en su DM.

Donde se gasta (selectores de importes del casino, confirmación de la tienda, compra de cripto) se ve el efectivo
y el banco, y si tienes algo en el banco sale **💵 Sacar del banco**: después de sacar, la pantalla se vuelve a
pintar con el efectivo nuevo, sin tener que ir al perfil.

El historial global de movimientos está en `/paneladmin` → Banco.

### Objetos, tienda e inventario

Los admins crean **objetos** en un catálogo y los ponen a la venta en la **tienda** con precio y stock, desde
`/paneladmin` → 🛒 Catálogo (ver [Administración](#12-administración)).

Tipos de objeto:
- **rol**: al comprarlo (o usarlo) te da un rol de Discord (por ID o por nombre igual al del objeto).
- **consumible**: al usarlo aplica su efecto — `monedas:N` (te da N monedas) o `mensaje:texto`.
- **coleccionable**: no se usa. Si tiene efecto `antirrobo:N` (1-100) o `trampa:N` (2-10), protege de `/robar` con
  solo tenerlo (ver [Dinero](#dinero-efectivo-banco-y-dinero-negro)).
- Cada objeto puede tener categoría, rareza, imagen y ser **único** (solo se puede comprar una vez).

| Comando | Qué hace |
|---|---|
| `/tienda` | Abre la portada de la tienda con cabecera dibujada y una fila por sección (🛒 Catálogo, 🎒 Inventario, 🏷️ Mercado, 🧾 Mis compras y ⭐ Mis deseos) con su resumen y «Abrir ▸», más «🎟️ Canjear código». Dentro de cada sección, «◀ Secciones» vuelve a la portada. Sin subcomandos ni opciones |

En el catálogo y el inventario hay menús de **categoría** y **rareza**, y un botón **🔍 Buscar** por nombre o tipo. Los filtros
se recuerdan para cada persona mientras el bot esté encendido. Antes eran `/tienda ver`, `/tienda inventario` y `/tienda historial`, con opciones.

La portada de `/tienda` es corta (#1316): cabecera dibujada de la tienda con el nombre del servidor (si el dibujo falla,
sale el texto) y 🗂️ Secciones con una fila por sección (resumen de una línea y **Abrir ▸**) para Catálogo, Inventario,
Mercado, Mis compras y Mis deseos, más `🎟️ Canjear código`. La cabecera hace una sola pasada de barrido de luz diagonal
(~1,5 s, GIF sin bucle; si tarda más de 2 s, pesa más de 1 MB o falla, sale fija) y se responde antes de dibujar (#1326).
Después de comprar: ⬅️ Volver a la tienda · 🎒 Ver en inventario · 🔮 Usar ya (en los consumibles). Los botones de la
tienda solo los puede usar quien la abrió.

El catálogo (#1317) tiene su cabecera dibujada con la página y el resumen de objetos y ofertas, y cada objeto va en su
propia fila con nombre, precio (con oferta o precio base si toca), descripción, tipo, rareza, stock y avisos, y su botón
**🛒 Comprar** (los agotados llevan **Agotado** desactivado; un admin ve además el `[#id]`). Se mantienen los menús de
categoría y rareza, **🔍 Buscar**, las páginas **◀ / ▶** y **⭐ Mis deseos**. Comprar desde la fila abre la confirmación
de ese objeto también con filtros y desde otra página; si se agota o se borra entre pintar y pulsar, avisa sin cobrar.

El inventario (#1318) tiene su cabecera dibujada con cuántos objetos tienes y cuántos se pueden usar, y cada objeto en
su fila con cantidad, nombre, tipo, descripción y rareza: los usables llevan **✨ Usar** y el resto **🎁 Gestionar**,
que abre directamente las acciones de ese objeto (regalar, vender a la tienda o poner en el mercado). Abajo está
**🎁 Gestionar**, que abre la lista de todos los objetos para gestionar también los usables, y solo aparece si la página
tiene objetos usables; se mantienen los menús de categoría y rareza, **🔍 Buscar** y las páginas **◀ / ▶**.

El mercado (#1320) tiene su cabecera dibujada con la página y las ofertas, y cada oferta en su fila con nombre, precio,
tipo, descripción, vendedor y caducidad y su botón **🛒 Comprar** (las propias salen desactivadas como «Tu oferta»);
abajo están las páginas **◀ / ▶** y **📋 Mis ofertas**. **Mis ofertas** pone cada oferta en su fila con **↩️ Retirar** y
pagina si no caben todas (máximo 10); **◀ Mercado** vuelve al mercado. **🎁 Gestionar** lista todos los objetos del
inventario en páginas de cinco, cada uno en su fila con **Elegir ▸**, de modo que con más de 25 objetos distintos se llega
a cualquiera para regalarlo, venderlo a la tienda o ponerlo en el mercado; las acciones de un objeto y las confirmaciones
de regalo y venta conservan sus textos y botones, y **◀ Inventario** vuelve al inventario.

**Mis compras** (#1321) pone cada compra en su fila con su descripción, la fecha y lo gastado, y pagina de cinco en cinco;
el título muestra la página y el pie el total gastado en esa página. **Mis deseos** (#1321) pone cada objeto seguido en su
fila con su precio y si está agotado y su botón **✖ Quitar** (ya no hay desplegable), paginado de cinco en cinco hasta 25;
pulsar **✖ Quitar** dos veces seguidas no vuelve a añadir el deseo. El DM de la lista de deseos sale en Components V2 con
el mismo aviso de antes.

La confirmación de compra (#1319) y la pantalla de compra realizada enseñan la ficha dibujada del objeto: su nombre, su
rareza y un dibujo según el tipo (arma, armadura, consumible, moneda, rol o coleccionable; si el tipo no se conoce o no
tiene rareza sale el genérico). Antes de confirmar se ven el precio, el stock y tu efectivo, y la política de cooldown y
límite diario; si el objeto tiene imagen en el catálogo se mantiene como miniatura junto al título. Con saldo insuficiente
y dinero en el banco, la confirmación lleva **💵 Sacar del banco** y vuelve a la misma confirmación con su imagen y el
efectivo nuevo. La ficha hace una sola pasada de barrido de luz diagonal (#1326; si tarda más de 2 s, pesa más de 1 MB o
falla, sale fija) y las dos pantallas responden antes de dibujar, reutilizan el adjunto si no cambia y, si el dibujo falla,
salen sin imagen con el texto; la compra cobrada se sigue enseñando aunque falle la edición.

Todas las pantallas de la tienda (portada, catálogo, inventario, confirmación, compra realizada, historial, mercado,
deseos, canjear y gestionar) están en Components V2 (#1312, #1316, #1317, #1318, #1319, #1320, #1321), igual que el DM
de la lista de deseos. Las pestañas de abajo
desaparecen: cada sección se abre en el mismo mensaje con su cabecera y **◀ Secciones** para volver a la portada; los
botones de las pestañas ya publicados siguen funcionando y convierten el mensaje al pulsarlos. Si Discord no deja editar
un mensaje antiguo, la pantalla se abre en un mensaje privado. La portada, el catálogo, el inventario, la confirmación,
la compra realizada y el mercado responden antes de dibujar su imagen, reutilizan su adjunto si no cambia (al pasar de
una pantalla a otra no queda colgada la imagen anterior) y, si el dibujo falla, salen sin imagen con el texto de la
pantalla. `/tienda` sigue siendo público en el canal.

Una compra es atómica: o se cobra y se entrega el objeto, o no pasa nada. Se puede limitar con cooldown y
cupo diario de compras.

**Más cosas de la tienda**
- 🎒 Inventario → **🎁 Gestionar**: 🎁 regalar un objeto a otra persona (sin monedas), 💰 vender una unidad a la tienda (`tienda.recompra_pct` % del precio base, 50 por defecto) o 🏷️ ponerla en el **mercado**. Los objetos de protección no se regalan ni se venden.
- **🏷️ Mercado**: ofertas de otros jugadores a precio fijo (7 días, máx. 10 por persona), pagadas con efectivo y sin comisión.
- **🎟️ Canjear**: códigos de monedas y/u objeto que crean los admins (usos máximos y caducidad; una vez por persona).
- **⭐ Lista de deseos**: sigue hasta 25 objetos y recibe un DM en Components V2 cuando vuelven a tener stock o bajan de precio; cada deseo de la lista va en su fila con **✖ Quitar** y se pagina si no caben.
- **Ofertas temporales** (descuento con inicio y fin) y **precio dinámico** (sube con las compras y baja cada hora hacia el base; apagado por defecto) los configura un admin en 🛒 Catálogo. El precio mostrado es siempre el cobrado.

### 🏛️ Impuestos (F-EC-06a)

Motor de impuestos configurable por servidor, sin ningún % fijo en el código. Cada servidor tiene sus propias
**reglas**, gestionadas desde `/paneladmin` → ⚙️ Config Global → 🏛️ Impuestos:

- **Sobre ingresos** (trabajo, diario, logros, retos, cripto, casino...): se aplica a todo salvo transferencias,
  movimientos de banco y acciones de admin (y, en el futuro, el dinero negro de F-EC-06b). Puede ser **general**
  (afecta a cualquier ingreso) o **de un tipo concreto** (p. ej. solo al casino); si hay una regla general y otra
  específica para el mismo tipo, siempre gana la específica, nunca se suman las dos.
- **Sobre compras**: un % extra sobre el precio al comprar en la tienda, que se cobra junto al precio (también se
  tiene en cuenta al comprobar si llega el saldo).
- Cada regla tiene un **destino**: 💰 al **bote** del servidor (se acumula, de momento sin repartir — pensado para
  mecánicas futuras) o al **sumidero** (desaparece, para controlar la inflación).
- El redondeo del impuesto siempre es hacia abajo. Es **silencioso**: no se avisa al cobrarlo, solo aparece como una
  línea aparte ("🏛️ Impuesto") en 📜 Movimientos, justo después del ingreso que lo generó.
- Si un servidor no tiene ninguna regla todavía, se le crea sola una por defecto (5 % sobre ingresos, al bote) la
  primera vez que hace falta calcular un impuesto o se abre el panel — para no empezar sin impuestos por descuido.

### 🏆 Clasificación semanal con premios (F-EC-03)

Cada **lunes a las 10:00** (hora de Madrid) se publica en el canal de la clasificación y se paga un premio al 💵 efectivo
(500 🪙 por defecto, o el premio propio de cada categoría; tipo 🏆 Premios en Movimientos, con el impuesto de ingresos del servidor) a:

- 💰 **El más rico**: más efectivo + banco en ese momento (el dinero es global, como 🏆 Rankings → Riqueza).
- 💬 **El más activo**: más XP ganada en el servidor desde la clasificación anterior (la primera, desde que se instaló).
- ⚽ **El mejor apostador**: más beneficio en las apuestas resueltas la semana anterior, de lunes a domingo (partidos por
  el día del partido, quinielas por el día en que se cerraron), solo si ganó algo.
- 📆 **El más constante**: más días distintos con XP en la semana anterior; en empate, más XP esa semana.

Se menciona a los premiados (solo a ellos les llega el aviso), y una misma persona puede llevarse más de un premio. Si
una categoría no tiene a nadie (nadie ha ganado XP o nadie ha ganado apostando), no se da. Se configura en `/paneladmin`
→ ⚙️ Config Global → 🏆 Semanal: el canal (sin canal, ni se publica ni se paga nada), el premio general y el de cada categoría y quién ganaría si fuera
ahora.

No premia a quien ya no está en el servidor: el premio pasa al siguiente que sí está (en las cuatro categorías). La **🏅 Liga de pronósticos** al liquidar la temporada también da los premios a quien sigue en el servidor. Cada publicación guarda los ganadores: **🏆 Rankings → 🗓️ Semanas** enseña las últimas 8 (con los ganadores de entonces aunque se hayan ido) y **📅 Esta semana** la carrera en curso (sin quien no está; XP desde el último corte y cuándo se publica la próxima). Tu perfil cuenta los premios semanales que has ganado. Con el interruptor **🔔 Aviso del domingo** de `/perfil` → ⚙️ Mis ajustes, si vas primero en alguna categoría, el domingo a las 20:00 te llega un DM con lo que cobrarías (solo si sigues en el servidor).

---

### 🎟️ Lotería semanal (#524)

`/loteria` abre el panel: el bote, cuándo es el sorteo, el precio, tus boletos y el último resultado. Cada boleto lleva **4 números distintos del 1 al 20** (🎲 al azar o ✍️ eligiéndolos) y se paga con **efectivo** (no con dinero negro), con un tope por persona y sorteo (100 🪙 y 10 boletos por defecto, en ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía). El sorteo es **cada domingo a las 21:00** (hora de Madrid): quien acierta los 4 números se lleva el bote; con varios acertantes se reparte a partes iguales y, si nadie acierta, el bote se acumula para la semana siguiente. Al sortear, si se vendió algún boleto, se suma el **10 % del bote de impuestos** (como mucho 100.000). El resultado se anuncia en el canal elegido y al ganador le llega un DM (se apaga en `/perfil` → ⚙️ Mis ajustes). Si el bot estaba apagado a la hora, el sorteo se celebra al arrancar y se anuncia como atrasado.

### 🔨 Casa de subastas (#519)

`/subastas` complementa el 🏷️ Mercado a precio fijo. Con **➕ Subastar** eliges un objeto de tu inventario (los de protección contra robos no se pueden), el precio de salida, el incremento mínimo entre pujas y si dura **24 o 48 horas**; el objeto queda retenido mientras tanto. Puedes tener 5 subastas abiertas. Se puja con **efectivo** (no con el banco ni con dinero negro): el importe se retiene y, si alguien te supera, se te devuelve al momento con un DM. Una puja en los **2 últimos minutos** alarga el cierre 2 minutos (como mucho 30 en total). Al cerrar, el ganador recibe el objeto y el vendedor el dinero menos un **5 % de comisión** (mínimo 1), que va al bote de impuestos del servidor; sin pujas, el objeto vuelve al vendedor. Quien subasta puede cancelar mientras nadie haya pujado. Pestañas: 🔨 Abiertas, 🙋 Mis pujas (con si vas ganando) y 📦 Mis subastas. Los DM se apagan en `/perfil` → ⚙️ Mis ajustes → 🔨 Subastas.

Todas las pantallas de las subastas (lista, ficha, elegir objeto y formularios) están en Components V2 con los mismos
textos y botones (#1313). `/subastas` responde en privado y los mensajes publicados antes del cambio pasan al formato
nuevo al pulsarlos; si Discord no deja editarlos, la pantalla se abre en un mensaje privado. La lista tiene una cabecera
dibujada («CASA DE SUBASTAS · Objetos entre jugadores») con una sola pasada de barrido de luz diagonal (#1326; si tarda
más de 2 s, pesa más de 1 MB o falla, sale fija), una fila por subasta con su objeto, puja o salida, cierre y **Abrir ▸**,
y conserva las vistas 🔨 Abiertas, 🙋 Mis pujas y 📦 Mis subastas, **➕ Subastar**, las páginas y **ℹ️ Info** (#1322).
**◀ Secciones** abre un índice con el resumen de cada vista; si no hay subastas se ve un aviso.

La ficha de una subasta (#1323) enseña el lote dibujado («LOTE #N», nombre, rareza y dibujo de su tipo), la imagen del
objeto como miniatura si es URL (también si falla el dibujo), y a la vista la salida, el incremento mínimo, la puja más
alta o «sin pujas», el cierre, el vendedor y el estado, también en sin pujas, cerrada, vendida, desierta y cancelada;
mientras está abierta enseña también la puja mínima, y en las canceladas la fecha de cancelación. Conserva **💰 Pujar**
(pujar sobre una cerrada o vencida avisa sin cobrar), **✖️ Cancelar**, **🔄 Actualizar** y **⬅️ Volver**, responde antes
de dibujar y, si falla el dibujo, sale sin imagen con todos los datos. Elegir qué subastar sigue el mismo estilo con
cabecera dibujada, «◀ Secciones», el desplegable de objetos, páginas y **⬅️ Volver**.

### 🤝 Préstamos entre jugadores (#520)

`/prestamo proponer usuario cantidad interes dias` ofrece un préstamo a otra persona: el **interés** (total, de 0 a 50 %) y el **plazo** (de 1 a 30 días) los pones tú, y puedes prestar como mucho el **25 % de tu banco**. Le llega un DM con ✅ Aceptar y ❌ Rechazar; la propuesta caduca a las 24 horas. Al aceptar, el dinero pasa de tu banco al suyo. `/prestamo ver` enseña los préstamos dados y recibidos: quien debe puede pagar antes (todo o una parte, del efectivo) y quien propone puede cancelar mientras no se acepte; un préstamo aceptado no se cancela. Al vencer, el bot cobra solo, primero del banco y luego del efectivo, y lo lleva al banco de quien prestó; lo que no llegue queda como **deuda** y se sigue cobrando cada 10 minutos. Avisos por DM a los dos un día antes del vencimiento, al cobrar y si pasa a deuda (se apagan en `/perfil` → ⚙️ Mis ajustes). Cada persona puede tener 5 préstamos dados o propuestos y deber 3 a la vez.

`/prestamo ver` abre en privado la portada por secciones en Components V2 (#1324), con la cabecera dibujada
**PRÉSTAMOS · Del Duende y entre jugadores** (flechas y monedas) que hace una sola pasada de barrido de luz diagonal
(#1326; si tarda más de 2 s, pesa más de 1 MB o falla, sale fija) y **🗂️ Secciones**: **🧙 Préstamo del Duende** (lo que
debes, cuándo vence y **Devolver**, la misma acción que `/perfil` → 💰 Economía, o el aviso de que no debes nada) y
**🤝 Entre jugadores** (**Abrir ▸**). Cada sección vuelve con **◀ Secciones**. La lista entre jugadores va por filas de
cuatro en cuatro, con el número, de quién es, cantidad, interés, estado, vencimiento o lo que falta, **Abrir ▸** para la
ficha, **◀ / ▶** e **ℹ️ Info** (explicación privada); incluye también los últimos préstamos cerrados. Sin préstamos se
ve el aviso. Se responde antes de dibujar y, si falla el dibujo, sale sin imagen con todo el texto; los botones y el
desplegable publicados antes siguen funcionando y convierten el mensaje a la pantalla nueva.

La ficha de un préstamo (#1325) lleva la cabecera dibujada **PRÉSTAMO #N** con de quién a quién según quien mira, el
estado y los dos avatares (o su inicial si no hay avatar o falla), y a la vista **💰 Cantidades** (lo prestado con su
interés y lo que se devuelve, lo pagado y lo que falta) y el vencimiento o la caducidad de la propuesta; conserva
**✅ Aceptar**, **❌ Rechazar**, **✖️ Cancelar propuesta**, **💸 Pagar todo** con el importe que falta, **💰 Pagar una
parte** y **⬅️ Volver** a la lista entre jugadores. El DM de propuesta lleva la cabecera **PROPUESTA DE PRÉSTAMO** con
el sobre, el mismo resumen y sus botones. Se responde antes de dibujar y, si falla el dibujo, la ficha y el DM salen
sin imagen con todo el texto; un avatar lento o caído no bloquea la respuesta ni el envío y se dibuja la inicial.

Todas las pantallas de los préstamos (`/prestamo` y el DM de propuesta) están en Components V2 (#1314). Los mensajes
publicados antes del cambio pasan al formato nuevo al pulsarlos; si Discord no deja editarlos, la pantalla se abre en un
mensaje privado (en un DM, un mensaje nuevo en el DM).

### 📋 Encargos semanales (#523)

En `/perfil` → 💰 Economía → **📋 Encargos**, cada lunes te tocan **tres retos** de la semana: uno fácil (100 🪙), uno medio (250 🪙) y uno difícil (500 🪙), distintos entre sí y siempre los mismos para ti durante esa semana. Salen de acciones positivas, nunca de gastar dinero: ganar en el casino (solo cuenta lo ganado), acertar apuestas deportivas, robar con éxito, trabajar con éxito, escribir mensajes, pasar minutos en voz, jugar retos y completar logros. El progreso avanza solo con lo que haces de verdad (también con el pase de batalla apagado) y la recompensa se cobra sola al completarlo, una sola vez (paga el impuesto de ingresos, como cualquier premio); la pantalla lo marca como ✅ cobrado y los botones antiguos ya no pagan. Lo que no completes caduca el domingo a medianoche, sin penalización.

### 📨 Recompensa por invitar (#522)

Cuando alguien entra al servidor con **un enlace de invitación tuyo** (el enlace propio del servidor no cuenta), el bot lo apunta. Si se queda **7 días** y llega al **nivel 5**, cobras **500 🪙**, con premios extra al llegar a 5 (2.500), 10 (5.000) y 25 (15.000) invitados; te llega un DM (se apaga en `/perfil` → ⚙️ Mis ajustes). Para que no se pueda farmear: cada persona cuenta una sola vez por servidor aunque salga y vuelva, no cuentan las cuentas de Discord de menos de 7 días, ni invitarse a uno mismo, ni las invitaciones cruzadas, ni más de 10 en 24 horas, y si tu invitado se va antes de cumplir, no se paga. `/perfil` → 💰 Economía → **📨 Invitaciones** (se abre en privado) enseña a quién has invitado (⏳ pendiente, ✅ madurado, 🚪 se fue o 🚫 no cuenta), lo que has cobrado, el próximo hito y quién invita más. Hace falta que el bot tenga el permiso **Gestionar servidor** para ver las invitaciones.

### 🏦 Patrimonio (F-EC-10)

Impuesto periódico sobre lo que se tiene en el banco, con su propio ciclo. Cada persona tiene su ciclo (**7 días** por
defecto) y en cada ciclo se hace lo siguiente, en este orden:

1. **Interés**: un **0,5 %** del saldo del banco, que se ingresa en el banco (tipo 🏦 Patrimonio en Movimientos).
2. **Impuesto**: un **1 %** sobre lo que pasa del umbral (**50.000**). La base es el banco más lo pagado por sus
   negocios. Se cobra del banco (tipo 🏛️ Impuesto). Lo que no se pueda pagar del banco no se cobra y no deja deuda.

El impuesto va al **bote** del servidor donde se usó la economía por última vez, o desaparece si el destino es
sumidero. Todo se configura en Panel admin → Config Global → 🏛️ Impuestos → 🏦 Patrimonio. El primer ciclo de cada
persona solo marca su fecha, sin cobrar.

En tu 💰 Economía ves el **próximo cobro** con una estimación (mismo cálculo que el ciclo real), un resumen de lo cobrado (interés, impuesto y neto, desde siempre y del último mes) y la evolución de tu dinero de los últimos 30 días (con «desde el DD/MM» si hay pocos días); 📜 Movimientos la dibuja como línea. Un admin puede eximir del impuesto a unos **roles** (siguen cobrando el interés). **🙈 Ocultar mi economía** (en 💰 Economía y en `/perfil` → ⚙️ Mis ajustes) impide que los demás vean tu dinero y tus movimientos y te saca de los rankings de dinero (💰 Riqueza, 🏦 Patrimonio neto, quién más $TTCL tiene en 🏆 Rankings y /cripto y quién gana más con TTCL), sin quitarte tu propio puesto marcado como oculto; no cambian el premio semanal «El más rico» ni el ranking del casino. 🏆 Rankings → **🏦 Patrimonio neto** suma efectivo, banco, negocios y cripto valorada.

**Tramos, meta y sueldos** (Panel admin → Config Global → Impuestos): 📊 una regla de ingreso puede tener **tramos** (cada parte del ingreso paga el porcentaje de su tramo); 🎯 una **meta del bote** reparte el bote entre quien ha ganado XP en la última semana al llegar a la cifra; 💼 un **sueldo diario por rol** de Discord se paga cada día a quien lo tenga (suma de roles, con impuesto). Se ven por filas en Components V2 con su cabecera dibujada, cada regla con 🔁 Activar/Desactivar (abre el modal con su ID), cada sueldo con ✏️ Editar (abre el modal con su rol y cantidad), cada cosa con su botón y vuelta a Impuestos, Config Global y el panel; al activar una regla se vuelve a la página en la que estaba.

### 🏪 Negocios y blanqueo (F-EC-06d)

Se gestionan desde **/perfil → 💰 Economía → 🏪 Negocios**. Se compran con dinero del **banco** (hay que ingresar antes).

| Negocio | Precio | Blanquea/día | Ingreso diario (efectivo) |
|---|---|---|---|
| 🧺 Lavandería | 15.000 | 7.500 | 100 |
| 📦 Oficina de correos | 38.000 | 15.000 | 250 |
| 🚗 Túnel de lavado | 75.000 | 22.500 | 500 |
| 🌮 Taco Ticklers | 190.000 | 30.000 | 800 |

- **Uno de cada tipo** por persona. Su capacidad de blanqueo se **suma** en un tope diario conjunto.
- **Depositar 🧼** mete dinero negro en los negocios. Se limpia en **24 h**, repartido a lo largo del día, y al terminar
  pasa al **efectivo** pagando impuesto como cualquier ingreso (tipo 🧼 Blanqueo en Movimientos).
- El tope se **reinicia a las 00:00 (hora de Madrid)**. Lo que no cabe en el tope de hoy se queda como dinero negro.
- Cada negocio paga su **ingreso diario** en efectivo una vez al día (tipo 🏪 Negocios; también paga impuesto). El primer
  pago llega el día siguiente a comprarlo.
- **Mejorar ⬆️** un negocio (hasta el nivel 3, con el banco): nivel 2 cuesta 1× el precio y da ×1,5 de blanqueo e ingreso; nivel 3 cuesta 2× y da ×2.
- **Vender** un negocio devuelve el **50 % de todo lo pagado** (mejoras incluidas) al banco.
- Un cron cada 5 minutos hace el blanqueo y los ingresos diarios; no avisa por DM.


---

### 🛡️ Pase de batalla (#36)

`/perfil` → **Más** → 🛡️ Pase (o `/perfil seccion:pase`; solo lo ves tú, en privado) muestra tu pase de la temporada: **temporadas de 15 días** (empiezan el 1 de octubre de 2026 y
se suceden solas). Cada cosa que haces da XP de pase, con topes diarios:

| Qué | XP | Tope diario |
|---|---|---|
| Mensaje que cuenta para la XP | 2 | 120 |
| Minuto en voz | 1 | 120 |
| Partida de casino | 8 | 260 |
| Operación de cripto | 6 | 180 |
| Apuesta resuelta | 12 | 180 |
| Compra en la tienda | 8 | 80 |
| Logro completado | 20 | 120 |
| Reto ganado | 15 | 90 |

Cada día hay **3 misiones** (de un pool de 7, rotan) que dan **70 XP** al completarse ("Envía 25 mensajes", "Pasa 10 minutos
en voz", "Juega 5 partidas de casino", "Haz 2 operaciones de cripto", "Ten 1 apuesta resuelta", "Compra 1 objeto en la tienda",
"Desbloquea 1 logro"). Las tres juntas dan un **🌟 día perfecto** (+100 XP, una vez al día) y los días perfectos seguidos forman una
**🔥 racha** (+100 XP a los 3 días y +250 a los 7, una vez por racha).

Hay **20 niveles**. Subir de nivel desbloquea una recompensa en **monedas** (de 80 🪙 en el nivel 1 a 2.500 🪙 en el 20, más un
bonus final de 2.000 🪙) y, en los niveles que un admin configure, un objeto. Se cobra sola al alcanzar cada nivel, una sola vez, en efectivo (y el objeto va al inventario); la pantalla del pase no trae botón de reclamar y muestra lo cobrado, y los botones antiguos ya no pagan. Las seis vistas siguen en sus botones, más **ℹ️** con la explicación en privado, y cada una va en bloques cortos: **🛡️ Resumen** con el camino dibujado arriba y `🎁 Cobrado` y `🔥 Racha` separados (sin repetir el nivel ni la próxima recompensa que pinta la imagen; sin imagen, sí salen); **📜 Niveles** con `Niveles 1–10` y `Niveles 11–20`, estado (✅ 🎁 🔒), monedas y objeto; **🧩 Misiones** con `🧩 Hoy` y su progreso y `🏆 Día perfecto` con la racha; **🏆 Top** con el podio en la imagen y el resto desde el 4.º debajo (sin podio o sin imagen, los diez puestos) y tu puesto si no estás entre los 10; **📊 Topes** con `📊 Topes de hoy` y una línea por categoría; y **🕰️ Historial** con participantes, recompensas cobradas, top de la temporada y el desplegable **Otra temporada**. El último día de la temporada, un DM avisa del cierre si queda algún nivel sin cobrar (las recompensas se cobran solas al alcanzarlas). Un admin ajusta todo en `/paneladmin` → 🛡️ Pase: activar, topes, XP por nivel, canal de anuncios de subida de nivel y objetos que dan algunos niveles (además de las monedas).

**Decisión:** el diseño ([docs/planificacion/diseno/pase-de-batalla-s1.md](planificacion/diseno/pase-de-batalla-s1.md))
incluía roles de Discord como recompensa (expulsar, mover o silenciar en voz, renombrar a otros, subir emojis). **No se
conceden**: los permisos de moderación no los decide un juego. Las recompensas son monedas. Cada logro completado da
**20 XP** de pase (tope de 120 al día); los que salen al importar el historial de Plex no dan XP. Migraciones 036 y 063. Tests:
`tests/pasePase.test.js`, `tests/paseFase5.test.js`, `tests/perfilPaseInvitaciones.test.js`, `tests/perfilPaseRediseno.test.js` y `tests/cabosSueltos.test.js`.

## 8. Casino

Todo lo que es apostar monedas (casino, salas, apuestas deportivas, quiniela y retos entre jugadores) está en
**`/casino [seccion]`**, en cinco pestañas que salen siempre en la última fila: **🎰 Juegos · 🃏 Salas ·
⚽ Apuestas · ⚔️ Retos · 📋 Lo mío**.
Sustituye a los comandos `/blackjack`, `/ruleta`, `/tragaperras`, `/adivinar`, `/ppt`, `/apuestas`,
`/quiniela`, `/misapuestas`, `/bingo`, `/poker`, `/carreras` y `/torneo`, que ya no existen, y al antiguo `/juegos`
(renombrado a `/casino`, issue #1015). El botón 🎲 Juegos de `/perfil` abre el casino en un mensaje nuevo privado
(el perfil está en Components V2 y se edita en su mensaje).
Todas las pantallas de `/casino` (juegos, salas, apuestas, quiniela, retos y Lo mío, incluidas las partidas y sus
avisos) usan **Components V2** en un contenedor, con los mismos textos y opciones; los botones y selects de mensajes
antiguos en embed siguen funcionando y convierten el mensaje al pulsarlos (issue #1005). Las pantallas de apuestas y
quiniela usan el panel ordenado de texto, sin imagen (issue #1011): la lista de partidos va en páginas de 4 con una
sección y su botón **Apostar** al lado de cada partido, la ficha agrupa cuotas y mercados con sus botones debajo, la
combinada lleva **Quitar** junto a cada pata, el exchange pone el menú de cancelar junto a tus órdenes y la quiniela
separa cada partido y deja los botones **1 / X / 2** bajo el partido seleccionado (llevan su índice para que un doble
clic no rellene el siguiente). La pestaña ⚔️ Retos y 📋 Lo mío también usan texto ordenado sin imagen (issue #1012):
cada reto y cada jugada en juego van en su bloque con su botón al lado (en Retos **Ver**, que abre el mensaje; en Lo
mío **Cancelar**, **Ver** o **💸 Retirar**), y el mensaje público de un reto lleva la mención al rival en el texto con
`allowedMentions` solo para quien tiene que enterarse. Los mensajes de las salas (bingo, póker, carreras y torneo)
van en Components V2 con su escena dibujada (bingo y carreras desde #1018; póker y torneo desde #1019), y los
mensajes antiguos en embed pasan a V2 al editarlos.

### 🃏 Salas

La pestaña **🃏 Salas** (issue #1016) enseña una sección por sala con su estado real y su botón a la derecha:

- **🎱 Bingo** (`Abrir sala`, o `Entrar` si ya hay una) abre una sala pública en el canal donde estás, o enseña la que
  ya hay.
- **🃏 Póker** (`Abrir mesa`; con una mesa abierta pasa a **Ver mesa**, que responde en privado con el enlace al mensaje
  sin abrir el formulario) pide las fichas en un formulario (de 1.000 a 10.000; **2.000 si no se toca**) y abre la mesa
  pública en el canal.
- **🏇 Carreras** (`Apostar`) enseña en privado la carrera abierta, para apostar a un caballo, y las últimas.
- **🏆 Torneo** (`Ver`) enseña en privado el torneo en marcha, con su botón de inscribirse.

Bingo y póker publican su mensaje en el canal aunque el panel de `/casino` se haya abierto en privado desde `/perfil`.
Cada sala conserva su regla de permisos por canal, rol y apagado en `/paneladmin` → ⚙️ Config Global → 🔐 ACL con su
clave (`bingo`, `poker`, `carreras` y `torneo`): abrirla desde `/casino` exige cumplir la regla de `casino` y la de la
sala, y los botones de los mensajes públicos ya abiertos siguen usando la de su sala. Si Discord falla al publicar la
sala o la mesa, se devuelve el dinero.

### 🎰 Juegos

La pestaña **🎰 Juegos** (issue #1010) tiene una portada limpia: la cabecera dibujada de El Casino del Duende, el
efectivo, una línea por juego con su botón **Jugar** (tragaperras, blackjack, ruleta, adivinar, piedra-papel-tijera y
rasca y gana) y las pestañas abajo. Sigue avisando arriba del **🎉 fin de semana del casino** y de la **🔒
autoexclusión**. La cabecera se dibuja al vuelo; si falla el dibujo o la subida, la portada sale igualmente sin imagen.
El botón **◄ Perfil** de la portada abre tu perfil en un mensaje nuevo privado (solo lo puede usar quien abrió la
portada); el resto de botones de `/perfil` sobre sus propias pantallas en Components V2 editan ese mismo mensaje.

Las estadísticas del resumen y las últimas jugadas ya no están en la portada: se abren desde **📊**, que lleva a las
estadísticas del casino y desde ahí a **📜 Historial** (últimas 15 partidas), **🏆 Ranking**, **🏆 Jackpots** y **🔒
Autoexclusión**. El selector de importes, las stats, el historial, el ranking, los jackpots, la autoexclusión y los
pasos de la ruleta y de PPT van en texto ordenado de Components V2, cada juego con el color de su escena
(tragaperras morado, blackjack verde, ruleta rojo, adivinar azul, PPT verde azulado y rasca dorado).

Al acabar una partida contra la casa (tragaperras, blackjack, ruleta, adivinar, rasca, PPT y doble o nada) puede
salir una frase fija del Duende, sin IA, **solo** si el premio o la pérdida es grande: un jackpot o 1.000 monedas o
más de diferencia neta. La frase se añade al resultado final, nunca antes de conocerlo. Los botones de mensajes
antiguos siguen funcionando y llevan a las pantallas nuevas.

### Reglas comunes

- Se juega con el **💵 efectivo** (ver [Dinero](#7-economía-banco-tienda-e-inventario)). Apuesta mínima 10 y máxima 100.000 (configurable).
- Opcionalmente: cooldown entre jugadas y cupo diario de jugadas. Una apuesta rechazada (sin saldo, fuera
  de límites) no gasta cupo.
- **RTP** configurable por juego (blackjack, tragaperras, ruleta, adivinar y rasca y gana): escala solo el premio neto,
  nunca la probabilidad ni la apuesta devuelta en un empate.
- **🎉 Fin de semana del casino** (F-EC-02): si un admin lo activa (`/paneladmin` → ⚙️ Config Global → 🎉 Eventos), el
  sábado y el domingo (hora de Madrid) el premio neto de esos cinco juegos sube (al 150 % por defecto), encima de su
  RTP. Mientras dura, la pantalla de 🎰 Casino lo dice arriba.
- **Tope y cooldown por juego** (#460, #461): `/paneladmin` → ⚙️ Config Global → 🎰 Casino → 🎯 Tope por juego y ⏱️ Cooldown por juego. Un juego sin ajuste propio usa el general; el cupo diario cuenta todos los juegos juntos.
- **🔒 Autoexclusión** (#463): desde la portada del casino, 1 día, 1 semana o 1 mes. Ningún juego cobra apuestas (tampoco doblar o separar, entrar en torneos, bingo o póker, ni apostar en retos) mientras dure, no se puede levantar antes (ni un admin), y al acabar el casino vuelve solo. Lo que ya estaba en juego se puede terminar y cobrar.
- **🎲 Doble o nada** (#462): tras una victoria, un botón con la ganancia como importe, a una tirada de 50 %. Perder descuenta solo esa ganancia; ganar la duplica. Se registra como una partida distinta, se usa una sola vez por victoria y no se encadena. Caduca a los 10 minutos o al empezar otra partida.
- **Partidas a medias**: no puedes tener dos partidas del mismo juego a la vez. Una partida sin tocar
  15 minutos se da por perdida. Si el bot se reinicia a mitad de partida, **se devuelve lo apostado**.
- Todo queda registrado en el historial y cuenta para los logros de casino.
- **Cómo se juega**: en 🎰 Juegos eliges juego y después importe (50 · 100 · 500 · 1.000 · 5.000; los que no te
  alcanzan salen desactivados). Todas las partidas acaban con la misma fila: 🔄 Repetir (misma apuesta; en
  ppt vuelve a pedir la jugada) · 🎲 Otra apuesta · 📊 Stats de ese juego · ◀ Casino. Si no se puede cobrar la
  apuesta (saldo, límite diario, espera), el aviso sale aparte y el panel sigue ahí.
- La pantalla de Juegos tiene su portada con los juegos y, tras **📊**, las stats del casino, 🏆 Ranking, 📜 Historial
  y 🔒 Autoexclusión (además de 🏆 Jackpots).
- Los botones de un panel solo los puede usar quien lo abrió. Las reglas de canales y roles (ACL) se ponen
  sobre `casino` y, además, cada sala tiene la suya (`bingo`, `poker`, `carreras` y `torneo`).

### 🏆 Torneos de casino (#525)

Un admin organiza un torneo en `/paneladmin` → ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía → **🏆 Crear torneo**: el canal donde se publica, el juego (uno del casino o todos), la inscripción, cuándo empieza y cuánto dura (de 1 a 72 horas). El bot publica el mensaje del torneo con **🎟️ Inscribirme**: la inscripción se paga con efectivo y forma el bote (la casa no pone nada); no se puede inscribir autoexcluido ni sobre el límite de pérdidas, pero lo que ya está en juego se termina y cobra. Mientras se juega, cuenta la **ganancia neta** (premios menos apuestas) de las partidas de ese juego dentro del horario del torneo, y la clasificación se actualiza sola en el mensaje. Al terminar, el bote se reparte **50 % / 30 % / 20 %** entre los tres primeros: si hay empate, se suman los premios de esas posiciones y se reparten a partes iguales, y las siguientes plazas se corren (con menos de tres jugadores, los porcentajes se reparten en proporción). Si al empezar hay menos de 2 inscritos, o un admin lo cancela antes, se devuelve la inscripción a todos. Hay uno a la vez por servidor. El mensaje público va en Components V2 con el podio dibujado de los tres primeros (nombre y, en inscripción y en directo, el premio previsto con el bote actual según el reparto 50/30/20; al terminar, la ganancia neta y el premio real), la clasificación en texto para el resto y la línea de horario con fecha y marcas relativas siempre en el texto; mientras se juega solo se redibuja si ha cambiado la clasificación. `/casino` → 🃏 Salas → **Torneo** enseña el actual en privado con la misma escena. Los torneos abiertos antes del cambio se siguen editando y pasan a V2; si falla el dibujo o Discord se resuelve y paga igual.

### 🏇 Carreras con cuotas (#535)

Si un admin elige el canal de carreras (⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía → 🏇 Carreras), cada **15 minutos** se corre una carrera de **6 caballos** en ese canal. Cada caballo tiene su **cuota fija**, calculada con su probabilidad de ganar y un 10 % de margen para la casa. Con los botones del mensaje apuestas a uno (una apuesta por carrera, de 10 🪙 al tope del servidor, 1.000 por defecto); se paga como en el casino (primero el dinero negro) y respeta la autoexclusión y el límite de pérdidas. Dos minutos antes de la salida hay un aviso; a la hora, el ganador lo decide el bot con esas probabilidades, la carrera se anima en el mensaje y quien acertó cobra lo apostado × la cuota. El mensaje de la carrera va en Components V2 con la pista dibujada: los seis caballos con sus cuotas, la animación por fotogramas y, al resolverse, las posiciones del último fotograma con el ganador en la meta y su carril resaltado en dorado (sin duplicar la pista en texto cuando hay imagen); si falla el dibujo o Discord, se juega y se paga igual. `/casino` → 🃏 Salas → **Carreras** enseña la próxima carrera y quién ganó las últimas. Las carreras abiertas antes del cambio se siguen editando y pasan a V2 al correr. Si ganan muchas personas, la lista de quién cobra se recorta con «…y N más» en el mensaje y en el anuncio para no pasarse de los límites de Discord.

### 🎱 Bingo de sala (#528)

En `/casino` → 🃏 Salas, **Bingo** abre una sala en el canal y quien la abre entra el primero. Los demás entran con **🎟️ Entrar**, pagando la entrada fija del servidor (100 🪙 por defecto; la cambia un admin en ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía), que forma el bote. Caben de 2 a 6 jugadores. Empieza cuando quien la abrió pulsa **▶️ Empezar ya** (con al menos 2), cuando se llena o a los 2 minutos; si para entonces no hay 2 jugadores, se devuelve la entrada. Cada jugador recibe un **cartón de 5×5** (columnas B, I, N, G y O, con el centro libre) que ve con **🎫 Mi cartón**. El mensaje público va en Components V2 con su escena dibujada: el tablero de los 75 números (B-I-N-G-O) con los ya cantados marcados, última bola, anteriores y bote, sin el cartón de nadie; la escena privada del cartón solo la ve su dueño. El bot canta una bola cada 3 segundos y marca solo: el texto se actualiza con cada bola y la imagen cada 5 bolas y al acabar (entre medias se conserva el adjunto); con imagen no se duplica en texto el cartón, y si falla el dibujo o Discord se juega y se paga igual. Gana quien completa el **cartón entero** y se lleva el bote (si lo completan varios con la misma bola, se reparte). Se pueden jugar 10 partidas al día y respeta la autoexclusión y el límite de pérdidas del casino; las salas abiertas antes del cambio pasan a V2 al editarlas.

### 🃏 Póker Texas hold'em (#531)

En `/casino` → 🃏 Salas, **Abrir mesa** pide las fichas en un formulario (de 1.000 a 10.000; 2.000 si no se toca) y abre una mesa pública en el canal (una por servidor), donde te sienta. Es entre jugadores, sin bots: de **2 a 6**, con **ciegas fijas de 50/100** y sin comisión para la casa. Te sientas con **🪑 Sentarse** comprando de 1.000 a 10.000 fichas con efectivo y, entre manos, con **🚪 Levantarse** cobras las que tengas: el dinero solo entra y sale ahí. Sentarse respeta la autoexclusión y el límite de pérdidas; lo que ya está en la mesa se puede terminar y cobrar. Quien abrió la mesa reparte la primera mano con **▶️ Repartir** (o se reparte sola a los 2 minutos si ya hay 2); después, las manos siguen solas mientras haya 2 con fichas. En tu turno: **🏳️ Retirarse**, **✋ Pasar** o **📞 Igualar**, **⬆️ Subir** (con el total en un formulario) y **🔥 All-in**; tus cartas las ves en privado con **🃏 Mis cartas**. Con los all-in se hacen botes laterales y en el showdown gana la mejor mano de 5 cartas entre las 7 (las tuyas y las 5 de la mesa). Tienes **45 segundos** por turno: si se agotan, pasas si puedes y si no te retiras, y tres veces seguidas te dejan sentado fuera hasta que pulses 🔙 Volver a jugar. Si la mesa no se llena en 2 minutos, o pasan 10 sin jugar, se cierra devolviendo las fichas; si el bot se reinicia a media mano, se devuelven las fichas de antes de esa mano. Tus manos jugadas y ganadas salen en `/casino` → 📋 Lo mío → 📊 Stats. El mensaje de la mesa va en Components V2 con la mesa dibujada: las cartas comunitarias, el bote, los asientos con nombre y fichas, el turno resaltado y el ganador al terminar; las cartas de cada uno solo se ven en privado con **🃏 Mis cartas** y nunca salen en el mensaje público antes del final de la mano. Con imagen no se repiten en texto las cartas ni los asientos; si falla el dibujo o Discord la mano sigue y se paga igual. Las mesas abiertas antes del cambio pasan a V2 al editarlas.

### Juegos

**🃏 Blackjack con la mesa dibujada (#1006):** cada jugada enseña una imagen de la mesa con el crupier arriba y sus
puntos, tú abajo, la carta oculta boca abajo y los palos dibujados; se ven reparto, pedir, plantarse, seguro, doblar,
separar (dos manos, con la que se juega marcada en dorado), rendirse, blackjack natural, ganar, perder, empate, pasarse
y manos largas (también largas y separadas) sin que se corten las cartas. La apuesta, el saldo y el resultado siguen
también en texto; si falla el dibujo o la subida de la imagen, la partida sigue con texto y se cobra y paga igual. El
seguro queda apuntado como dinero en juego: si el bot se reinicia antes de liquidarlo se devuelven apuesta y seguro
como se pagaron, y si ya se liquidó no se devuelve otra vez. La respuesta inicial se difiere para llegar dentro de los
3 s aunque el dibujo tarde y, si falla, la apuesta se devuelve y la partida queda libre. La base de dibujo (lienzo,
colores, fuente, render y cartas) se comparte con las demás mesas que llegarán.

**🎡 Ruleta con la rueda dibujada (#1007):** al apostar se ve la rueda europea dibujada girando (un GIF por número,
sin bucle) y se para en el número que ha salido; después sale el resultado dibujado con el número, su color y paridad,
lo ganado o perdido, la apuesta y los últimos números, y en el texto el saldo antes, ahora y el neto. Mientras gira no
se ve el número, ni el resultado, ni el saldo, ni hay botones; si falta el GIF o falla la subida o el dibujo del
resultado, se responde solo con texto y se paga igual una sola vez. La elección de apuesta (color, par/impar, mitad,
docena, número exacto por rangos y desplegable, calle), el importe y los últimos números usan el aspecto nuevo; pulsar
Repetir dos veces o durante el giro no lanza dos tiradas, y si el bot se reinicia entre el giro y el resultado se
devuelve lo apostado al arrancar.

**🎰 Tragaperras con carretes dibujados (#1008, #1040):** al tirar se ven los carretes dibujados (fondo morado, bote
arriba y tres carretes con un símbolo central grande y los de al lado tenues) girando en un GIF que frena de uno en
uno en los símbolos que han salido de verdad, con las esquinas redondeadas; el último fotograma del GIF es la escena
del resultado con el premio destacado y su color (sin premio, doble que recupera, doble, triple o jackpot), la
apuesta con el neto y el bote ya actualizado. La tirada se liquida antes de animar, así que el premio dibujado es el
cobrado (con RTP y jackpot); durante el giro el bote dibujado es el de antes y no se ve el resultado, ni el premio, ni
el saldo, ni botones, y al acabar la animación se editan solo texto y botones conservando el GIF sin volver a subirlo.
Los ocho símbolos se dibujan y se distinguen en móvil. Si falla generar el GIF se sigue como antes (GIF genérico y PNG
final, o solo texto) y si falla el dibujo, la subida o Discord no responde, se cobra y paga igual una sola vez. La
tirada automática mantiene sus ediciones de siempre (una cada tres tiradas y la final), cada una con una imagen como
mucho (GIF genérico en bucle mientras dura y resumen dibujado al acabar) y ⏹️ Parar la corta igual. El selector de
importes (morado y con el bote), el panel de jackpots (con el bote actual) y la ayuda (con la tabla de símbolos
dibujada) tienen el aspecto nuevo; pulsar dos veces no cobra dos veces, otra persona no puede tocar los botones y si
el bot se reinicia antes de liquidar se devuelve lo apostado (a media animación la tirada ya está cobrada y pagada y
no se devuelve además).

**🃏 Adivinar, rasca, PPT y doble o nada dibujados (#1009):** las cuatro partidas que faltaban enseñan su escena
dibujada. Adivinar muestra la barra de las cuatro rondas, las cartas descubiertas y la siguiente boca abajo (sin
adelantarla en el texto, la imagen ni el nombre del adjunto), y distingue ganar, perder y retirarse; rasca dibuja el
cartón de 3×3 con las tres casillas ganadoras resaltadas y el premio o la pérdida; PPT dibuja las dos manos, el aro
del ganador, el resultado y el marcador al mejor de 3; doble o nada dibuja la moneda y el resultado (cara o cruz).
Si falla el dibujo o la subida o Discord no responde, se cobra y paga igual una sola vez y se responde con texto; al
editar se limpia el adjunto anterior. Al empezar blackjack, adivinar, rasca o el PPT de una mano la respuesta se
difiere para llegar dentro de los 3 s aunque el dibujo tarde y, si falla la respuesta inicial de blackjack o adivinar,
se devuelve la apuesta y la partida queda libre sin poder jugarla gratis. Pulsar dos veces seguidas no cobra dos veces
(en rasca y PPT de una mano la segunda pulsación avisa en privado de que ya hay una partida en curso), otra persona no
puede tocar una partida ajena, una partida abandonada o caducada se liquida o no se puede jugar, y tras un reinicio se
devuelve lo apostado. En PPT al mejor de 3 cada botón lleva el número de mano: un doble clic solo juega una mano y un
botón de una mano ya jugada avisa sin tocar la serie ni el mensaje actual; los mensajes antiguos sin número siguen
valiendo una sola vez y solo en su propio mensaje. Los textos
de las escenas miden 22 px o más en el lienzo de 700. Los duelos de PPT contra otra persona en ⚔️ Retos siguen sin
enseñar la jugada hasta que han elegido los dos.

| Juego | Cómo es | Pagos |
|---|---|---|
| 🃏 Blackjack | Contra el crupier con 4 barajas: pedir, plantarse, doblar y separar (split, con regla especial para ases). El crupier pide hasta 17 y comprueba su blackjack al repartir. Con un **as visible** se ofrece un **🛡️ seguro** (la mitad de la apuesta, paga 2 a 1 si el crupier tiene blackjack); en la primera decisión se puede **🏳️ rendir** (recuperas la mitad) y **💡 Consejo** te dice, solo a ti, qué haría la estrategia básica. | Victoria ×2 · Blackjack natural ×2,5 · Empate: recuperas la apuesta |
| 🎰 Tragaperras | 3 carretes dibujados con jackpot progresivo (el 10 % de cada apuesta va al bote; empieza en 10.000): GIF girando y resultado dibujado con el premio destacado. Con el desplegable **🔁 Auto x10 / x25 / x50** se hacen varias tiradas seguidas con la misma apuesta (cada una respeta saldo, cupo, cooldown y topes), con ⏹️ Parar, hasta que salga el jackpot, y un resumen dibujado al final. | 3 iguales: 🍒×2 🍋×3 🍊×4 🍇×5 🔔×8 💎×15 ⭐×25 · 3×7️⃣ = JACKPOT · 2 iguales: valor/3 (mín. ×1) |
| 🎡 Ruleta | Ruleta europea (0–36): primero el tipo de apuesta (color, par/impar, mitad, docena, número exacto o calle) y después el importe; al apostar gira la rueda dibujada y se para en el número que salió. | Rojo/negro, par/impar, bajo/alto ×2 · Docenas ×3 · **Calle** (3 números de una fila del tapete: 1-2-3, 4-5-6…) ×12 · Número exacto ×36 |
| 🔮 Adivinar | "Ride the bus": 4 rondas — color, mayor/menor, dentro/fuera, palo, con la escena dibujada de las cartas. Te puedes retirar desde la ronda 3. | Acumulado ×2 → ×3 → ×4 → **×20** si aciertas las 4 |
| ✂️ Piedra, papel o tijera | Contra el Duende: importe y después jugada; las dos manos y el marcador se dibujan. | Victoria ×2 · Empate: recuperas la apuesta. **Al mejor de 3** (#457): misma apuesta, fija, cobrada una vez; gana quien llega a 2 manos o lleva más tras la tercera (empate: recuperas); una serie sin responder 15 min se cierra y se devuelve |
| 🎟️ Rasca y gana (#521) | Cartón de 3×3 dibujado al instante: ganas si salen tres símbolos iguales. | Tres iguales: 🍒×2 🍋×3 🍊×5 🍇×8 🔔×15 💎×30 ⭐×50 |

---

## 9. Apuestas deportivas y quinielas

Usa cuotas y resultados reales de **The Odds API** para LaLiga, Premier League, Champions League, Mundial, Eurocopa, Copa del Rey y Europa League. Todo está en
`/casino`:

| Pestaña | Qué hace |
|---|---|
| ⚽ Apuestas | Próximos partidos de la competición elegida en páginas de 4 (botones para cambiar entre las siete competiciones; con las de torneo, solo salen cuando hay partidos en la API) con sus cuotas (1/X/2) y un botón **Apostar** al lado de cada partido. Eliges partido y resultado y apuestas (10–1.000), o 🎯 **Marcador exacto**: pones los goles de cada equipo y, si aciertas, cobras **×8** lo apostado (premio fijo: la API no da cuota para el marcador; se puede apostar a varios marcadores distintos del mismo partido). No se puede repetir la misma apuesta, y un partido que ya ha empezado no admite apuestas aunque se pulse un botón de un mensaje antiguo (salvo con las apuestas en directo, ver abajo); su ficha sale con «apuestas cerradas» y los botones desactivados. Las cuotas se reutilizan 30 min para no gastar créditos de la API. Botón 🧾 Quiniela de esa competición. |
| 🧾 Quiniela (desde Apuestas) | Quiniela de la jornada: pronósticos 1/X/2 para 10 partidos (**🎯 Rellenar favoritos** pone la cuota más baja en los que no has elegido; lo que eliges se guarda como **📝 borrador** y sobrevive a un reinicio hasta que apuestas o cancelas). Un admin la crea con un botón; se bloquea 15 min antes del primer partido (también se rechaza un formulario enviado después), y entonces la vista lo avisa y desactiva **Apostar quiniela**. Si ya has apostado, enseña tus pronósticos con ✅/❌ en cada partido jugado y los aciertos que llevas. |
| 🏅 Liga (desde Apuestas) | Liga de pronósticos de la temporada: cada acierto de una quiniela cerrada suma 1 punto. Clasificación con los puntos y las quinielas jugadas, tu posición y los campeones anteriores. La temporada va de julio a junio. |
| 📋 Lo mío | En V2 sin imagen, junta Mis jugadas y Stats. La cabecera lleva el resumen de **🎰 Casino · ⚽ Apuestas · ⚔️ Retos** y tu cartera; cada partido, quiniela, combinada, sistema o alerta en juego sale en su bloque con su botón al lado (**Cancelar**, **Ver** o **💸 Retirar**), hasta cinco bloques y el resto en líneas compactas y «…y N más» (los menús de cancelar y cash-out siguen para el resto). En ⏳ En juego: partidos y quinielas juntos, con tu cartera (💰 lo que tienes en juego, 🏆 lo máximo que puedes cobrar de tus partidos —en cada partido, el mejor resultado posible: solo uno de 1/X/2 puede salir, pero un 🎯 marcador exacto se cobra a la vez que el resultado que implica (el 2-1 y «gana el local»); la quiniela no suma porque depende del bote— y 📅 el beneficio de lo resuelto este mes, en hora de Madrid; cada apuesta, con tus pronósticos de la quiniela, los aciertos que llevas y tus últimas partidas del casino) y 📋 Resueltas (ganada con su premio, perdida, reembolsada o devuelta). Después de apostar salen 📋 Mis jugadas y ⚽ Más partidos / 🧾 Ver la quiniela. **↩️ Cancelar** devuelve al efectivo lo apostado a un partido que aún no ha empezado, menos un **10 % de comisión** (mínimo 1 🪙), después de confirmarlo; la apuesta desaparece (en Movimientos quedan la apuesta y la devolución). También cancela una **🧩 combinada** (devuelta entera, sin comisión, mientras ningún partido haya empezado: queda como «cancelada») y quita una **🔔 alerta de cuota**; los menús antiguos siguen funcionando. **💸 Retirar** (cash-out, #529) ofrece cobrar ahora una apuesta o una combinada que siguen en juego (también en directo): vale lo apostado × la cuota con la que apostaste ÷ la cuota de ahora, menos un **8 %** de margen (tope de 1.000.000). Solo sale si hay cuota actual reciente (no con el mercado suspendido, ni el marcador exacto, ni una combinada con alguna pata fallada; en una combinada, las patas ya acertadas cuentan con cuota 1). El valor se bloquea **60 segundos**; si la cuota se mueve más de un 10 % antes de confirmar, se recalcula. Se cobra una sola vez al efectivo, la apuesta deja de liquidarse y en 📋 Resueltas sale «💸 Retirada (+N)». Cada apuesta pendiente enseña «apostado a 1.8 · ahora 2 ↑» (↓ / =) mientras el partido no ha empezado. **🔁 Repetir última** propone tu última apuesta a un partido (misma elección e importe) en el que elijas, a la cuota de ahora, y solo cobra al confirmar; **📤 CSV** te envía en privado todas tus apuestas (partidos, combinadas y quinielas). En **📊 Stats** (también en V2): casino (resumen y por juego), apuestas a partidos y quinielas, retos, póker (manos jugadas, ganadas y fichas) y el beneficio total. Una quiniela devuelta cuenta como recuperada. |
| ⚔️ Retos | Apuestas contra otras personas (ver [Retos entre jugadores](#retos-entre-jugadores)). |

Los admins pueden forzar la liquidación y crear la quiniela desde `/paneladmin` → ⚽ Apuestas.

**🔴 Apuestas en directo (#12)**: con `ODDS_DIRECTO=1`, un partido **admite apuestas durante sus 2 primeras horas**,
con las cuotas que se refrescan cada 10 minutos mientras se juega (solo las competiciones con un partido en juego). Sin esa
variable, todo se cierra al empezar, como antes. Cada refresco gasta créditos de la Odds API (3 por competición), por eso
va apagado: en el plan gratuito se agota en un fin de semana. Las **combinadas** también aceptan partidos en juego; los
**retos** y las **quinielas** siguen cerrándose al empezar. Un partido en juego no tiene marcador en vivo en el bot: la
apuesta se hace solo con la cuota. Tests: `tests/apuestasDirecto.test.js`.

**🧩 Combinadas (#1)**: un boleto con **de 2 a 5 partidos** (uno por partido). La cuota total es el producto de las
cuotas de cada pata y el premio es lo apostado × esa cuota. Se gana **solo si aciertas todas**: en cuanto falla una, el
boleto se pierde. Si un partido se caduca sin resultado, la combinada se devuelve entera.
- Se arma en privado: ⚽ Apuestas → **🧩 Combinada** abre tu boleto (solo lo ves tú). En cada partido, el menú
  **🧩 Sumar a mi combinada** añade una pata con la elección que quieras (1X2, goles o hándicap). Un partido solo puede
  tener una pata: si sumas otra elección del mismo partido, sustituye a la anterior.
- Antes de pagar se comprueba cada partido y cada cuota: si ha empezado o la cuota ha cambiado, hay que volver a sumarlo.
- El importe cuenta para el tope diario y cobra como las demás apuestas (efectivo y dinero negro).
- Sale en 📋 Mis jugadas (⏳ En juego y 📋 Resueltas, con cada partido y su elección) y cuenta en 📊 Stats. No se puede
  cancelar una vez apostada, ni se incluye el marcador exacto (su premio es fijo).
- **🎛️ Sistema** (#534): con 3, 4 o 5 partidos en el boleto, en vez de la combinada se juegan todas sus combinaciones
  parciales: **2 de 3** (3 combinaciones), **3 de 4** (4) o **3 de 5** (10). El importe es **por combinación**; antes de
  cobrar se enseñan el coste total (importe × combinaciones, como mucho 50.000), lo que cobrarías si aciertas todos y
  cuántos partidos puedes fallar. Al liquidar, cada combinación acertada paga su importe × sus cuotas (redondeada una a una)
  y las falladas no. Un partido sin resultado cuenta con cuota 1,00 y, si se quedan todos sin resultado, se devuelve lo
  apostado. En 📋 Mis jugadas sale con cada partido (✅ ❌ ➖ ⏳) y cada combinación con lo que cobró. Una jugada es de un
  tipo: un sistema no se mezcla con una combinada.

**🔁 Exchange entre jugadores (#533)**: en la ficha de cada partido, **🔁 Exchange** abre (en privado) el libro del partido: las
órdenes de otros jugadores por resultado (1X2) y cuota, con lo disponible y la cuota de la casa como referencia.
- **➕ A favor**: publicas tu cuota (de 1,1 a 50) y cuánto apuestas; se te retiene y esperas a que alguien la cruce.
- **🤝 En contra**: cruzas las órdenes del libro hasta la cuota que aceptes; se cruza primero la cuota más baja y, a igual
  cuota, la más antigua, también en parte. Arriesgas lo cubierto × (cuota − 1), que se te retiene. No puedes cruzar las tuyas.
- **Comisión**: quien gana paga el **2 %** de su ganancia neta; la confirmación lo enseña antes de publicar o cruzar.
- **📋 Mis órdenes**: las tuyas con lo cruzado y su estado, y lo que has cruzado en contra; desde ahí se cancela lo que nadie
  ha cruzado (se devuelve). Al empezar el partido, lo no cruzado se devuelve solo.
- Se liquida con el resultado del partido, una sola vez; si se queda sin resultado, cada uno recupera lo suyo.
- **Límites**: como mucho el 10 % de tu capital por orden (o riesgo), el 25 % en un mismo partido y 100.000 retenidos en total.
  En esta versión solo hay órdenes a favor; ir en contra es siempre cruzando el libro.

**Mercados de goles y de hándicap (#9 y #10)**: debajo de los botones 1/X/2 de cada partido, cuando la API da la línea:
- **⬆️ Más de 2,5 goles** / **⬇️ Menos de 2,5 goles**: gana si el total de goles es 3 o más (o 2 o menos).
- **🏠 Local −1,5**: gana el local si gana por 2 o más. **✈️ Visitante +1,5**: gana si pierde por 1 o menos (o no pierde).

Las líneas son medias, así que no hay empates de línea y nunca se devuelve nada por "push". Cada apuesta guarda la línea
con la que se apostó: si la API la cambia después, la apuesta se liquida con la suya. Solo se ofrece la línea de 2,5 y
la de ±1,5; si la casa no da esas líneas, el botón no sale. Coste: 3 créditos por actualización de cuotas de cada
competición (ver `ODDS_MERCADOS`).

**Ambos marcan y doble oportunidad (#532)**: en su propia fila, cuando la API da sus cuotas para ese partido:
- **⚽ Ambos marcan: Sí / No**: ganan si marcan los dos equipos (o si alguno se queda a cero).
- **🔀 Doble oportunidad: 1X, 12 o X2**: 1X gana con victoria local o empate; 12, con cualquier victoria (pierde con
  empate); X2, con empate o victoria visitante. La ficha lleva una leyenda corta con lo que significa cada una.

Se pueden sumar a una combinada (una pata por partido, como siempre) y se ven en 🧾 Mis jugadas con su nombre completo. Se
cierran al empezar el partido, también con las apuestas en directo: sus cuotas no se refrescan con el balón en juego. La
API solo los da partido a partido y cada uno cuesta un crédito por partido, así que están **apagados** salvo que se active
`ODDS_MERCADOS_EXTRA` (ver la tabla de variables).

**🧾 Mis jugadas** calcula lo máximo que puedes cobrar de un partido mirando todos los marcadores posibles, así que
cuenta a la vez el 1X2, el marcador exacto, los goles y el hándicap cuando salen juntos.

**🏅 Liga de pronósticos (F-AP-12, #8)**: cada acierto de una quiniela cerrada suma **1 punto** (las quinielas
caducadas no cuentan). La temporada va de **1 de julio a 30 de junio** (hora de Madrid). El 1 de julio, desde las 10:00,
se publica la clasificación final de la temporada anterior en el canal de la clasificación y se paga al efectivo a los
tres primeros: **5.000**, **2.500** y **1.000** 🪙 (`liga.premio_1`, `liga.premio_2` y `liga.premio_3` en los ajustes del
servidor; se editan en `/paneladmin` → ⚽ Apuestas → 🏆 Premios de liga). En empate manda quien menos quinielas ha jugado, y después el
id. Cada temporada se liquida una sola vez por servidor. Sin canal de clasificación no se publica ni se paga nada.

**🚦 Límites por jugador** (`/paneladmin` → ⚽ Apuestas → 🚦 Límites; 0 = sin límite, como viene por defecto):
**tope diario**, lo que cada uno puede apostar en un día (hora de Madrid) sumando partidos y quiniela, y **máximo por
partido**, lo que cada uno puede tener apostado a un mismo partido sumando todas sus apuestas a él. Si una apuesta se
pasa, no se cobra y el mensaje dice cuánto se puede apostar todavía. Lo apostado cuenta para el tope aunque luego se
devuelva.

**Liquidación** ⏱️ cada hora (minuto 15): cierra los partidos terminados (empezados hace más de 2 h),
paga las apuestas ganadoras (apuesta × cuota) y liquida las quinielas completas: el 90 % del bote se reparte
entre quienes más aciertos tengan, siempre que lleguen a la mitad de los partidos (5 de 10); si nadie llega,
se devuelve lo apostado. Los resultados de la quiniela se guardan partido a partido según se conocen.
Los ganadores reciben un DM.

**Resultados en el canal**: si un admin elige un canal en `/paneladmin` → ⚽ Apuestas → 📢 Canal de resultados,
después de cada liquidación se publica ahí un resumen de lo cerrado: "⚽ **Elche 1-0 Oviedo** · 3 de 4 acertaron ·
1.240 🪙 en premios · 🏆 quiénes", y en las quinielas cuántos ganadores, con cuántos aciertos y cuánto se lleva cada
uno (o que se devuelve lo apostado). Los nombres salen como mención, pero sin avisar a nadie.

**⭐ Partido destacado del día**: cada día desde las 10:00 (hora de Madrid), en el mismo canal de resultados, el partido
grande de la jornada con sus cuotas y los botones 🏠/🤝/🚩 y 🎯 Marcador exacto para apostar (abren el formulario de
siempre; si el partido ya empezó, no deja). Es, de los de hoy que aún no han empezado, el que más apuestas tiene; a igualdad, el más igualado (las
cuotas de local y visitante más parecidas). Sale de los partidos ya guardados, así que **no gasta créditos** de la Odds
API; un día sin partidos no se publica nada. Se activa o quita en `/paneladmin` → ⚽ Apuestas → ⭐ (viene activado, pero
sin canal de resultados no se publica).

**🧾 Recordatorio de la quiniela**: unas horas antes de que se cierre (3 por defecto; `/paneladmin` → ⚽ Apuestas → ⏰ Recordatorio, 0 = no avisar), un DM a quien suele jugar quinielas y aún no ha enviado la de la jornada, con su borrador si lo tiene. Una vez por quiniela. **📊 Resumen semanal**: los lunes desde las 10:00, un DM con lo apostado, cobrado y el beneficio de la semana anterior y tu puesto en la 🏅 liga. **🔔 Alertas de cuota**: el botón 🔔 de la ficha de un partido te avisa por DM cuando una elección llega a la cuota que pongas (hasta 10 activas). Los tres se pueden apagar en `/perfil` → ⚙️ Mis ajustes.

**⏰ Recordatorio**: 30 minutos antes de un partido al que has apostado te llega un DM con el partido, a qué apostaste
y cuánto ganarías (uno solo con todos tus partidos de esa media hora, y una sola vez por apuesta). Se activa o
desactiva y se cambian los minutos en `/paneladmin` → ⚽ Apuestas → ⏰ Recordatorio.

**⭐ Equipos favoritos** (en `/perfil` → ⚙️ Mis ajustes → 🎨 Perfil y lo personal → ⭐ Equipos favoritos): la pantalla separa `### ⭐ Tus equipos` y `### 📅 Próximos partidos`, con desplegable para dejar de seguir, `➕ Seguir equipo · ⚙️ Mis ajustes · ℹ️` (privado) y la búsqueda con su desplegable de resultados. Sigue hasta **10 equipos** buscando por nombre y eligiendo de la lista de resultados, consulta los que tienes con sus próximos partidos y cuotas, y deja de seguir con el desplegable. Es global para tu cuenta, como las apuestas. El catálogo sale de los partidos que ya ha sincronizado el bot (las siete competiciones de ⚽ Apuestas), así que no gasta créditos de la Odds API. Cuando aparezca un partido de un equipo que sigues, te llega **un DM** (o varios si hay muchos partidos) con la competición, la hora (`<t:…:f>` y `<t:…:R>`) y las cuotas 1X2; se avisa una sola vez por partido y el aviso se apaga en 🔔 Avisos por DM. El aviso sale al **actualizarse las cuotas** (al abrir ⚽ Apuestas, la quiniela o retos, y con las apuestas en directo); no hay una consulta periódica propia para no gastar créditos de la Odds API. El antiguo `/favoritos` desapareció.
por nombre y eligiendo de la lista de resultados, consulta los que tienes con sus próximos partidos y cuotas, y deja de
seguir con el desplegable. Es global para tu cuenta, como las apuestas. El catálogo sale de los partidos que ya ha
sincronizado el bot (las siete competiciones de ⚽ Apuestas), así que no gasta créditos de la Odds API. Cuando aparezca un
partido de un equipo que sigues, te llega **un DM** (o varios si hay muchos partidos) con la competición, la hora
(`<t:…:f>` y `<t:…:R>`) y las cuotas 1X2; se avisa una sola vez por partido y el aviso se apaga en 🔔 Avisos por DM. El
aviso sale al **actualizarse las cuotas** (al abrir ⚽ Apuestas, la quiniela o retos, y con las apuestas en directo); no
hay una consulta periódica propia para no gastar créditos de la Odds API. El antiguo `/favoritos` desapareció.

La API solo da resultados de los **últimos 3 días**: un partido (o una quiniela con partidos) que empezó hace
más y sigue sin resultado se marca como caducado y **se devuelve lo apostado** (con aviso por DM).

### Retos entre jugadores

`/casino` → ⚔️ Retos: apostar contra otras personas. Todos funcionan igual: a cada uno se le cobra del 💵 efectivo
al entrar, el dinero queda guardado hasta que el reto se resuelve y entonces se paga o se devuelve. **El bot no se
queda nada**: el ganador se lleva lo de todos. Entre 10 y 100.000 por persona. Tipo `retos` en Movimientos. Entrar
respeta la autoexclusión y el límite de pérdidas del casino: lo retenido en retos cuenta como pérdida hasta que se cobra o se devuelve,
lo ganado y lo devuelto compensan, y una contraoferta que sube la cantidad solo suma la diferencia; lo que ya está en juego se puede
terminar y cobrar. Las
devoluciones vuelven enteras al efectivo, sin impuesto de ingreso ni bote, y no pagan deuda con el Duende.

| Tipo | Cómo es |
|---|---|
| ⚽ Partido | Eliges un partido de los próximos (cualquier competición), qué crees que pasará (gana el local, empate o gana el visitante), a quién retas y cuánto. El rival va con lo contrario («empate o gana el Sevilla»). Se resuelve solo en la liquidación de cada hora, con el resultado real; si el partido se queda sin resultado, se devuelve. Si acaba el plazo o empieza el partido sin que lo acepten, se devuelve. |
| 🎲 Duelo | Contra una persona, a 🪨 **piedra, papel o tijera** (cada uno elige en secreto con los botones del reto; si empatáis, otra ronda, y tras 5 empates seguidos se devuelve), 🎲 **dados** (dos dados cada uno al aceptar, gana la suma más alta; si empatan, se vuelve a tirar) o 🃏 **blackjack** (cada uno juega su mano en privado con 🃏 Mi mano, sin ver la del otro; gana el que más se acerque a 21 sin pasarse, un blackjack natural gana a un 21 normal y un empate devuelve lo apostado). |
| 🗳️ Porra | Una pregunta con 2 a 5 opciones («¿Llegará Jorge tarde?» · Sí / No) y una entrada fija. Crearla no cuesta nada: entra quien quiera eligiendo una opción (una vez dentro no se cambia). Quien la creó o un admin puede 🔒 cerrar las apuestas; un **admin** dice cuál ha ganado (⚖️ Resolver, con un menú privado) y el bote se reparte a partes iguales entre los que la eligieron. Si nadie la eligió, se devuelve todo. 🚫 Anular la devuelve: un admin, o quien la creó si no ha entrado nadie más. |

- Al lanzar un reto, el panel vuelve a ⚔️ Retos y el reto sale en un **mensaje público** nuevo que menciona al rival.
  Los botones de ese mensaje solo hacen algo a quien le toca: aceptar o rechazar, el rival; cancelar, quien retó
  (mientras nadie lo haya aceptado); jugar, los dos del duelo; resolver la porra, un admin. El mensaje se actualiza
  solo cuando el reto cambia o se resuelve.
- Un reto de partido o duelo hay que **aceptarlo en 24 h** (los de partido, como mucho hasta que empieza): si no,
  se devuelve. Cada uno puede tener como mucho 5 retos sin aceptar a la vez.
- Un duelo sin tocar **15 minutos**: en el blackjack, quien no había terminado se planta y se resuelve; en piedra,
  papel o tijera se devuelve. Una porra que nadie resuelve en **30 días** se devuelve.
- Lo que se resuelve o devuelve solo (liquidación, plazos) se avisa por DM, y los retos a partidos resueltos salen
  también en el canal de resultados.
- La pestaña ⚔️ Retos (en V2, sin imagen) enseña los retos que te han lanzado, los que esperan respuesta, lo que está
  en juego y los últimos cerrados (con lo que ganaste o perdiste), cada uno en su bloque con el botón **Ver** al lado
  que abre su mensaje; si hay muchos se muestran dos por grupo con botón y el resto en líneas compactas con su enlace
  `#id` al mensaje. El mensaje público de cada reto también es V2 y se edita por su canal e id; las menciones al rival
  van en el texto y solo suena el rival.
- **Más formas de jugar** (fase 4): un duelo puede ser **🌐 abierto** (lo acepta el primero que pulse, #438), **al mejor de 3** (#436: el bote se paga una vez al final; un empate no suma y tres seguidos devuelven el reto), se puede **🏳️ rendir** (#446: el rival cobra todo) y en el blackjack **✖️2 doblar** con las dos primeras cartas (#444). El rival puede hacer una **💬 contraoferta** de cantidad (#442, una por reto; quien retó la acepta o cancela y se ajusta lo cobrado). **🚫 Bloquear** a quien te reta (#450, en un sentido; devuelve los pendientes entre los dos; se quita en ⚔️ Retos → 🚫 Bloqueos) y **🆚 Cara a cara** (#437: victorias de cada uno, beneficio neto y los últimos 5). Las porras aceptan un cierre automático («2h», «1d», #448).
- **DM de retos** (#452, #439): cuando el otro ya ha jugado en un duelo, un DM con el enlace (uno por persona y partida); y un recordatorio al rival a mitad del plazo de un reto pendiente. Respetan `/perfil` → ⚙️ Mis ajustes.
- **🔁 Revancha** (#318): un duelo resuelto entre dos personas ofrece el botón una sola vez; lo pulsa cualquiera de los dos y propone al otro el mismo duelo (juego, cantidad y serie). Hace falta efectivo en los dos; no hay revancha contra el Duende ni de un reto a un partido.
- Las partidas se guardan en la BD (no en memoria): un reinicio del bot no pierde ningún reto.
- También se puede retar al Duende, desde su chat: ver el apartado siguiente.

### 🧙 El Duende en la economía (F-DU-03)

Hablándole al Duende se le puede pedir que se juegue monedas contigo o que te preste: "te reto a piedra, papel o
tijera por 200", "te apuesto 300 a que gana el Betis", "préstame 500". **Él solo lo propone**: debajo de su respuesta
sale un mensaje con **✅ Acepto / ❌ No**, y el dinero solo se mueve si pulsas ✅. Solo lo puede aceptar a quien se lo
propuso, y la propuesta caduca a los 10 minutos. Por voz no se ofrece (no hay botones).

Todas las propuestas del Duende (préstamo, reto y apuesta) y su resumen salen en Components V2 con los mismos textos y
botones (#1315). Las publicadas antes del cambio pasan al formato nuevo al pulsarlos; si Discord no deja editarlos, la
pantalla se abre en un mensaje privado. Solo las puede aceptar su destinatario (el que figura en la propuesta), la
mención no notifica a nadie y pulsar dos veces seguidas no mueve el dinero dos veces.

- **Su dinero es como la banca del casino**: no tiene saldo. Si gana, lo apostado desaparece; si pierde, su parte del
  premio se crea. Lo que ganas paga el impuesto del servidor como cualquier reto. De **10 a 1.000 🪙**.
- **🪨 Piedra, papel o tijera**: al aceptar, la propuesta se convierte en el mensaje del reto y eliges con sus botones;
  el Duende ya tiene su jugada (al azar) y se resuelve en el momento. Si empatáis, él vuelve a elegir. Sin jugar en 15
  minutos, se devuelve.
- **⚽ Apuesta a un partido**: uno de los próximos de ⚽ Apuestas, buscado por los equipos (con su nombre oficial:
  "Barcelona", no "Barça"). Tú vas con un resultado y el Duende con lo contrario; se resuelve en la liquidación de cada
  hora, como los retos a partidos, y sale en el canal de resultados.
- **🧙 Préstamo**: de 10 a 1.000 🪙, uno a la vez. Se devuelve con un **10 %** más en **7 días**, o antes con 🧙 Devolver
  en `/perfil` → 💰 Economía (ahí se ve lo que debes y cuándo vence). Al vencer **se cobra solo**: del efectivo y, si no
  llega, del banco, con aviso por DM. Lo que falte queda como **deuda**: se cobra de lo que vayas ganando (premios,
  logros, niveles del pase, retos...) y, hasta saldarla, ni otro préstamo ni apuestas con el Duende. En Movimientos,
  tipo 🧙 Préstamos.

---

## 10. Criptomonedas

`/cripto` es un solo panel con pestañas (📈 Mercado, 🛒 Comprar, 💸 Vender, 💼 Cartera y 🧾 Historial):

- **📈 Mercado**: precio, gráfica con rango (24 h / 7 días / 30 días / todo), el pool, el último evento del mercado
  y quién tiene más TTCL.
- **🛒 Comprar**: importes fijos (1.000 a 100.000 monedas) o una cantidad escrita. Antes de pagar sale una **vista previa**:
  lo que pagas (con la comisión), lo que recibes, el precio medio y cómo se mueve el precio. Solo al confirmar se compra.
  Si no te llega el efectivo, el botón de confirmar sale apagado y se ofrece 💵 Sacar del banco.
- **💸 Vender**: el 25, 50 o 100 % de tu TTCL, o **✏️ Otra cantidad**: las monedas netas que quieres recibir (se redondea hacia abajo; si tu posición no llega, no se vende nada). También con vista previa (lo que recibes, la comisión y el precio) antes de
  confirmar.
- **🔔 Órdenes** (📈 Mercado / 💸 Vender / 🛒 Comprar → «Mis órdenes», hasta 5 de cada tipo, revisadas cada minuto): **alertas de precio** (DM una sola vez cuando el TTCL llega al precio), **🛡️ stop-loss** (vende toda la posición una vez al bajar hasta el umbral, con la comisión de una venta normal) y **🔁 compra recurrente** (importe cada N horas, mínimo 1; sin efectivo salta el ciclo y avisa por DM). Se cancelan sin cooldown.
- **💼 Cartera**: cuánto tienes, su valor, tu coste medio, la ganancia sin vender y un donut.
- **🧾 Historial**: tus compras y ventas, de la más reciente a la más antigua, con páginas.

- **$TTCL** (moneda del servidor): se opera contra un **pool de liquidez** global (1.000.000 monedas y 10.000 TTCL al
  arrancar, precio inicial 100). El precio es `monedas del pool / TTCL del pool`, y cada compra o venta se cobra contra
  el pool manteniendo el producto constante, así que comprar sube el precio y vender lo baja. La comisión (1 %) se queda
  en el pool. ⏱️ El precio se registra cada 10 minutos para el gráfico.
- Las **ventas** de TTCL no pagan impuesto de ingresos. Sí se descuenta la deuda con el Duende, si la hay.
- **Eventos de mercado**: cada día hay uno de **±5 %** del precio de TTCL, a una hora aleatoria (hora de Madrid, elegida al empezar el día). Mueve la reserva de TTCL del pool, así que el precio sube o baja sin que nadie opere. Se avisa por DM a quien tenga TTCL.
- **Estadísticas y ranking** en 📈 Mercado (#447, #445): resumen del periodo elegido (precio al inicio y al final, máximo, mínimo, variación y volumen de compras y ventas) y 🏆 quién gana más (ganancia realizada + sin vender, con el precio de 💼 Cartera).
- **Tope de impacto** (#454): `cripto.max_impacto_pct`; una compra o venta que moviera el precio más que eso se rechaza (la vista previa lo dice). **Anuncio de eventos** (#451): canal opcional donde se publica cada evento diario. Ambos, en ⚙️ Config Global → 📈 Cripto → 💸 Comisiones y avisos.
- Configurable: comisiones de compra/venta, cooldowns y mínimos/máximos por operación. Las reservas del pool no se
  configuran (van fijas en el código).

El estado del registro de precios de TTCL está en `/paneladmin` → 🩺 Sistema → 💎 TTCL.

---

## 11. Plex y Seerr

### Plex (vía Tautulli)

- ⏱️ **Novedades**: cada 30 minutos publica en el canal de novedades lo que se haya añadido a Plex.
- El Duende puede responder preguntas sobre Plex (ver [herramientas](#herramientas-datos-reales)) en los
  canales permitidos.
- Un admin **vincula** cada cuenta de Plex con su usuario de Discord (Panel admin → Plex), necesario para las
  consultas sobre personas concretas y para los [logros de Plex](#5-logros).
- ⏱️ **Historial para los logros**: cada 30 minutos se copia a la BD lo nuevo del historial de Tautulli (la primera vez,
  entero). Panel admin → Plex enseña cuántas reproducciones hay guardadas y cuándo se sincronizó, y tiene el botón
  📼 Sincronizar historial para hacerlo en el momento (también pide más fichas de golpe).
- ⏱️ **📣 Ranking semanal**: cada lunes a las 10:00 (hora de Madrid) se publica en el canal del ranking (por defecto
  `874776941000020018`, el de los niveles) quién vio más Plex la semana anterior, de lunes a domingo: "🦭 El mayor
  gordito come foquitos de la semana es @…" con sus horas, y la lista de los 5 primeros (🥇🥈🥉4️⃣5️⃣) con horas,
  episodios y películas. Cuenta el tiempo visto sin pausas de quien tiene Plex vinculado; antes de calcular copia lo
  último del historial. Solo le llega el aviso al primero (los demás salen con su nombre). Si el bot está caído a las
  10:00, sale en cuanto vuelva ese lunes; nunca dos veces la misma semana. Si nadie vio nada: "Esta semana nadie ha
  visto nada en Plex". Panel admin → Plex → 📣 Ranking semanal: cómo queda el de la semana pasada (en privado), cambiar
  el canal y 📣 Publicar ahora (cuenta como el de esa semana).
- ⏱️ **Fichas e idiomas para los trofeos**: después del historial, las fichas de películas y series que faltan y el
  idioma (audio y subtítulos) de lo visto. Panel admin → Plex → 🏆 Trofeos enseña cuántas hay y cuántas faltan, qué
  bibliotecas son anime, cuántos trofeos hay de cada tipo y dificultad, y los de admin (crear, borrar). Ver
  [Trofeos de Plex](#trofeos-de-plex) y [por idioma](#logros-de-plex-por-idioma).
- ⏱️ **Logros de Plex en cada sincronización**: la [primera importación](#5-logros) de cada vinculado da menos monedas,
  los nombres de Gemini que faltaban se vuelven a pedir y se dan los [roles de Gordos](#roles-por-gordos-del-plex).

### Seerr

- Pedir películas/series hablando con el Duende ("pídeme Dune", "pide X para Raúl").
- El usuario de Seerr se identifica por el Discord ID de su perfil en Seerr o, si no, por su vínculo de Plex.
- Límite diario de peticiones por persona (`seerr.daily_request_limit`, 5 por defecto; 0 = sin límite), más 1, 2 o 3
  pedidos extra al día por la ventaja de nivel (8, 16 y 25).
- Solo funciona en los canales permitidos, que se eligen en Panel admin → Seerr.
- ⏱️ **"Ya está en Plex"**: cada 30 minutos (después de las novedades) se mira qué peticiones de Seerr han pasado a
  estar disponibles y se avisa a quien la pidió, mencionándole en el canal de novedades de Plex ("🍿 @Raúl, lo que
  pediste ya está en Plex: **Dune**"), o por DM si no hay canal de novedades. En una serie que llega por partes, se
  avisa cuando hay los primeros episodios. Cada petición se avisa una vez; la primera comprobación solo fija la base
  (no avisa de lo que ya estaba). Se activa o desactiva en Panel admin → Seerr.

---

### 🎯 Recomendaciones personales (#22)

En `/plex` → 🎯 **Para ti** (solo lo ves tú) propone qué ver a partir de lo que has visto en Plex en los últimos 6 meses: se toman tus
3 títulos más vistos (las series, agrupadas por serie), se buscan en Seerr y se piden sus recomendaciones. Salen primero
las que recomiendan más de tus títulos, y se descarta lo que ya has visto y lo que ya está en Plex. Cada sugerencia tiene
un **📥** para pedirla en Seerr a tu nombre (tu perfil de Seerr debe estar vinculado a tu Discord). Requiere la cuenta
de Plex vinculada. Tests: `tests/recomendaciones.test.js`. Migración: ninguna.

### 🎞️ Plex Wrapped mensual (#23)

El día 1 de cada mes, desde las 10:00 (hora de Madrid), **cada persona con la cuenta de Plex vinculada recibe por DM su
propio resumen** del mes anterior: sus horas vistas, sus películas y episodios, y sus series más vistas, con una gráfica
de sus series. Es privado: no se publica nada en ningún canal y nadie ve los datos de otra persona. Quien no ha visto nada
ese mes no recibe nada. Cada persona recibe cada mes una sola vez (tabla `plex_wrapped_enviados`, migración 038). Se puede
ver el del mes pasado cuando se quiera con 🎞️ Wrapped en `/plex` (solo lo ves tú). **El 1 de enero** también llega por DM el **resumen del año** (tabla `plex_wrapped_anual_enviados`, migración 068), y el botón «Ver el del año pasado» lo enseña cuando se quiera. Tests: `tests/plexWrapped.test.js`.

## 12. Administración

### `/avisar` (staff)

`/avisar usuario motivo` avisa a un miembro: le llega por **DM**, suma un strike y queda en el canal de log de moderación y en
la auditoría. Pueden usarlo los admins, quien tenga **Moderar miembros** y el rol de staff de `/paneladmin` → ⚙️ Config
Global → ⚠️ Moderación. Al llegar a un umbral de strikes se sugiere una medida a los admins; el bot no sanciona a nadie.

### `/mensaje` 🔒

`/mensaje usuario` abre un formulario con un campo de varias líneas (hasta 1.500 caracteres) y lo manda por **DM** de
parte del bot, tal cual lo escribiste (sin cabecera). Si la persona tiene los DM cerrados, lo dice.
Cada envío se audita (quién, a quién y cuántos caracteres; el texto no se guarda). Solo admins.

Con `cuando:DD/MM/AAAA HH:MM` (hora de Madrid) el DM queda **programado**: sale a esa hora con un margen de 5 minutos, o al arrancar el bot (con un aviso de que llega tarde) si estaba apagado. Se ven y se cancelan en `/paneladmin` → 🩺 Sistema → ✉️ Mensajes (hasta 20 pendientes, máximo un año). El texto se borra al enviarse o cancelarse y nunca está en la auditoría.

### `/paneladmin` 🔒

Panel con botones, todo en mensajes efímeros y en **Components V2 nativo** con la paleta dorada de la tienda: cada pantalla lleva su cabecera dibujada fija por sección (con respaldo en texto si falla el dibujo), las listas y textos largos se paginan dentro de los límites de Discord (40 componentes y 4.000 caracteres) y los resultados y confirmaciones llevan su botón de vuelta; los avisos y errores de solo texto siguen siendo texto efímero y los adjuntos (CSV de tareas, audio de prueba de voz) se mandan como siempre. La **portada** lleva su cabecera dibujada y una fila por sección con su resumen y **Abrir ▸**: 🏦 Banco y economía, 📈 Niveles y pase, 🛒 Catálogo y tienda, ⚽ Apuestas, 🎬 Plex, Seerr y comunidad, ⚙️ Configuración global y 🩺 Sistema y sonidos, más 🧾 Auditoría y 🔄 Refrescar; las secciones que agrupan varias cosas abren una pantalla intermedia con cada destino en su fila, así que todo sigue a dos pulsaciones como mucho y cada pantalla vuelve a la portada; la de Banco y economía lleva un resumen con usuarios del banco, total en banco, total en efectivo y movimientos totales y de hoy, sus 5 acciones por filas, **🛡️ Economía y depósito** y vuelta, y cada acción abre en V2 su selector, confirmación, resultado, búsqueda o error con **◀ Banco** para volver; los formularios abiertos desde el panel pintan su resultado, ficha o error en el mismo mensaje (con vuelta al banco) y, si no vienen de un mensaje o ya no se puede editar, responden en privado en V2 sin repetir la operación; lo mismo hace la confirmación del reset de XP abierta desde su formulario. El **historial global** y la **auditoría** se ven por filas, paginados; las confirmaciones destructivas (reset de XP, limpiar strikes, quitar rol temporal, elecciones, cancelar torneo y las del banco) salen con **Sí** / **Cancelar** y, tras el resultado o la cancelación, queda un botón para volver a su sección. Las pantallas de **🛡️ Economía y depósito** (seguro antirrobo y depósito a plazo) y **🎟️ Más economía** (lotería, torneo, carreras y bingo) van por filas con su cabecera dibujada, cada ajuste con su botón y vuelta al banco, a Config Global y al panel; sus formularios pintan el aviso en el mismo mensaje del panel (o en privado V2 si no vienen de él), y crear o cancelar un torneo conserva las mismas reglas y repinta el mensaje del torneo. Las pantallas de **📈 Niveles y XP** (portada, ⚙️ Configuración, 👤 Usuarios, 🚫 Ignorados, 🎭 Recompensas y 🎁 Ventajas) van por filas y secciones con su cabecera dibujada: una fila por apartado con **Abrir ▸**, una fila por ajuste con su **✏️ Editar** (o **📢 Elegir**), una fila por acción de usuarios, en Ignorados una fila por canal, rol sin XP o multiplicador con su **➖ Quitar** / **✏️ Editar**, en Recompensas una fila por recompensa con **➖ Quitar** y las acciones generales abajo (con búsqueda de rol paginada), y en Ventajas una fila por ventaja con **✏️ Editar** además del selector de todas; las listas se paginan de 5 o 6 en 5 o 6 con ◀ / ▶, la vista previa de la curva sale paginada en privado y los formularios de Ignorados, Recompensas y Ventajas vuelven a la página desde la que se abrieron con su aviso. Las listas y textos largos se paginan con ◀ / ▶ en vez de recortarse, sin perder datos. La **Configuración Global** también es una portada por filas con una fila por apartado y **Abrir ▸**, mantenimiento siempre visible (y 🚨 bien marcado si está activo), el desplegable **Ir a un apartado…** en todas las páginas con los 18 apartados (mismo orden, etiquetas y emojis que las filas) para abrir cualquiera en dos pulsaciones como mucho, y **🎉 Eventos** por filas con su estado, también si la happy hour cruza la medianoche; páginas fuera de rango se ajustan a la última. La pantalla de **🤖 Duende IA** va por filas (modelo, canal, mensajes solos, tono, voz y probabilidad) con su botón y **▶️ Escuchar** (que sigue sonando con la voz global), y **🎯 Probabilidad por canal** en filas paginadas con **➖ Quitar** en cada una. **🏷️ Apodos**, **🧠 Perfiles** y **🗣️ Pronunciación** también van por filas paginadas con su acción en cada persona o entrada: Apodos con **➕ Apodo** en cada persona (o **👁️ Ver** si la fila se recorta) y quitar con confirmación y vuelta; Perfiles con **Ver ▸** y ficha legible por secciones paginada sin recortes (sin descripción, notas o vínculo a la vista) y borrado con confirmación y vuelta; Pronunciación con **✏️ Cambiar** en cada fila y quitar con confirmación que vuelve a la página de la entrada cambiada. **📈 Cripto**, **🎰 Casino**, **🛒 Tienda**, **🔐 ACL** y **🏅 Logros** también van por filas de ajustes con su botón: Cripto con el estado del mercado bien visible (abierto o en pausa), comisiones y límites; Casino con límites y frecuencia, RTP (con decimales tal cual), topes y cooldowns por juego; Tienda con estado (activa o desactivada), cooldown, límite y canal; ACL con una fila por regla paginada y Logros con las categorías desactivadas paginadas sin perder ninguna. El **🛒 Catálogo** se ve como lista paginada de 4 en 4 con su cabecera dibujada y **Abrir ▸** en cada objeto (precio, stock, oferta y estado); la **ficha** lleva el dibujo de objeto de la tienda (fijo, con respaldo en texto si falla), sus datos completos y **✏️ Editar**, **🏷️ A la venta**, **🏷️ Oferta temporal**, **❌ Quitar de la venta**, **🗑️ Eliminar** con confirmación y **◀ Catálogo** a la página donde estaba; crear, editar, vender, quitar y eliminar vuelven a la ficha o a la página (ajustada si desaparece) y conservan los ids, el aviso a seguidores y la auditoría. Las pantallas de **🏷️ Ofertas temporales** (objetos a la venta en filas paginadas con oferta activa, programada, caducada o sin oferta y **🏷️ Oferta**), **💱 Precios y recompra** (una fila por ajuste con su valor, su estado y **✏️ Editar**) y **🎟️ Códigos** (filas paginadas con estado activo, caducado, agotado o desactivado, premio, usos, caducidad y **🚫 Desactivar** por fila) también van en filas con su cabecera dibujada, formularios intactos y vuelta al catálogo; desde la ficha, **🏷️ Oferta temporal** abre el formulario con el ID del objeto puesto y al guardar vuelve a la ficha con el aviso. **⚽ Apuestas** se ve en V2 con su cabecera dibujada y el resumen por apartados (pendientes por deporte, quinielas abiertas y caducados) y una fila por acción con su botón: **💸 Liquidar ahora**, **🚦 Límites por jugador**, **🏆 Premios de la liga**, **🧾 Crear quiniela** (los 7 deportes en filas paginadas de 6 en 6 con su estado) y **📢 Avisos** (canal de resultados, no publicar, recordatorio y partido destacado en filas); el resultado de liquidar sale en V2 con el mismo resumen de siempre y **◀ Apuestas**, y la liquidación en curso, el error o crear la quiniela también se avisan en V2. Conserva los ids de siempre, los formularios, las reglas y la auditoría. **🎬 Plex** se ve por secciones en Components V2 con su cabecera dibujada: la portada lleva una fila por cosa con su estado y un solo botón —🔌 **Conexión** (URL y **Test conexión**), 🔗 **Vínculos** (cuántos y **Abrir ▸**), 📢 **Canales** (novedades, ranking y dónde se puede preguntar, y **Abrir ▸**), 📼 **Historial** (reproducciones y última sincronización, y **Sincronizar**), 🏆 **Trofeos** (**Abrir ▸**) y ⭐ **Reseñas** (**Abrir ▸**)— y abajo solo **🔄 Refrescar** y **◀ Panel principal**; nunca se pasa de una subpantalla desde la portada: **🔗 Vínculos** enseña la lista paginada de 5 en 5 en líneas normales con ➕ **Vincular**, 🗑️ **Quitar** y 🔄 **Resincronizar IDs**, y **📢 Canales** enseña en tres bloques **Novedades**, **Ranking semanal** y **Dónde se puede preguntar** con sus botones justo debajo; las acciones vuelven a la subpantalla desde la que se pulsaron. **🏆 Trofeos** enseña fichas, idiomas, anime, importación, roles de Gordos y creados por tipo y dificultad, con los trofeos de admin en líneas normales paginadas de 5 en 5 y las acciones agrupadas en bloques con su texto encima (**Trofeos de admin**: Crear y Borrar · **Datos e importación**: Sincronizar, % de importación y Bibliotecas de anime · **Consultas**: Roles de Gordos e Idiomas); **🎰 Roles de Gordos**, **📣 Ranking semanal**, **🔍 Idiomas**, **⭐ Reseñas** (selector de reseñas a borrar paginado de 25 en 25, texto entero en la confirmación y resultados con vuelta) y **🎌 Bibliotecas de anime** también van en V2, y los errores (Tautulli caído, etc.) llevan título corto y el mensaje de la excepción en el detalle, con los mismos prompts, modales, ids, permisos, reglas y auditoría. El **🩺 Diagnóstico** va por secciones (**Servidor**, **Externos** y **Ajustes**) con su color e icono por estado, los datos cortos en una línea y el último error debajo, y el selector de nivel de log en su fila; los botones van agrupados con su encabezado (**📈 Datos**, **🧪 Pruebas** y **🗄️ Programado**) y se pagina si los ajustes son muy largos; **💎 TTCL** y **⏱️ Latencias** salen en bloques legibles (la tabla en bloque de código) con vuelta a Sistema; **🔔 Alertas** va en V2 con una fila por acción con título, frase corta y su botón, una fila por categoría con su botón para activarla o silenciarla, estado, destinatarios, canal de respaldo y últimas enviadas, y la vista previa del 📊 resumen semanal en V2 con los mismos datos que el DM y vuelta a Alertas; probar alerta, probar IA (Gemini u OpenCode) y sus errores salen en V2 con título corto y el detalle debajo. Conserva los ids de siempre, el nivel de log en caliente con su auditoría, los formularios, las reglas y los permisos. **🍿 Seerr** también va por filas en V2 con su cabecera dibujada: la portada lleva una fila por ajuste con su estado y su botón —🔌 **Conexión** (servidor, si está configurado y **Test conexión**), 🔢 **Límite diario** (o «0 (sin límite)» y **Límite diario**), 🔔 **Avisos al llegar** (o no, y **Avisar** / **No avisar**) y 📺 **Canales permitidos** (la lista o «todos (sin restricción)» y **Abrir ▸**)— con la explicación de la atribución debajo y solo **🔄 Refrescar** y **◀ Panel principal** en la última fila; **📺 Canales de Seerr** enseña el estado y una fila por acción (**📺 Permitir canal**, **➖ Quitar canal** y **🧹 Sin restricción**, deshabilitadas las que no aplican) y vuelve a Seerr; elegir canal abre un prompt en V2, y los resultados y errores (test fallido o sin respuesta) salen en V2 con título corto, el motivo en el detalle y vuelta, con los modales intactos y los mismos ids, permisos, reglas y auditoría. **🔊 Sonidos** también va por filas en V2 con su cabecera dibujada: la portada lleva una fila por cosa con su botón (➕ Subir sonido, ▶ Probar, ✏️ Editar, 🗑️ Borrar, 🔔 Eventos, 📊 Más usados, 📥 Propuestas y ⚙️ Ajustes), el total, los formatos, el horario de silencio y el modo caos; elegir un sonido para probar, editar, borrar o para un evento va en filas paginadas de 6 en 6 con su botón (también con más de 25); editar muestra renombrar, cambiar archivo, volumen, categoría y roles en filas, con formularios que dejan resultado o error en V2; eventos, ranking, ajustes (horario, de fuera, XP y modo caos) y propuestas también van en filas, las propuestas paginadas con **Revisar ▸** y detalle con escuchar, aprobar y rechazar (con el DM al autor y la vuelta a las propuestas); probar sigue sin editar el mensaje y avisa en V2 efímero, los errores llevan título corto y el motivo debajo, y las menciones no avisan a nadie. **🛡️ Pase de batalla** también va por filas en V2 con su cabecera dibujada: estado (🟢 activo o 🔴 desactivado con su botón **⏸️ Desactivar** / **▶️ Activar**), 📊 **Topes diarios** en una línea por categoría con **📊 Cambiar un tope** (que abre el prompt V2 de categoría y el formulario de ese tope, guardando también 0), 📈 **XP por nivel** con **📈 XP por nivel**, 📢 **Anuncios de nivel** con su selector de canal (quitar la selección deja de anunciar) y 🎒 **Objetos por nivel** con **🎒 Objetos**; abajo solo **🔄 Refrescar** y **◀ Panel principal**. Los formularios de tope, curva y objetos dejan su resultado o error en V2 con título corto, el motivo debajo y vuelta a **◀ Pase**; se conservan todos los ids, los permisos de admin, las reglas y la auditoría. Los prompts de canal, rol y persona (canal de anuncios e ignorados y recompensas de Niveles, apodos, vincular/novedades/canal/anime de Plex y canal de resultados de Apuestas) salen en V2 con su selector y vuelta a su pantalla, y el borrador del sorteo y su descarte («❌ Sorteo descartado» con vuelta) también. Cada cambio queda en la **auditoría**.

| Sección | Qué se puede hacer |
|---|---|
| 🏦 Banco | Modificar saldo (efectivo, banco o dinero negro) · resetear usuario (como nuevo: 1.000 en efectivo, sin dinero negro) · borrar historial · historial global por filas · buscar usuario · 🛡️ Economía y depósito (seguro antirrobo, depósito a plazo y 🎟️ Más economía: lotería, torneo, carreras y bingo) |
| ⚽ Apuestas | En Components V2 con cabecera dibujada: resumen por apartados (⏳ pendientes por deporte, 🧾 quinielas abiertas y ↩️ caducados) y una fila por acción con su botón · 💸 **Liquidar ahora** (normalmente lo hace el cron de cada hora), con su resultado en V2 (el resumen de siempre) y vuelta · 🧾 **Crear quiniela** de cualquiera de las siete competiciones (pantalla con los deportes en filas paginadas) · 📢 **Canal de resultados** (o 🔕 no publicar), ⏰ **Recordatorio** antes del partido (activo y minutos) y ⭐ **Partido destacado** del día (publicarlo o no), cada uno en su fila de Avisos · 🚦 **Límites** por jugador: tope diario y máximo por partido (ver [Apuestas](#9-apuestas-deportivas-y-quinielas)) · 📢 Avisos y formularios con los mismos ids y auditoría |
| 🛒 Catálogo | Lista paginada de 4 en 4 con cabecera dibujada, un objeto por fila (precio, stock, oferta y **❌ Agotado** si stock 0) y **Abrir ▸** a su ficha con el dibujo de objeto de la tienda (fijo, con respaldo en texto si falla) · ➕ **Crear objeto** (nombre, descripción, tipo —rol, consumible o coleccionable—, efecto `monedas:N`/`mensaje:texto` o rol, imagen) · ✏️ **Editar** un campo desde la ficha (nombre, descripcion, tipo, efecto, rol, imagen, categoria, rareza, unico) · 🗑️ **Eliminar** con confirmación (si nadie lo tiene y no está a la venta) · 🏷️ **A la venta** (precio y stock; si ya lo estaba, los cambia) · ❌ **Quitar de la venta** · 🏷️ **Ofertas temporales** por filas (estado y botón por objeto; desde la ficha el formulario llega con el ID puesto y vuelve a la ficha) · 💱 **Precios y recompra** por filas (valor, estado y **✏️ Editar**) · 🎟️ **Códigos** por filas paginadas (estado, premio, usos, caducidad y **🚫 Desactivar**) |
| 🩺 Sistema | En Components V2 con cabecera dibujada: **🩺 Diagnóstico** por secciones (**Servidor**: uptime, memoria, comandos, guilds, BD con su estado, usuarios del banco, logs y último error; **Externos**: Gemini, créditos de la Odds API, mantenimiento y alertas por DM; **Ajustes**: Duende, Cripto, Tienda y Logros), con color e icono por estado, paginado si los ajustes son largos, y el **nivel de log** en caliente en su fila · 💎 **TTCL** en bloques (precio, pool, gráfica, carteras y holders) · ⏱️ **Latencias** en bloque (p50/p95 de los 15 más lentos y el event loop) · 🔔 **Alertas** por filas: estado, a quién, canal de respaldo y últimas enviadas, una fila por acción (**✏️ Configurar**, **📨 Probar**, **📊 Resumen semanal**) y una por categoría con su botón, con la vista previa del resumen semanal · 🤖 **Probar IA**: OpenCode o el modelo de Gemini del servidor (si existe y usa herramientas), con resultado o error en V2 de título corto y detalle · 🔊 **Probar voz** (Edge o Gemini) · 💾 **Copias** por filas con su estado (la de hoy existe o no), la lista de copias con nombre y tamaño y **💾 Hacer copia ahora** (con confirmación de sustituir si ya existe la de hoy) · 🕒 **Tareas** por filas paginadas de 6 en 6 con estado, última ejecución, próxima y **Lanzar ▸** con confirmación (y **📄 Exportar** con el CSV adjunto) · ✉️ **Mensajes** por filas paginadas de 6 en 6 con destino, hora, caracteres y **🗑️ Cancelar** con confirmación (destinatario, hora y caracteres, nunca el texto); resultados y errores con título corto y el detalle debajo · conserva ids, permisos, reglas y auditoría |
| 🔊 Sonidos | En Components V2 con cabecera dibujada: portada con una fila por cosa y su botón (➕ Subir sonido, ▶ Probar, ✏️ Editar, 🗑️ Borrar, 🔔 Eventos, 📊 Más usados, 📥 Propuestas y ⚙️ Ajustes), total, formatos, horario y caos · elegir sonido en filas paginadas de 6 en 6 con su botón (más de 25 sin perder ninguno) · editar con renombrar, cambiar archivo, volumen, categoría y roles en filas · 🔔 Eventos con una fila por evento y otra para quitar su sonido, más intervalo · 📊 Más usados · 📥 Propuestas paginadas con **Revisar ▸** y detalle con **👂 Escuchar**, **✅ Aprobar** y **❌ Rechazar** (DM al autor y mensajes anteriores del mismo flujo) · ▶ Probar sin editar el mensaje, aviso V2 efímero · errores con título corto y detalle · conserva ids, permisos, reglas y auditoría |
| 📈 Niveles / XP | Portada por secciones con una fila por apartado y su resumen (**Configuración**, **Recompensas**, **Usuarios**, **Ignorados** y **🎁 Ventajas**), en Components V2 con cabecera dibujada · **Config**: XP por mensaje/voz, cooldown, fórmula de niveles, multiplicador global, canal de anuncios (avisa si el canal ya no existe), racha (bonus, tope y días de gracia), tope diario de XP, XP por reacción, todo en filas con su botón, y vista previa de la curva paginada · **Recompensas**: roles por nivel y qué desbloquea cada uno en filas paginadas con **➖ Quitar** en cada una, búsqueda de rol paginada y (📝 Descripción, se muestra en `/perfil`) · **Usuarios**: ver perfil, ± XP, multiplicador de coste individual, reset de XP (con confirmación), cada acción en su fila · **Ignorados**: canales sin XP, roles sin XP y multiplicador de XP por canal en filas paginadas con **➖ Quitar** / **✏️ Editar** · **🎁 Ventajas**: escalones de cada ventaja por nivel en filas paginadas con **✏️ Editar** y selector, editables o con vuelta a los valores por defecto (con auditoría) |
| 🛡️ Pase | En Components V2 con cabecera dibujada: portada por filas con su botón para el estado (activar o desactivar), los topes diarios (una línea por categoría y **📊 Cambiar un tope**), la curva de XP por nivel, el canal de anuncios con su selector y los objetos por nivel · el selector de categoría de topes abre un prompt V2 y tope, curva y objetos dejan resultado o error con título corto, detalle y vuelta a Pase · conserva ids, permisos, reglas y auditoría |
| ⚙️ Config Global | Portada por filas con una fila por apartado y su botón (paginadas de 4 en 4) y el desplegable **Ir a un apartado…** en todas las páginas para abrir cualquiera en 2 pulsaciones, **🛠️ Mantenimiento** siempre visible con su estado y **🎉 Eventos** por filas con si están en marcha · **🤖 Duende**: por filas en Components V2 con una fila por apartado y su botón — **Modelo** (al cambiarlo se prueba en el momento y dice si funciona; enseña el de OpenCode cuando es quien responde), temperatura, historial, canal permitido, **💬 Mensajes solos**, **🕐 Tono** (más borde de madrugada y canales formales), **🔊 Voz** (voz, velocidad, tono y volumen globales del Duende y de `/voz`), **▶️ Escuchar** (una muestra) y **🎯 Prob. por canal** (#670: probabilidad de contestar sin que le hablen por canal, 0-100 %, cada canal ajustado en su fila con **➖ Quitar**, paginado, o quitar el ajuste) — y accesos a **🗣️ Pronunciación** (diccionario de pronunciación por servidor para la voz, en filas paginadas con **✏️ Cambiar** y quitar con confirmación, con auditoría), **🏷️ Apodos** (una fila por persona con su **➕ Apodo** o **👁️ Ver** si se recorta, paginado, y quitar con confirmación) y **🧠 Perfiles** (una fila por perfil con **Ver ▸**, ficha completa por secciones —Discord ID, username, nombre, apodos, descripción, notas y cuánto de todo eso recibe el Duende— paginada sin recortes y edición de todos los campos en un formulario; borrar notas o el perfil entero con confirmación y vuelta) · **📈 Cripto**: por filas de ajustes (mercado abierto o en pausa bien visible, comisiones y avisos de TTCL, límites y cooldowns) con su botón · **🎰 Casino**: por filas de ajustes (apuesta mín./máx., cooldown y cupo diario, RTP por juego con decimales tal cual, tope y cooldown por juego) con su botón · **🛒 Tienda**: por filas de ajustes (activa o desactivada, cooldown, cupo diario y canal de avisos) con su botón · **🛠️ Modo mantenimiento**: con él activo, solo los admins usan comandos, botones y formularios; los demás ven el mensaje que configures (✏️), y las tareas programadas siguen · **🏆 Semanal**: en V2 con cabecera dibujada el canal, los premios general y por categoría, la última semana y quién ganaría si fuera ahora, con **📢 Canal** (prompt V2), **🔕 Quitar canal**, **🪙 Premio general**, **🪙 Por categoría** y **⚙️ Config Global**; guardar premios o canal vuelve con el resultado en V2 · **🎉 Eventos**: ⚡ happy hour de XP (activa, multiplicador y horas) y 🎰 fin de semana del casino (activo y % de los premios), y si están en marcha · **🏛️ Impuestos**: reglas de impuesto sobre ingresos o compras por filas, cada regla con su botón 🔁 Activar/Desactivar y cada sueldo con ✏️ Editar (ver [Economía](#7-economía-banco-tienda-e-inventario)) — añadir, activar/desactivar, quitar y ver los tramos de una regla, el bote, la meta del bote, 🏦 Patrimonio (umbral, interés, ciclo y roles exentos) y 💼 Sueldos por rol, cada cosa en su fila con su botón, cabecera dibujada y vuelta a Config Global y al panel · **🔐 Comandos**: por filas de ajustes, una por regla (habilitado/desactivado y canales y roles permitidos) paginada, con **✏️ Editar regla** · **🏅 Logros**: por filas de ajustes (activar, canal de avisos, multiplicador de recompensas y categorías desactivadas paginadas sin perder ninguna) con su botón · **🛡️ Economía**: el seguro antirrobo (prima, duración, cooldown y tope), el depósito a plazo (mínimo, máximo e interés de 7, 30 y 90 días) y **🎟️ Más economía** (lotería, torneo, carreras y bingo), también accesible desde 🏦 Banco → 🛡️ Economía y depósito, por filas y con vuelta al banco · **🎭 Autoroles**: por filas en Components V2, una por rol del menú de `/autoroles` (etiqueta, emoji, grupo exclusivo y **🗑️ Quitar** con confirmación y vuelta a la misma página), paginadas; el alta y la baja por formulario se conservan · **🎁 Sorteos**: por filas en Components V2 los activos (premio, participantes, canal y fin) con **🛑 Cancelar** y confirmación que vuelve a la misma página, paginados; crear sorteos de dinero u objeto con ganadores, duración y requisitos (rol o nivel) sigue en dos pasos, con el borrador en V2 (**✅ Publicar sin requisitos**, **🎯 Añadir requisitos** y **❌ Cancelar**) y su descarte con vuelta · **📣 Comunidad**: por filas en Components V2 (cumpleaños, bienvenida con su texto entero, buzón de sugerencias, pendientes y tickets) cada una con su botón; revisión de sugerencias pendientes por filas paginadas con **Ver ▸** y detalle con el texto entero, votos y **✅ Aceptar** / **❌ Descartar** que vuelve a su página (el mensaje público de la sugerencia y el DM al autor siguen igual); **🎫 Tickets** por filas (canales y rol, categorías, panel público y **📤 Publicar panel**; abiertos paginados en filas) avisando de los permisos que le faltan al bot · **⏳ Roles temporales** (#543): por filas en Components V2, los activos paginados con **Ver ▸** (persona, rol, quién lo dio y vencimiento), detalle con **🔁 Renovar** y **➖ Quitar ya** con confirmación y vuelta; dar un rol a alguien de 1 a 365 días (7 por defecto) con aviso por DM opcional; el bot lo quita solo al vencer (también lo que venció con el bot apagado, al arrancar). Varios roles temporales por persona, cada uno por su lado. No deja dar roles de integraciones, @everyone ni roles por encima del bot; si se borra el rol, sus asignaciones se cancelan. Todo queda en 🧾 Auditoría (familia ⏳ Roles temporales) · **📊 Estadísticas** (#538/#1359): en Components V2 con cabecera dibujada, gráfica grande, resumen por secciones (Total, media diaria, mejor día y variación; en ⌨️ Comandos, más usados y sin usar) y selectores de métrica (desplegable) y rango (botones) en filas; si falla el dibujo de la gráfica o de la cabecera se ve igual el resumen en texto. Una gráfica día a día de 💬 mensajes, ⭐ XP, 💰 economía neta, ⚽ dinero apostado, 🎬 horas de Plex o ⌨️ comandos usados, de los últimos 7, 30 o 90 días, con el total, la media diaria, el mejor día y la variación respecto al periodo anterior. Se cambia de métrica en el desplegable y de rango con los botones. Cada combinación se guarda 5 minutos (🔄 Actualizar se habilita al caducar). Mensajes y XP se cuentan desde la versión que trae esta pantalla (la XP arranca con las dos últimas semanas); economía y apuestas son del historial de todo el bot. En ⌨️ Comandos, además, el top 10 del periodo (con cuántos dieron error) y los comandos que nadie usó: cada comando ejecutado se apunta por servidor y día (los denegados por permisos no cuentan), y al primer arranque se importa lo que aún quedaba en los logs. Solo admins; se apunta en la auditoría quién lo abre · **⚠️ Moderación** (#542): por filas en Components V2, rol de staff y canal de log, caducidad de los strikes (90 días por defecto) y umbrales (3 aviso serio, 5 silenciar 24 h, 7 expulsión y 10 ban, de menor a mayor) en filas con **✏️ Editar**, y las personas con strikes vigentes paginadas con **Ver ▸**; el historial de alguien (🟠 vigente, ⚪ caducado, ✖️ retirado) sale en filas paginadas para retirar uno con el desplegable o limpiarlos todos con confirmación. El staff avisa con `/avisar usuario motivo` (quien tenga Moderar miembros, los admins o el rol de staff): al avisado le llega un DM con el motivo, se apunta en el canal de log y, al cruzar un umbral, los admins de las alertas reciben un DM con la medida sugerida. **El bot nunca sanciona solo** y los avisos no se publican en el canal general. Todo queda en 🧾 Auditoría (familia ⚠️ Moderación) · **📅 Calendario** (#540): por filas en Components V2, canal fijo de los recordatorios y cuántos minutos antes avisan (60 por defecto; 0 los apaga), qué competiciones de apuestas salen (LaLiga por defecto) y los eventos propios (➕ título y fecha en hora de Madrid; cada uno en su fila con **🗑️ Borrar** y confirmación, avisando si la fecha guardada no es válida). Todo el mundo lo ve con `/calendario`: por semanas o por meses, con ◀ ▶, agrupado por día y con la hora en la zona de cada uno; junta sesiones de cine (con enlace al mensaje), cumpleaños, partidos, el cierre de las quinielas abiertas y los eventos propios, y el desplegable enseña el detalle de uno. Cada recordatorio sale una sola vez, también tras un reinicio; los cumpleaños no se recuerdan (ya tienen felicitación) · **🗳️ Elecciones**: por filas en Components V2, abrir unas elecciones a la presidencia, cerrar ya la fase en curso, cancelarlas o destituir al presidente (con confirmación y vuelta), volver a publicar el panel y los ajustes en filas con su botón: canal, rol y categoría del presidente, duración de cada fase, antigüedad para participar, canales y minutos de silencio máximos, espera por persona, reelección y reinicio automático (ver [Elecciones](#️-elecciones-a-la-presidencia)). Todo queda en 🧾 Auditoría (familia 🗳️ Elecciones) · **🎁 Diario**: activar, base, monedas por día de racha y tope (con ejemplos de cuánto da cada racha) |
| 🧾 Auditoría | Registro paginado en filas de acciones de administración (las últimas 100), con un menú para ver solo una familia (banco, ajustes, alertas, logs, mensajes, Duende...). Los cambios de ajustes guardan el valor anterior y el nuevo de lo que cambió; abrir el historial global, buscar un usuario o abrir una ficha de perfil del Duende deja una fila `consulta.*` (quién y el ID, no el contenido) |
| 🎬 Plex | En Components V2 por secciones con cabecera dibujada: portada con una fila por cosa y su botón (🔌 Conexión con **Test conexión**, 🔗 Vínculos con la lista paginada de 5 en 5 y Vincular/Quitar/Resincronizar IDs, 📢 Canales con Novedades, Ranking semanal y Dónde se puede preguntar en su subpantalla, 📼 Historial con **Sincronizar**, 🏆 Trofeos y ⭐ Reseñas con **Abrir ▸**), siempre a una subpantalla como mucho y con las acciones volviendo a la suya · 🏆 Trofeos con fichas, idiomas, anime, importación, roles de Gordos y creados por tipo y dificultad, trofeos de admin en líneas normales paginadas de 5 en 5 y acciones en bloques con su texto encima (trofeos de admin, datos e importación y consultas) · ⭐ Reseñas con avisos, tope diario, mínimo de votos, canal del feed, contadores, selector paginado de 25 en 25 y confirmación con el texto entero (también oculta) · errores con título corto y detalle, resultados con vuelta y mismos ids, formularios, permisos y auditoría |
| 🍿 Seerr | Canales permitidos para pedir contenido · 🔔 avisar (o no) cuando llega lo pedido |

### 🔔 Alertas por DM

El bot avisa por mensaje privado a los admins cuando pasa algo que hay que mirar:

- **Un error nuevo** (lo que acaba en `logs/error-log.txt`). El mismo error, aunque cambien los números, como mucho
  una vez cada 6 horas. Si falla la copia de seguridad, sale como "💾 La copia de seguridad ha fallado".
- **Odds API con menos de 50 créditos** este mes (`ODDS_CREDITOS_AVISO`), una vez al día.
- **Gemini sin cuota** (el Duende y `/imagen` fallan hasta que se renueve).
- **Se está usando Gemini en vez de OpenCode**: OpenCode ha fallado y ha respondido Gemini, que gasta saldo (como mucho
  una vez cada 3 horas).
- **Tope diario de Gemini alcanzado** (`GEMINI_MAX_LLAMADAS_DIA`): hasta mañana no se le llama más.
- **El modelo de Gemini no funciona** al arrancar: no existe, o responde pero no usa las herramientas (con él, el
  Duende se inventaría los datos). En esos dos casos el bot **se cambia solo** al primero que funcione de los de
  respaldo (el de `GEMINI_MODEL` y los de `GEMINI_FALLBACK_MODELS`), lo pone como modelo del servidor en Config
  Global → 🤖 Duende, lo apunta en la auditoría y el aviso dice a cuál ("🤖 He cambiado el modelo de Gemini"). Si el
  fallo es de paso (cuota, timeout) o ninguno de respaldo funciona, solo avisa.

Como mucho 10 alertas a la hora. Las de antes de conectar a Discord (errores al arrancar) se mandan al conectar.

**Categorías y canal de respaldo**: en 🔔 Alertas, una fila por categoría con su botón activa o apaga por separado ❌ errores, 🤖 Gemini, 📈 Odds API y 💾 copias; una categoría apagada no manda nada ni cuenta para el máximo por hora (el resumen semanal no es una categoría). Con un **canal de respaldo** (✏️ Configurar), si nadie recibe el DM porque tiene los mensajes privados cerrados, la alerta se publica ahí (sin menciones); si el canal falla, solo queda en el log. Cada DM de alerta que no llega queda como aviso en `warn-log.txt`.

**📊 Resumen semanal** (F-AD-02): cada lunes a las 09:00 (hora de Madrid), a quien recibe las alertas, un DM con lo de
los últimos 7 días: ❌ los errores (agrupados: el mismo error con otros números cuenta como uno, los 5 más repetidos),
⌨️ los 5 comandos más usados, 🤖 el uso de Gemini (llamadas, errores y tokens desde el resumen anterior; si el bot se
reinició, desde el arranque, y lo dice) y ⚽ los créditos que quedan de la Odds API. Errores y comandos salen de los
logs (`logs/error-log*.txt` y `logs/app-log*.txt`); si han rotado tanto que falta el principio de la semana, lo avisa.
Con las alertas desactivadas no se manda. En 🔔 Alertas, **📊 Resumen semanal** enseña cómo va, solo a quien lo pulsa.
En `/paneladmin` → 🩺 Sistema → 🔔 Alertas: activarlas o no, a quién (IDs de Discord; sin nadie puesto, al dueño del
servidor), las últimas enviadas y 📨 Probar.

### Control de comandos (ACL)

Para cada comando se puede: desactivarlo en el servidor, limitarlo a ciertos canales y/o exigir ciertos roles.
Se aplica también a los botones (por ejemplo, los botones de la tienda respetan el ACL de `/tienda`).

Antes eran comandos sueltos: `/pagarapuestas`, `/objeto` y `/tienda añadir | editar | eliminar | config`,
`/diagnostico`, `/ttcl-diagnostico` y `/panel` (un panel antiguo del banco, ya repetido aquí). Las personalidades del
Duende se gestionan desde `/duende` → 🎭 Personalidad (solo admins).

---

## 13. Tareas automáticas

| Cuándo | Qué |
|---|---|
| Al arrancar | Registra los slash commands · crea índices de BD · **devuelve lo apostado en partidas interrumpidas** · **paga una vez los premios de logros, encargos y pase que quedaron sin cobrar** · asigna roles de nivel que falten · prueba el modelo de Gemini (si no existe o no usa herramientas, se cambia solo por uno de respaldo que funcione; alerta en los dos casos) · manda las alertas del arranque |
| Cada minuto | XP de voz |
| Cada 5 minutos | Liquida como perdidas las partidas de casino abandonadas (>15 min) · ⏰ recordatorio por DM de los partidos que empiezan pronto · ⚔️ retos colgados: devuelve los que nadie aceptó a tiempo y las porras de más de 30 días, y cierra los duelos abandonados (>15 min) · 🧙 cobra los préstamos del Duende vencidos (efectivo y luego banco) y avisa por DM |
| Cada 10 minutos | Registra el precio de $TTCL |
| Cada 30 minutos | Novedades de Plex · "ya está en Plex" a quien lo pidió en Seerr · copia del historial de Plex, fichas de Tautulli, idioma de lo visto y logros y trofeos de Plex (con los nombres de Gemini que falten y los roles de Gordos) |
| Cada minuto | 📊 Cierra las encuestas vencidas · 🔔 DM de los cooldowns que acaban |
| Cada hora (min. 15) | Liquidación de apuestas deportivas, retos a partidos y quinielas + DM a ganadores + resumen en el canal de resultados |
| Cada hora, desde las 09:00 (Madrid) | 🎂 Felicitaciones de cumpleaños (una por persona y año) |
| Cada hora | Limpia historiales de conversación del Duende sin actividad en 24 h |
| Cada 90 minutos | Cambia el estado ("Viendo ...") del bot, de la lista `ESTADOS` |
| 04:30 (Madrid) | Copia de seguridad de la BD en `data/backups/` (se guardan 7). Cada copia se comprueba con `PRAGMA integrity_check`: si falla se descarta, no rota las anteriores y avisa por DM. Al arrancar pasadas las 04:30 sin la copia de hoy, se hace entonces |
| Cada 5 min | Mensajes programados con `/mensaje cuando:…` que ya han llegado a su hora |
| 17:00 (Madrid) | Aviso de "racha en peligro" por DM |
| Cada día, 10:00 (Madrid) | ⭐ Partido destacado del día en el canal de resultados de las apuestas (comprobado cada hora de 10 a 20 y al arrancar; una vez al día) |
| Lunes, 09:00 (Madrid) | 📊 Resumen semanal por DM a quien recibe las alertas (comprobado cada hora de los lunes y al arrancar; una vez por semana) |
| Lunes, 10:00 (Madrid) | 📣 Ranking semanal de Plex en su canal, 🏆 clasificación semanal con premios, 📊 resumen semanal de apuestas por DM y foto semanal de los rankings de `/perfil` (comprobados cada hora de los lunes y al arrancar; una vez por semana) |

---

## 14. Utilidades y comandos varios

| Comando | Qué hace |
|---|---|
| `/ayuda` | Guía de los comandos principales, con botones por sección; en cada sección, botones que abren sus paneles (`/perfil`, `/tienda`, `/casino`, `/cripto`, `/duende`, `/plex`, `/sonidos` y, a admins, `/paneladmin`) respetando los permisos de cada comando |
| `/ping` | Latencia del bot y de la API de Discord |
| `/javier` | Contesta "Eres un mierdas." |
| `/autoroles` | 🎭 El menú de roles del servidor: pulsa para ponerte o quitarte uno (✅ los que tienes). En un grupo exclusivo (por ejemplo, colores) solo se puede tener uno. Respeta la jerarquía del bot y el modo mantenimiento; la lista la configura un admin (ver [Administración](#12-administración)) |
| `/encuesta` | 📊 Pregunta con 2 a 5 opciones, un botón por opción, recuento en vivo y un voto por persona (se puede cambiar). Dura 24 h por defecto (1 a 168) o hasta que la cierra quien la creó. Solo se ve el recuento |
| `/elecciones` | 🗳️ `estado`, `inscribirse`, `retirarse` y `programa` de las [elecciones a la presidencia](#️-elecciones-a-la-presidencia) |
| `/presidente` | 👑 Los poderes de quien gana las elecciones durante su mandato; `estado` lo ve cualquiera (ver [elecciones](#️-elecciones-a-la-presidencia)) |
| `/sorteos` | 🎁 Los sorteos activos del servidor, con su premio y cuándo terminan. Se entra o se sale con el botón del mensaje del sorteo; los crea un admin (ver [Administración](#12-administración)) |
| `/calendario` | 📅 Lo que hay programado en el servidor: cine, cumpleaños, partidos, quinielas y eventos de los admins, por semanas o por meses, con el detalle de cada uno. Privado. Los eventos y los recordatorios se configuran en `/paneladmin` → ⚙️ Config Global → 📅 Calendario |
| `/recordar` | ⏰ `nuevo cuando texto` («18:30», «mañana 09:00», «en 45 min»; hoy o mañana, hasta 24 h; texto de hasta 200 caracteres) y `lista` (con botón de borrar). Hasta 10 pendientes; el DM llega a su hora y, con los DMs cerrados, se pierde |
| `/sugerencia` | 💡 Formulario → idea en el canal del buzón con su número y 👍/👎 (un voto, cambiable); hasta 3 al día por persona. Un admin la acepta o descarta (con motivo) en ⚙️ Config Global → 📣 Comunidad y el autor lo recibe por DM |
| Bienvenida | 👋 Al entrar alguien (no bots), mensaje en el canal elegido con `{usuario}` y `{miembros}` + cómo empezar (`/perfil`, `/ayuda`). Canal y texto en 📣 Comunidad |
| 🎫 Tickets | Soporte privado con el staff (#537). En el canal de tickets, el panel público tiene **🎫 Abrir ticket**: un formulario con la categoría (las que ponga el admin; «General» por defecto) y qué necesitas (5 a 1.000 caracteres). Se crea un **hilo privado** (no se puede invitar a nadie más) con el autor dentro y una mención al rol de staff. **🔒 Cerrar ticket** lo pueden usar el autor y el staff (rol de staff, admins o quien gestiona hilos), siempre con confirmación; si lo cierra el autor, se avisa al staff. Al cerrarlo, la conversación va en un **.txt** (hasta 1 MB; si no cabe, se recorta y lo dice) al canal de transcripciones con quién lo abrió, quién lo cerró y cuándo, y el hilo queda bloqueado y archivado. **Uno abierto por persona** y **una hora de espera** tras cerrarlo. Si alguien borra el hilo a mano, el ticket se da por perdido y no bloquea. Se configura en ⚙️ Config Global → 📣 Comunidad → 🎫 Tickets |
| 🔔 Avisarme | Las respuestas de cooldown de `/trabajar` y `/robar` traen el botón: un DM cuando acaba (una sola vez; sobrevive a un reinicio) |

### 🗳️ Elecciones a la presidencia

Unas elecciones para elegir al presidente del servidor. Las abre un admin en `/paneladmin` → ⚙️ Config Global → 🗳️ Elecciones y
el bot publica un panel en el canal elegido que se va actualizando solo. Fases (la duración de cada una se configura; entre
paréntesis, la de por defecto):

1. **📝 Inscripción** (3 días): 🙋 Presentarme en el panel o `/elecciones inscribirse`. Hasta 25 candidatos; uno se puede retirar
   (🚪) y volver. Con menos de 2, se cancela. Con 4 o menos no hay primarias: todos pasan directamente.
2. **🗳️ Primarias** (30 días): 🗳️ Votar → eliges candidato y después si tu voto es **🔒 secreto** (solo suma en el recuento) o
   **📢 público** (sale en el panel «quién ha votado a quién»). Un voto por persona, que se puede cambiar hasta el cierre. Mientras
   se vota solo se ve el total; al cerrar se publica la clasificación. Pasan los **4 más votados** (a igualdad de votos, quien
   se inscribió antes).
3. **📜 Programas** (3 días): cada finalista elige el **nombre de su partido político** (2 a 40 caracteres, sin repetir el de
   otro candidato) y su **eslogan** (3 a 100), y escribe su programa electoral (✍️ Mi programa o `/elecciones programa`: título y
   hasta 4.000 caracteres). El partido y el eslogan salen en el panel, en la papeleta, en el programa que llega por DM y en los
   resultados. Quien no lo entrega sigue en la papeleta «sin programa».
4. **🏛️ Generales** (7 días): al empezar, el programa de los finalistas **llega por DM** a todos los que pueden votar (se apaga
   en `/perfil` → ⚙️ Mis ajustes → 🗳️ Elecciones) y se puede leer con 📜 Programas. Se vota igual que en las primarias. El más votado es el
   presidente; si nadie vota, se cancelan.
5. **👑 Mandato** (30 días): el ganador recibe el rol de presidente (si hay uno configurado) y puede usar `/presidente`:
   - `mover usuario canal`, `desconectar usuario`, `silenciar usuario minutos` y `ensordecer usuario minutos` en voz
     (30 minutos como mucho; el bot lo quita solo al acabar, también tras un reinicio) y `liberar usuario` para quitarlo antes.
   - `crear-canal nombre [tipo]` en la categoría del presidente (3 como mucho) y `borrar-canal` de los suyos.
   - **Nunca** sobre admins, staff (rol de moderación o Moderar miembros), bots, alguien con un rol más alto que el suyo ni sobre
     sí mismo, y con 5 minutos de espera antes de volver a actuar sobre la misma persona. Cada acción va a 🧾 Auditoría y al canal
     de log de ⚠️ Moderación.
   - Al acabar el mandato pierde el rol, sus canales se borran y sus castigos se deshacen. Si está activado, se abren otras
     elecciones solas.

Votar y presentarse exige no ser un bot y llevar 7 días en el servidor. Los admins pueden cerrar ya la fase en curso, cancelar
las elecciones, **destituir** al presidente (con confirmación) y volver a publicar el panel; también eligen el canal, el rol y
la categoría del presidente, las duraciones, los límites y si hay reelección. El rol solo lo da y lo quita el bot: **no le
pongas los permisos de Mover, Silenciar o Ensordecer miembros**, porque esos permisos de Discord no respetan la jerarquía y
podría usarlos contra los admins.

---

### 🎬 Sesión de cine (#24)

En `/plex` → 🎬 **Sesión de cine** (formulario con qué veis y la hora HH:MM) convoca a un grupo a ver algo a esa hora (hora de Madrid; si ya ha pasado, es la de
mañana). Es una ventaja desde el **nivel 20**. El mensaje lista quién se ha apuntado, con la hora en la de cada uno:

- **🙋 Me apunto** / **🚪 Me salgo**. Quien convoca se apunta solo.
- **🛑 Cancelar sesión**: solo quien la convocó o un admin.
- **Recordatorio**: 10 minutos antes, el bot avisa en el canal y menciona a quien se haya apuntado. Una sola vez por
  sesión. Lo revisa el cron cada 5 minutos.
- **🗳️ Votación**: si al convocar escribes varias películas separadas por `|` (hasta 5), salen botones para votarlas (se puede votar más de una y volver a pulsar quita el voto). El recordatorio nombra la más votada (en empate, la propuesta antes) y cierra la votación.
- **🎯 Sugerir**: propone hasta 5 películas que ninguno de los apuntados con Plex vinculado ha visto, con 📥 para pedirlas.
- **🔁 Cada semana**: con «¿Repetir cada semana?» el bot crea la sesión siguiente solo, a la misma hora de Madrid (cada una con sus apuntados y votos). «Cancelar y parar la serie» cancela la siguiente y no crea más.

Migración 033: `cine_sesiones` y `cine_asistentes`. Tests: `tests/sesionCine.test.js`.

### 🍿 /plex: todo lo de Plex en un panel

`/plex` agrupa lo de Plex en botones, como `/tienda` y `/duende`: 🎬 **Sesión de cine**, 🎯 **Para ti** (recomendaciones),
🎞️ **Wrapped** (el resumen de tu último mes, solo para ti) y 🏅 **Mi Plex** (tus horas, trofeos y logros de Plex, la misma
pestaña de `/perfil`), 📡 **Ahora** (qué se está viendo, en privado), 🗓️ **Estrenos** (los de la semana según Seerr, con 📥), 🏆 **Campeones** (las últimas 10 semanas del ranking semanal y las victorias de cada uno) y 📥 **Mis pedidos** (tus peticiones pendientes de Seerr, que puedes cancelar). Si un admin rechaza una petición tuya, te avisa el bot. El panel te dice si tu cuenta de Plex está vinculada. Es privado: solo lo ves tú (las sesiones de
cine sí se publican en el canal, para que la gente se apunte).

### 🔊 /sonidos y 🔌 conectar desde /voz

`/sonidos` muestra un **panel público** de sonidos en Components V2, con un botón por sonido. Quien pulsa uno hace que el bot
lo toque en un canal de voz: si el bot **ya está en un canal** (desde `/voz`), suena ahí; si no, **entra al canal de quien
pulsa, lo toca y se sale**. No entra si hay una conversación de voz con el Duende en marcha. **Varios sonidos suenan a la
vez** (hasta 5; el sexto quita el más antiguo), sin cola ni espera entre pulsaciones, como en el panel de Discord. Pulsar uno
que ya suena **lo empieza de cero**. De **20 en 20** por página (4 filas de 5), sin tope de sonidos y sin reducir la página
cuando hay categorías. Los subidos en las últimas 36 horas llevan **🆕** y los de roles **🔒**. El sonido suena **entero**
(hasta 4 minutos como tope, por si el reproductor se atasca; con cámara lenta el tope se alarga en la misma proporción). Si suena bien, el bot **no contesta nada**: solo hay mensaje,
privado, si no se puede tocar.

El panel tiene **borde azul** que pasa a verde mientras suena un sonido, cabecera con el canal del bot y el volumen, «Sonando
ahora» o «Último» con hasta 3 sonidos y «y N más», selector de categoría (solo si hay categorías y con «Todas» y «Sin
categoría»), y una **fila fija**: `N/M ▸` (solo si hay más de una página), **🎲 Aleatorio**, **⏹️ Parar**, **🔎 MyInstants** y
**⚙️ Opciones**. El botón del que suena sale en azul y vuelve a gris al acabar. El pie dice la página, el total y el orden
actual (por nombre, más usados primero o más nuevos primero). Página, categoría y orden se guardan por canal en el registro
propio del panel.

- **⚙️ Opciones** abre un **mensaje privado V2** azul con **Estado** (canal del bot o «no está conectado», barra de volumen
  de 10 bloques sobre 0–200 %, orden y categoría actuales y aviso de que el volumen lo oye todo el servidor), **Sonido**
  (**🔉 -10 %** y **🔊 +10 %**, desplegable de volumen exacto con 25, 50, 75, 100, 125, 150 y 200 % —con el actual
  marcado— más **Otro valor…**, que abre un formulario para escribir un número entre 25 y 200, con o sin `%`; solo admins o
  quien esté en el canal de voz del bot; **🎚️ Efecto**, con el efecto activo a la vista; y **🤖 Que venga el bot**, solo si
  estás en un canal de voz y el bot no está en él y no hay guardia), **Panel** (botón de orden
  nombre → uso → fecha y selector de categoría; guardan la vista y repintan el panel del canal solo si está en modo normal; en
  MyInstants o si el panel ya no existe lo dicen y no repintan), **Tuyo** en dos filas (**🚪 Mi entrada**, **🚪 Mi salida**,
  **⭐ Favoritos**, **🔍 Buscar sonido**, **🕘 Historial**, **👂 Escuchar** y **🏆 Más usados**) y **Añadir** (**🗣️ Decir**,
  **📺 YouTube** y **📁 Proponer archivo**). Con selector de categoría son 33 componentes y 31 sin categorías (34 y 32 si se ve
  🤖 Que venga el bot); **↩️ Volver** regresa al menú y limpia el adjunto que hubiera en el mensaje.
- **🤖 Que venga el bot** (#653): cuando el menú lo enseña, al pulsarlo el bot entra en tu canal de voz (si estaba en otro por
  la estancia de `/voz`, se mueve) con las mismas reglas y 30 minutos por defecto: permisos `Connect` y `Speak`, canal lleno, ACL/roles y
  mantenimiento de `/voz`, aviso de salida al canal de texto con **+2 h** y repintado del menú con el estado nuevo. El
  handler lo vuelve a comprobar al pulsar, corta la doble pulsación, no toca una guardia y, si no puede entrar, lo dice sin
  perder la conexión anterior.
- **🔍 Buscar sonido** (#853) abre un formulario de hasta 40 caracteres y enseña hasta 15 coincidencias en filas de 5 como
  botones que suenan al pulsarlos, igual que los del panel y sin depender del panel del canal. Busca en el nombre y en la
  categoría sin distinguir mayúsculas ni acentos, y solo enseña los sonidos que quien busca puede usar por roles. Si hay
  más de 15 avisa de que afine la búsqueda; sin coincidencias lo dice y deja buscar otra vez; **↩️ Volver** regresa a
  ⚙️ Opciones.
- **🕘 Historial** (#758) abre en privado los **10 últimos sonidos** lanzados por personas en ese servidor (en memoria, sin
  sobrevivir al reinicio ni incluir entradas, salidas ni eventos automáticos), con el nombre, quién lo puso y una marca de
  tiempo relativa de Discord. Los del servidor y los de MyInstants llevan botón para **relanzarlos** desde la misma pantalla
  con todas las comprobaciones al pulsar (roles, horario de silencio, «Sonando ahora» y XP); si el sonido se borró, lo dice.
  Lo que necesita rehacerse, como 🗣️ Decir o una vista previa de YouTube, sale en la lista sin botón. Los nombres se limpian
  de menciones y markdown; **↩️ Volver** regresa a ⚙️ Opciones.
- **🗣️ Decir** abre una frase de hasta 200 caracteres con la voz que elijas, que entra en la misma cola de lecturas que
  `/voz` y suena mezclada con los sonidos y sale en «Sonando ahora» sin dar XP ni contar como uso (sin efecto ni sonido
  delantero); las frases de la misma persona se encolan y suenan en orden (ya no se sustituyen). Sigue las reglas de un sonido (también con la presencia de
  `/voz` o guardia), respeta el horario de silencio y ⏹️ Parar corta también las frases de Decir. **📺 YouTube** pide
  enlace, desde, hasta y nombre (como
  mucho 20 s, nivelado); se escucha en privado en una vista previa V2 con el audio adjunto y se puede **▶ soltar en el canal**
  sin guardarlo ni dar XP, guardarlo (admins o ventaja `sin_aprobacion`) o proponerlo. **📁 Proponer archivo** manda un sonido
  a revisión.

**👂 Escuchar en privado** (#757): desde ⚙️ Opciones abre un mensaje privado V2 azul con un selector paginado de 25 en 25 y,
al elegir uno, el audio adjunto en el mismo mensaje, sin sonar en ningún canal ni contar en «Más usados» ni en la XP. Al
cambiar de sonido, paginar o volver se sustituye o limpia el adjunto.

**🔉 y 🔊 Volumen general** (#755, #852): bajan o suben un 10 %, o ponen un valor exacto desde ⚙️ Opciones (desplegable o
«Otro valor…» entre 25 y 200 %), a todo lo que está sonando o vaya a sonar en ese servidor; el cambio se nota al momento y
no cambia el volumen guardado de cada sonido. Un valor inválido o fuera de rango no cambia nada y lo avisa en el menú. Solo
lo cambian los admins o quien esté en el canal de voz del bot, con el mismo criterio que ⏹️ Parar (#831); si no, avisa en
privado sin cambiarlo. Se guarda por servidor y se conserva al reiniciar el bot.

**🎚️ Efecto** (#761, #656): en `/sonidos` → ⚙️ Opciones, cualquiera elige **al revés**, **cámara lenta**, **voz aguda**,
**voz grave** o **sin efecto** para su **siguiente sonido** de ese servidor. El botón dice el efecto activo
(`🎚️ Efecto: al revés`) y el efecto se indica también en «Sonando ahora». Vale por persona y servidor, se guarda solo en
memoria y caduca a los 10 minutos; se consume cuando el sonido **empieza a sonar**, así que si falla antes (horario de
silencio, roles, sin canal u ocupado) se conserva. Lo aplican los lanzamientos de la propia persona (panel, favoritos,
historial, búsqueda, aleatorio, MyInstants y vista previa de YouTube); no lo aplican ni lo gastan los sonidos automáticos
(entrada, salida, eventos) ni 👂 Escuchar en privado. Los filtros de ffmpeg (con la duración de la
cámara lenta compensada en el tope) viven en `src/systems/sonidos/fuente.js` sin modificar el archivo guardado.

**🔎 MyInstants** cambia el panel público por la vista de resultados en el mismo mensaje, con borde naranja y título
`🔎 MyInstants · «consulta» · busca <quien>` (o «populares»). Muestra hasta 20 resultados y, si hay más, 19 por página con
el botón `Página N ▸`; la fila de controles tiene `↩️ Volver`, `🔎 Buscar` (modal de hasta 40 caracteres), `🔥 Populares`,
`⭐ Guardar último` y `⏹️ Parar`. Pulsar un resultado reproduce el sonido sin guardarlo, con las reglas de roles y horario de
silencio, una sola descarga por servidor y archivo, y lo apunta en «Sonando ahora» con XP. El resultado que está sonando se
marca en azul (varios a la vez, todos marcados) y vuelve a gris al acabar; la cabecera enseña «Sonando ahora» con hasta 3
líneas, «y N más» y quién lo lanzó, y el repintado reutiliza la vista guardada sin llamar a la API de MyInstants ni renovar
los 3 minutos. Manda quien busca el último y la vista vuelve sola al panel normal a los 3 minutos sin pulsaciones, o al pulsar
`↩️ Volver`, conservando página, categoría y orden. Al arrancar el bot se restauran los paneles que se quedaron en MyInstants.

**⭐ Mis favoritos** (⚙️ Opciones, privado) junta en un mensaje V2 tus sonidos del servidor y los de MyInstants, de 15 en 15
con botones que suenan al pulsarlos (roles, silencio, «Sonando ahora» y XP; los de MyInstants con la caché y su lógica). Debajo
tiene **➕ Añadir**, **🗑️ Quitar**, **📥 Llevar al panel** (solo si hay favoritos de MyInstants) y página; los selectores salen
de 25 en 25 y **↩️ Volver** regresa a la lista. «Llevar al panel» prepara el audio y abre la vista previa V2 privada con el
adjunto visible para soltarlo, guardarlo o proponerlo. Añadir respeta el tope de favoritos del servidor y la ventaja
correspondiente. Al borrar un sonido sale de todos los favoritos. Un admin puede desactivar los sonidos de fuera o limitarlos
a roles en `/paneladmin` → 🔊 Sonidos → 🌐 De fuera.

**🎁 Ventajas por nivel** (se ven en `/perfil` y sus escalones se cambian en `/paneladmin` → Niveles → 🎁 Ventajas):
respuestas del Duende al día (25 en el 10, 40 en el 20, 60 en el 30); propuestas pendientes (10 en el 10); 60 y 80
favoritos (15 y 35); guardar sonidos sin aprobación (20); frases de 400 caracteres en «Decir» (25); **4 horas en
`/voz`** (12) y **Guardia del Duende** (20); interés del banco +10/+20/+30 % (12, 20 y 30); descuento de tienda del 5
y 10 % (12 y 25); apuesta máxima del casino +25 y +50 % (16 y 30); 20 y 40 % menos de espera en `/trabajar` (8 y 20); seguro
antirrobo 25 % más barato (16); 1, 2 o 3 pedidos extra al día en Plex/Seerr (8, 16 y 25); una o dos oportunidades extra en
sorteos y lotería (20 y 30); convocar sesión de cine (20); hasta 25 recuerdos guardados del Duende y más espacio en el
prompt (12). En el nivel 50, **🎨 Color de nombre** (en `/perfil` → ⚙️ Mis ajustes) elige el color de tu nombre (12 colores). Nunca quitan
nada de lo que ya había.

**✨ XP:** lanzar un sonido (del panel o de MyInstants) da 15 XP, como mucho uno cada 5 s, si hay otra persona en tu canal de
voz; quien subió el sonido gana 5 XP cuando lo usa otra persona. Cuenta además en el pase (🔊 Sonidos, 4 puntos, tope 200
al día). Las cifras de XP se cambian en `/paneladmin` → 🔊 Sonidos → ✨ XP.

Los botones de los **paneles anteriores** que queden en el historial siguen respondiendo (#891): `sonido_play_<id>` sigue
sonando con las reglas del panel nuevo y `sonido_publicar` publica el panel nuevo en el canal; cualquier otro botón o modal
antiguo avisa en privado «Este panel es antiguo. Abre /sonidos de nuevo.».

El panel es público: lo que cambia uno lo ven todos. Hay **un panel por canal** (al lanzar `/sonidos` se borra el anterior) y
se **actualiza solo** cuando se sube, renombra o borra un sonido, o cambian su categoría o sus roles. ⏹️ Parar corta los
sonidos y las frases de 🗣️ Decir (también las pendientes); lo pueden usar los admins y quien esté en el canal de voz del
bot. No corta una lectura de `/voz` ni una conversación. Un
sonido con 🔒 solo lo pueden usar los roles que le puso el admin. En el **horario de silencio** (o con los sonidos apagados)
no suena nada y se avisa.

El panel `/voz` enseña **dónde está el bot y hasta cuándo** (en un canal con hora de Discord, de guardia o que no está en
ningún canal) y permite moverlo sin salir del panel: **🔌 Entrar** lo lleva al canal de quien pulsa **30 minutos**, **📍
Elegir** abre un formulario con canal de voz y duración (15, 30, 60 o 120 minutos, y **4 horas desde el nivel 12**, ventaja
#797), **+30 min** y **+2 h** se suman a lo que quede, y **🔌 Salir** lo saca; las respuestas y avisos llegan en privado. Se
mantienen las reglas de siempre: permisos `Connect` y `Speak`, canal lleno (salvo `MoveMembers`/Administrator), ACL/roles y
mantenimiento de `voz`, duración por nivel y una sola conexión por servidor. Si Discord lo echa, se olvida. No se sale a
mitad de un sonido, una lectura o una conversación con el Duende: espera a que acaben o lo avisa. Si al caducar queda
**gente** en el canal (los bots no cuentan), el bot se queda y vuelve a mirar cada minuto; sale cuando el canal se queda
vacío, y también sobrevive a que se borre el canal o lo expulsen (#651). Si el bot está **de guardia** (`/voz` → 🛡️
Guardia o `/duende` → 🛡️ Guardia), el panel no la sustituye, ni la renueva, ni la cierra: avisa de que está de guardia.

Cinco minutos antes de que caduque la estancia, si hay gente en el canal de voz, el bot avisa en el canal donde se pidió
con un botón **+2 h**; es un solo aviso por caducidad y no sale en modo guardia ni con el canal vacío (#650). El aviso y
los botones `conectar_*` de mensajes antiguos siguen funcionando.

**Los sonidos los sube y los borra un admin en `/paneladmin` → 🔊 Sonidos**: un formulario con el nombre (hasta 32 caracteres,
único en el servidor) y el archivo (mp3, ogg o wav, hasta 1 MB). Borrar es elegirlo en un menú. **✏️ Editar** permite
renombrar, cambiar el archivo, el **🔉 volumen** (25 a 200 %), la **🏷️ categoría** y los **👥 roles**. Además: **🌙 Horario**
(silencio de HH:MM a HH:MM en hora de Madrid, y un interruptor de apagado), **🔔 Eventos** (un sonido para «logro desbloqueado»
y otro para «apuesta ganada grande», desde 1.000 🪙, con un mínimo de minutos entre dos) y **📊 Más usados**. Los eventos solo
suenan si el bot está en un canal por `/voz`.

**🎲 Modo caos** (#754): en `/paneladmin` → 🔊 Sonidos, un botón (solo admin) lo enciende o lo apaga; por defecto está
apagado y no aparece en `/sonidos` ni en ⚙️ Opciones. Encendido, si el bot ya está en un canal de voz (`/voz` o
guardia) y hay al menos una persona, suelta un sonido al azar cada 5–15 minutos. Nunca entra al canal por esto, elige solo
sonidos sin roles restringidos, respeta el horario de silencio y los sonidos apagados, no suena encima de otro sonido y no
cuenta como uso ni gasta efecto, XP o premios. Si el bot sale del canal deja de sonar y vuelve cuando haya presencia otra
vez sin reactivar el ajuste; los temporizadores se rearman tras un reinicio con la presencia.


**🚪 Sonido de entrada** (#636): en `/sonidos` → ⚙️ Opciones → 🚪 Mi entrada, cada uno elige el suyo (o lo quita). Suena un
segundo después de entrar (o de moverse) al canal en el que **ya está el bot** (`/voz` o guardia); el bot no entra por
esto. Como mucho uno cada 5 minutos por persona, con el horario de silencio, los roles del sonido, y
sin contar para «Más usados». Migración 102.

**🚪 Sonido de salida** (#854): en `/sonidos` → ⚙️ Opciones → 🚪 Mi salida, cada uno elige el suyo (o lo quita). Suena en el
canal del bot cuando la persona se va del canal en el que **ya está el bot** (`/voz` o guardia), también al cambiarse a
otro canal; el bot no entra por esto y no suena al silenciarse ni ensordecerse. Discord no distingue una salida voluntaria
de una expulsión o una caída de red en el evento de voz, así que suena en cualquier salida de ese canal. Como mucho uno
cada 5 minutos por persona, con el horario de silencio, los roles del sonido, y sin contar para «Más usados». Migración
113 (`sonido_salida`).

**➕ Proponer un sonido** (#637): en `/sonidos` → ⚙️ Opciones → 📁 Proponer archivo, quien quiera sube uno (nombre y archivo, con los mismos
límites; 3 pendientes por persona y 25 en el servidor). No sale en el panel hasta que un admin lo aprueba en
`/paneladmin` → 🔊 Sonidos → 📥 Propuestas, donde puede 👂 escucharlo (se adjunta el archivo, sin sonar en ningún canal),
✅ aprobarlo o ❌ rechazarlo. Quien lo propuso recibe el resultado por DM. Migración 103.

Reproducir necesita `ffmpeg` en el servidor (ya viene en la imagen de Docker). `SONIDOS_DIR` (opcional) cambia la carpeta
donde se guardan; por defecto, `data/sonidos`. Migraciones 037 (`sonidos`) y 060 (categoría, volumen, usos, `sonido_roles`,
`sonidos_eventos`). Tests: `tests/sonidos.test.js`, `tests/presencia.test.js`, `tests/adminSonidos.test.js`,
`tests/sonidosAvanzados.test.js`, `tests/sonidosEfectos.test.js`, `tests/sonidoCaos.test.js` y
`tests/panelSonidos*.test.js`.

## 15. Configuración (.env)

### Obligatorias

| Variable | Para qué |
|---|---|
| `TOKEN`, `CLIENT_ID`, `GUILD_ID` | Conexión a Discord y registro de comandos |
| `GOOGLE_API_KEY` | Gemini (Duende, `/imagen`, TTS) |
| `ODDS_API_KEY` | Apuestas deportivas y quinielas |

### Integraciones (opcionales)

| Variable | Para qué |
|---|---|
| `TAUTULLI_URL`, `TAUTULLI_API_KEY` | Plex (también configurable en el panel) |
| `SEERR_URL`, `SEERR_API_KEY` | Seerr (también configurable en el panel) |
| `SONIDOS_DIR` | `data/sonidos` | Carpeta donde se guardan los sonidos de `/sonidos` |
| `ODDS_DIRECTO` | `0` | `1` activa las apuestas en directo (#12): cuotas refrescadas cada 10 min mientras se juega. Gasta créditos de la Odds API |
| `DUENDE_RECUERDOS_AUTO` | `1` | Recuerdos automáticos del Duende (#15): `0` lo apaga |
| `DUENDE_RECUERDOS_MAX_DIA` | 40 | Llamadas a la IA por día y servidor para detectar recuerdos |
| `TMDB_API_KEY` | Clave de TMDB (opcional): de cada película de Plex, sus países de producción, para los trofeos por país (🌍) |
| `GIPHY_API_KEY` | GIFs del Duende |
| `ESTADOS` | Lista separada por comas de estados del bot |

### Ajustes del Duende y la IA

| Variable | Por defecto | Qué controla |
|---|---|---|
| `GEMINI_MODEL` | `gemini-2.5-flash-lite` | Modelo del Duende |
| `GEMINI_FALLBACK_MODELS` | `gemini-2.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash-lite` | Modelos de respaldo del Duende: si al arrancar el del servidor no existe o no usa herramientas, se pasa solo al primero que funcione (antes se prueba el de `GEMINI_MODEL`) |
| `GEMINI_TIMEOUT_MS` | 20000 | Timeout de cada llamada (cancela la petición) |
| `DUENDE_MAX_TOKENS` / `DUENDE_MAX_TOKENS_FALLBACK` | 1024 / 512 | Longitud máxima de respuesta |
| `DUENDE_HISTORY_LIMIT` | 20 | Mensajes de contexto por canal |
| `DUENDE_DAILY_LIMIT` | 50 | Respuestas al día (0 = sin límite) |
| `DUENDE_DAILY_LIMIT_USER` | 15 | Respuestas al día por persona (0 = sin límite); solo cuentan las que el Duende contesta porque le hablan o se lo piden |
| `IMAGE_GEN_DAILY_LIMIT` | 10 | Imágenes al día por persona (0 = sin límite) |
| `IMAGE_GEN_DAILY_LIMIT_GLOBAL` | 15 | Imágenes al día de todo el bot, todas las personas juntas (0 = sin límite) |
| `GEMINI_MAX_LLAMADAS_DIA` | 300 | Llamadas de texto a Gemini al día de todo el bot: chat, tareas de fondo y comprobación al arrancar (0 = sin límite). Sobrevive a los reinicios; las que fallan no cuentan, los timeouts sí |
| `DUENDE_RECUERDOS_CADUCA_DIAS` | 7 | Días antes de que caduque una propuesta de recuerdo |
| `DUENDE_ESPONTANEO_ENFRIAMIENTO_H` | 24 | Horas antes de dirigir otro mensaje espontáneo a la misma persona |
| `DUENDE_TEXT_REPLY_PROB` | 0.1 | Probabilidad de responder sin que le hablen |
| `DUENDE_ACTIVE_TEXT_REPLY_PROB` / `DUENDE_ACTIVE_WINDOW_MS` | 0.3 / 180000 | Conversación activa por persona en el canal |
| `DUENDE_INTERVENE_PROB` | 0.5 | Probabilidad de meterse cuando hablan entre ellos |
| `DUENDE_GIF_PROB` | 0.08 | Probabilidad de GIF |
| `DUENDE_VOICE_REPLY_PROB` | 0.1 | Probabilidad de responder por voz |
| `DUENDE_VOICE_IDLE_DISCONNECT_MS` | 300000 | Tiempo en voz tras la última respuesta |
| `TTS_PROVIDER` | `auto` | `auto`: Edge TTS (gratis) y, si falla, Gemini TTS (gasta saldo). `edge`: solo Edge. `gemini`: solo Gemini |
| `EDGE_TTS_VOICE` | `es-ES-AlvaroNeural` | Voz de Edge cuando la pedida no tiene equivalente (también se acepta cualquier `xx-XX-…Neural` en `DUENDE_TTS_VOICE`) |
| `EDGE_TTS_TIMEOUT_MS` | 20000 | Tiempo máximo para que Edge devuelva el audio |
| `DUENDE_TTS_VOICE` | `Charon` | Voz por defecto de `/voz` y del Duende si no se ha elegido una en 🔊 Voz (nombre de Gemini o de Edge) |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-lite-tts` (respaldo `gemini-3.8-flash-tts`) | Modelo de TTS. Los 3.x van por la Interactions API; los 2.x, por `generateContent` |
| `GEMINI_TTS_FALLBACK_MODELS` | `gemini-3.8-flash-lite-tts` | Modelos que se prueban si el primero falla (siempre se prueba también el de por defecto) |
| `GEMINI_TTS_STYLE` | (vacío) | Tono para los modelos 3.x ("natural, en español de España"...) |
| `GEMINI_TTS_TIMEOUT_MS`, `GEMINI_TTS_TOTAL_TIMEOUT_MS` | `20000`, `45000` | Por petición, y en total con reintentos y respaldos |
| `DUENDE_TEMPERATURE` | 0.7 | Creatividad (también en el panel) |
| `DUENDE_PROMPT_MSG_MAX_CHARS` | 280 | Recorte de cada mensaje del historial |
| `DUENDE_LOG_FULL_PROMPT` | 0 | `1` = guarda el prompt completo en el log |
| `DUENDE_ESPONTANEO_PROB` | 0.15 | Probabilidad de mensaje espontáneo por hora (11:00-23:00); canal y activado en el panel |
| `DUENDE_ESPONTANEO_QUIET_MS` | 7200000 (2h) | Tiempo sin mensajes de verdad en el canal para considerarlo "parado" |
| `IMAGE_GEN_MODEL`, `IMAGE_GEN_TIMEOUT_MS`, `IMAGE_GEN_MAX_RETRIES`, `IMAGE_GEN_RETRY_BASE_MS`, `IMAGE_GEN_COOLDOWN_MS` | `gemini-3.1-flash-lite-image` | `/imagen` |
| `OPENCODE_FONDO` | 0 | `1` = las tareas de fondo (trofeos, espontáneos, recuerdos y `/trabajar`) usan OpenCode Go; si falla, vuelven a Gemini |
| `OPENCODE_API_KEY` | (vacío) | Clave de OpenCode (Go o Console) para las tareas de fondo |
| `OPENCODE_BASE_URL` | `https://opencode.ai/inference/go` | Base de OpenCode; con Console, `https://opencode.ai/inference` |
| `OPENCODE_MODEL` | `hy4-flash` | Modelo de las tareas de fondo |
| `OPENCODE_TIMEOUT_MS` | 15000 | Timeout de cada llamada de fondo; si se pasa, la tarea va a Gemini |
| `OPENCODE_SESSION` | `el-duende-fondo` | Cabecera `x-opencode-session` (obligatoria en Go) |
| `OPENCODE_CHAT` | 0 | `1` = el chat (con herramientas), `/resumen` y el resumen de la conversación en directo van por OpenCode; si falla antes de usar una herramienta, responde Gemini |
| `OPENCODE_CHAT_MODEL` | (el de `OPENCODE_MODEL`) | Modelo de OpenCode para el chat |
| `OPENCODE_REASONING` | `none` | `reasoning_effort` que se manda a OpenCode; vacío = no se manda |
| `OPENCODE_MAX_RONDAS` | 2 | Vueltas con herramientas en OpenCode antes de obligar a contestar |
| `OPENCODE_EMBEDDINGS` | 0 | `1` = los vectores de las notas del Duende se calculan con OpenCode (caché aparte de los de Gemini) |
| `OPENCODE_EMBEDDING_MODEL` | `text-embedding-3-small` | Modelo de embeddings de OpenCode |

### Voz (STT)

| Variable | Por defecto | Qué controla |
|---|---|---|
| `STT_ENABLED` | 1 | `0` = no arrancar Vosk en Docker |
| `LOCAL_STT_URL` | `http://127.0.0.1:5001/transcribe` | Servidor Vosk |
| `VOSK_MODEL_PATH` | modelo español pequeño | Modelo |
| `STT_LISTEN_TIMEOUT_MS`, `STT_ONLY_USER_ID`, `STT_FIXED_USER_ID` | | Ajustes de la conversación por turnos (💬 Conversación de `/voz`; el detalle de STT sale con `LOG_LEVEL=debug`; `STT_VERBBOSE` ya no se usa) |

### Voz en directo (Gemini Live, 💬 Conversación del panel `/voz`)

| Variable | Por defecto | Qué controla |
|---|---|---|
| `DUENDE_LIVE_MODEL` | `gemini-3.8-live` | Modelo de audio bidireccional en tiempo real (no confundir con `GEMINI_TTS_MODEL`, que es por lotes). Si no está `desactivado` (o `0`/`off`), el botón 💬 Conversación usa la conversación en directo en lugar de la gratis por turnos; con `desactivado` usa siempre la gratis y no se gasta saldo de Gemini Live |
| `DUENDE_LIVE_VOICE` | `DUENDE_TTS_VOICE` o `Charon` | Voz de la conversación en directo |
| `DUENDE_LIVE_IDLE_DISCONNECT_MS` | 300000 (5 min) | Corta la conversación tras este tiempo sin que nadie hable — se cobra mientras la conexión esté abierta, no solo al hablar |
| `DUENDE_LIVE_MAX_DURATION_MS` | 1800000 (30 min) | Tope duro de duración, haya actividad o no |

### Otros

| Variable | Por defecto | Qué controla |
|---|---|---|
| `MIN_BET_AMOUNT` / `MAX_BET_AMOUNT` | 10 / 1000 | Límites de apuestas deportivas y quiniela |
| `BACKUP_KEEP` / `BACKUP_DIR` | 7 / `data/backups/` | Copias diarias de la BD que se conservan y dónde |
| `QUINIELA_LOCK_MINUTES` | 15 | Bloqueo de la quiniela antes del primer partido |
| `ODDS_CACHE_MINUTES` | 30 | Cuánto se reutilizan las cuotas de la Odds API antes de volver a pedirlas (cada mercado de cada petición gasta 1 crédito de 500 al mes) |
| `ODDS_MERCADOS` | `h2h,totals,spreads` | Mercados que se piden a la Odds API: 1X2, goles y hándicap. Con `h2h` solo, cada actualización cuesta 1 crédito en vez de 3 |
| `ODDS_MERCADOS_EXTRA` | vacío (apagado) | `btts,double_chance` activa ambos marcan y doble oportunidad (#532). Se piden partido a partido: 1 crédito por mercado y partido |
| `ODDS_EXTRA_HORAS` / `ODDS_EXTRA_MAX` / `ODDS_EXTRA_MINUTOS` | `48` / `10` / `360` | Ventana de partidos, tope de partidos por actualización y cada cuánto se repite la consulta de un mismo partido |
| `ODDS_CREDITOS_AVISO` | 50 | Por debajo de estos créditos de la Odds API se avisa por DM a los admins |
| `BLOQUEO_UMBRAL_MS` | 500 | Si el event loop se queda parado más de esto en un minuto, sale un aviso en `warn-log.txt` (y el último valor en 🩺 Sistema → ⏱️ Latencias). Sirve para cazar los «Unknown interaction» por bloqueos |
| `LOG_LEVEL` | info | Nivel mínimo en los ficheros: `debug`, `info`, `warn` o `error`. También se cambia en caliente en `/paneladmin` → 🩺 Sistema |
| `LOG_CONSOLE_LEVEL` | warn | Nivel mínimo que sale por consola (`docker logs`); `off` para nada |
| `LOG_MAX_BYTES` / `LOG_MAX_FILES` | 5 MB / 5 | Rotación de logs |
| `LOG_PRETTY` | apagado | `1` = salida de consola con formato para leer |
| `LOG_MAX_ENTRY_CHARS` | 8000 | Tamaño máximo de una entrada (se recorta) |
| `DB_PATH`, `DATA_DIR`, `LOG_DIR` | `data/banco.db`, `data/`, `logs/` | Rutas (los tests las cambian) |
| `ROBAR_COOLDOWN_SEC`, `ROBAR_MIN_VICTIMA`, `ROBAR_PROB_EXITO` | 7200, 150, 0.65 | `/robar`: espera, dinero mínimo de la víctima y probabilidad |
| `ROBAR_BASE_MIN` / `ROBAR_BASE_MAX` / `ROBAR_BONUS_NIVEL` | 50 / 150 / 2 | `/robar`: botín base y extra por nivel |
| `ROBAR_MULTA_MIN` / `ROBAR_MULTA_MAX` | 30 / 80 | `/robar`: multa si sale mal |
| `DUENDE_VOICE_PLAYBACK_MAX_MS` | 120000 | Tope de una respuesta hablada del Duende; la conversación por turnos corta tras 5 min sin hablar y a los 30 min como máximo (fijo, sin variable) |
| `DUENDE_EMBEDDING_MODEL` | `gemini-embedding-001` | Vectores de las notas cuando no van por OpenCode |
| `XP_SLOWED_USER_ID`, `XP_SLOWED_USER_COST_MULTIPLIER` | | Obsoletas: solo siembran el multiplicador de un usuario la primera vez |

---

## 16. Datos, logs y despliegue

| Ruta | Contenido |
|---|---|
| `data/banco.db` | Base de datos SQLite (WAL): economía, XP, logros, casino, apuestas, cripto, ajustes, auditoría, apodos, personalidades y perfiles del Duende |
| `data/backups/` | Copia diaria de la BD a las 04:30 (`banco-AAAA-MM-DD.db`, se guardan 7). A mano: `npm run db:backup` |
| `data/backups/tablas-antiguas-*.json` | Contenido de las tablas antiguas que borró la migración 007 (juego de roles, prototipo del pase de batalla) |
| `data/duende-history.json` | Historial reciente de conversación por canal |
| `data/duende-personalities.json`, `data/duende-config.json` | Ya no se usan: personalidades, perfiles y personalidad por canal están en la BD. Si existen al arrancar se importan una vez y se renombran a `.importado` |
| `data/duende-apodos.seed.json` | Opcional: apodos a importar una vez (luego se renombra a `.importado`); ver `docs/DEPLOY.md` |
| `logs/app-log.txt` | Log completo en orden cronológico (desde `LOG_LEVEL` hacia arriba) |
| `logs/warn-log.txt`, `logs/error-log.txt` | Solo avisos / solo errores. Todos rotan a `.1.txt`, `.2.txt`... |

**Qué queda registrado**: cada comando (con subcomando y opciones), botón, menú y formulario, con quién,
dónde, cuánto tardó y el error con traza si falló; cada respuesta del Duende; los movimientos de dinero
(apuestas, premios, compras, transferencias, cripto, recompensas de logros, reembolsos); las acciones de
administración (también en la auditoría); las llamadas a Gemini, Tautulli y Seerr que fallan; las tareas
programadas que fallan o tardan; y el estado de la conexión con Discord (caídas, reconexiones, rate limits).
Las claves de API y el token se ocultan automáticamente. Cada línea: `fecha NIVEL [Módulo] mensaje`.

**Despliegue**: Docker en el servidor `elements` (OMV/Portainer), stack en `/compose/duende-bot` con `data/` y
`logs/` montados como volúmenes. El contenedor registra los comandos, arranca Vosk y el bot; se para
limpiamente con `docker stop`. Ver `docs/DEPLOY.md`.

**Esquema de la BD**: lo crean y actualizan las migraciones de `src/core/migrations/` al arrancar (quedan
registradas en la tabla `schema_migrations`). Los usuarios se dan de alta solos en la tabla `usuarios` al
crearles cuenta, historial, inventario o partidas.

**Tests**: `npm test` (Jest) usa una BD en memoria y carpetas temporales; nunca toca los datos reales.
`npm run check` pasa además el lint y el formato con Bun (`bun lint` / `bun fmt`, que leen `eslint.config.js` y
`.prettierrc.json`).

**Comprobar Plex contra el Tautulli de verdad**: `npm run plex:check` (`scripts/plex-check.js`, solo lee y no toca
la BD). Coge la URL y la clave de Tautulli de la BD (`--bd ruta`, por defecto `data/banco.db`; con varios servidores,
`--guild <id>`) o de `TAUTULLI_URL`/`TAUTULLI_API_KEY`, y comprueba cada supuesto de los logros de Plex: conexión,
bibliotecas y cuáles son anime, que la lista de películas pagina, los idiomas de las últimas reproducciones
(`--muestra 40`) y los nombres que no se reconocen, la ficha de una serie (temporadas, episodios y fecha de llegada)
y las horas del historial contra las de Tautulli. ✓ / ⚠ / ✗ por paso; sale con 1 si algo falla. Dentro del
contenedor: `docker exec -it duende-bot npm run plex:check`.

**Estructura del código**: ver el [README](../README.md) (carpetas, convenciones y cómo añadir un comando).

---

## 17. Referencia rápida de comandos

| Comando | Sección |
|---|---|
| `/autoroles` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/avisar` | [Administración](#12-administración) |
| `/ayuda` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/bola8` | [IA y multimedia](#3-ia-y-multimedia) |
| `/calendario` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/cripto` | [Cripto](#10-criptomonedas) |
| `/recordar` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/encuesta` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/prestamo` | [Economía](#7-economía-banco-tienda-e-inventario) |
| `/subastas` | [Economía](#7-economía-banco-tienda-e-inventario) |
| `/loteria` | [Economía](#7-economía-banco-tienda-e-inventario) |
| `/elecciones` | [Utilidades](#️-elecciones-a-la-presidencia) |
| `/presidente` | [Utilidades](#️-elecciones-a-la-presidencia) |
| `/duende` | [El Duende](#2-el-duende-ia-conversacional) |
| `/imagen` | [IA y multimedia](#3-ia-y-multimedia) |
| `/imagenes` | [IA y multimedia](#3-ia-y-multimedia) |
| `/resumen` | [IA y multimedia](#3-ia-y-multimedia) |
| `/casino` | [Casino](#8-casino) · [Apuestas](#9-apuestas-deportivas-y-quinielas) · [Retos](#retos-entre-jugadores) |
| `/javier` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/mensaje` 🔒 | [Administración](#12-administración) |
| `/paneladmin` 🔒 | [Administración](#12-administración) |
| `/perfil` | [Perfil](#6-perfil) |
| Menú contextual «Ver perfil» | [Perfil](#6-perfil) |
| `/ping` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/plex` | [Plex y Seerr](#11-plex-y-seerr) |
| `/robar` | [Economía](#7-economía-banco-tienda-e-inventario) |
| `/sonidos` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/sorteos` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/sugerencia` | [Utilidades](#14-utilidades-y-comandos-varios) |
| `/tienda` | [Economía](#7-economía-banco-tienda-e-inventario) |
| `/trabajar` | [Economía](#7-economía-banco-tienda-e-inventario) |
| `/voz` | [IA y multimedia](#3-ia-y-multimedia) |
