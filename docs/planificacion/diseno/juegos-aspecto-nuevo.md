# `/juegos` con aspecto nuevo

Épica [#1004](https://github.com/ale-dm/bot-discord/issues/1004), decidida el 2026-12-27. Las tareas, su orden y su
estado viven en la épica; aquí solo queda el porqué y lo que hay que saber antes de tocar código.

## Contexto

Todo `/juegos` son embeds clásicos: texto amontonado y varias filas de botones. Se rehace entero, y entra en la próxima
versión.

## Opciones

- **Panel V2 solo con texto**: lo más barato, cambia poco.
- **Panel V2 con emojis propios** para cartas y símbolos: no dibuja nada al jugar, pero las cartas se ven pequeñas.
- **Panel V2 con la mesa dibujada**: lo más vistoso; genera y sube una imagen en cada jugada.

## Decisión

La tercera.

- Llevan imagen las partidas y la cabecera de la portada. Historial, ranking, apuestas, retos, mis jugadas y stats son
  texto ordenado.
- Ruleta: un GIF por número preparado de antemano (por probar). Tragaperras: imagen girando y después el resultado.
- La pestaña «🎲 Juegos» de `/perfil` abre un mensaje nuevo privado.
- Portada con el saldo y un «Jugar» por juego, un color por juego y frases fijas del Duende, sin IA.
- Bingo, póker, carreras y torneos quedan para una segunda tanda. Reglas, cobros, base de datos y DM no cambian.

## Consecuencias

- Un mensaje V2 **no puede volver** a embed ni a `content`. Casino, apuestas, retos, mis jugadas y stats comparten
  mensaje, así que la primera tarea (#1005) pasa todo a V2 con el contenido actual y las demás rediseñan por partes. Así
  cada PR va a `developer` y lo deja funcionando.
- V2 admite 40 componentes y 4.000 caracteres por mensaje, menos texto que un embed.
- No se publica release hasta cerrar la épica; mientras, un arreglo urgente saldría como hotfix desde `main`.
- Medido el 2026-12-27 en la máquina de producción: dibujar una mesa de 700×420 tarda 20-30 ms (unos 100 KB); enviarla
  tardó 0,9 s y cambiarla 0,6 s (una sola medida). Dibujar con `renderAsync` para no frenar el event loop (#881).
- Sin probar: el peso del GIF de la ruleta y cómo se ve en móvil.

## Siguiente paso

#1005. Antes de publicar hace falta un bot de pruebas (#1013): el de producción no atiende los botones del diseño nuevo.
