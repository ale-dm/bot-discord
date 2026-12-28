# `/casino`: un solo comando de juegos, con aspecto nuevo

Épica [#1004](https://github.com/ale-dm/bot-discord/issues/1004), decidida el 2026-12-27. Las tareas, su orden y su
estado viven en la épica; aquí solo queda el porqué y lo que hay que saber antes de tocar código.

## Contexto

Lo de jugar está repartido en cinco comandos (`/juegos`, `/bingo`, `/poker`, `/carreras` y `/torneo`) y `/juegos` son
embeds clásicos: texto amontonado y varias filas de botones. Se quieren los menos comandos posibles y un aspecto nuevo.

## Opciones

Comandos:

- `/casino` solo para lo que se juega contra la casa y el resto en `/juegos`, o en `/apuestas` y `/retos`.
- Un solo comando para todo.

Aspecto:

- **Panel V2 solo con texto**: lo más barato, cambia poco.
- **Panel V2 con emojis propios** para cartas y símbolos: no dibuja nada al jugar, pero las cartas se ven pequeñas.
- **Panel V2 con la mesa dibujada**: lo más vistoso; genera y sube una imagen en cada jugada.

## Decisión

Un solo comando, `/casino`, con la mesa dibujada.

| Pestaña | Qué lleva |
|---|---|
| 🎰 Juegos | tragaperras, blackjack, ruleta, adivinar, piedra-papel-tijera, rasca |
| 🃏 Salas | bingo, póker, carreras, torneo |
| ⚽ Apuestas | partidos y quiniela |
| ⚔️ Retos | retos entre personas |
| 📋 Lo mío | jugadas y estadísticas |

- Cada sala conserva sus permisos por canal y rol.
- `/casino` es público en el canal; desde `/perfil` → Juegos se abre en privado.
- Llevan imagen las partidas y la cabecera de la portada. Lo demás es texto ordenado.
- Ruleta: un GIF por número preparado de antemano (por probar). Tragaperras: imagen girando y después el resultado.
- Portada con el saldo y un «Jugar» por juego, un color por juego y frases fijas del Duende, sin IA.
- Las salas también se dibujan en esta versión (#1018 y #1019), después del resto. `/loteria` sigue aparte.

## Consecuencias

- Las reglas de permisos van por nombre de comando (`command_acl`): las de `juegos` hay que migrarlas a `casino`
  (#1015). Las de las salas siguen valiendo, porque el panel admite el nombre escrito a mano (#1016).
- Un mensaje V2 **no puede volver** a embed ni a `content`, y las pestañas comparten mensaje: #1005 pasa todo a V2 con
  el contenido actual y las demás tareas rediseñan por partes. Así cada PR va a `developer` y lo deja funcionando.
- V2 admite 40 componentes y 4.000 caracteres por mensaje, menos texto que un embed.
- No se publica release hasta cerrar la épica; mientras, un arreglo urgente saldría como hotfix desde `main`.
- Medido el 2026-12-27 en la máquina de producción: dibujar una mesa de 700×420 tarda 20-30 ms (unos 100 KB); enviarla
  tardó 0,9 s y cambiarla 0,6 s (una sola medida). Dibujar con `renderAsync` para no frenar el event loop (#881).
- Sin probar: el peso del GIF de la ruleta y cómo se ve en móvil.

## Muestras

En [`casino/`](casino/), en PNG y, las escenas, también en SVG: son la referencia de colores, proporciones y disposición,
con datos inventados. Las capturas `texto-*.png` imitan los marcos y botones de Discord. Las issues enlazan la suya.

- El blackjack es la única enviada a Discord; el resto no se ha visto allí todavía.
- El bingo dibuja el cartón para la vista privada; el mensaje público solo lleva bolas y bote. Como hoy se edita cada
  3 segundos, no se sube una imagen por bola.

## Siguiente paso

#1015. Antes de publicar hace falta un bot de pruebas (#1013): el de producción no atiende los botones del diseño nuevo.
