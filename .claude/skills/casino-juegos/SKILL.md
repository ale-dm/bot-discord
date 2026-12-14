---
name: casino-juegos
description: Casino y retos de El Duende: blackjack, ruleta, tragaperras, adivinar, piedra-papel-tijera, rasca, doble o nada, límites y autoexclusión, retos entre jugadores y juegos de sala (bingo, póker, carreras y torneos). Cárgala siempre que la tarea toque src/juegos/casino/, src/juegos/retos/, src/systems/casino*, blackjackCobros.js, limitePerdidas.js, activeGames.js, retos/, bingo.js, poker/, carreras.js o torneos.js, o revise un cambio ahí. No la cargues para las apuestas deportivas (apuestas-liquidacion).
---

Las reglas van en `src/systems/casino/` (sin Discord); `src/juegos/casino/` pinta mensajes y botones.

## Reglas no negociables

1. **Apostar pasa por `casinoTransactions.descontarApuesta`**: comprueba autoexclusión, límite de pérdidas, mínimo y máximo, cooldown y cupo, y cobra. No cobres por otro camino.
2. **Doblar o separar** (misma jugada): `descontarExtra`.
3. **Terminar**: `procesarGanancia` (la cifra es el total, con la apuesta devuelta; si el juego respeta el RTP, pásala ya ajustada con `applyRtp`) o `procesarPerdida`. El seguro del blackjack, `procesarSeguro`.
4. **Partidas de varios pasos**: regístralas en `systems/activeGames.js` (`registrar`, `sumarApuesta`, `cerrar`) para devolver lo apostado si el bot se reinicia. A los 15 minutos sin tocar se dan por abandonadas.
5. **Doble clic**: una partida se paga una sola vez, y solo responde quien la abrió.
6. **Protecciones de la persona**: la autoexclusión no se levanta antes de tiempo (tampoco un admin). Bajar el límite de pérdidas vale al momento; subirlo o quitarlo tarda 24 h. No lo saltes.
7. **Doble o nada** lo ofrece `procesarGanancia`; una oferta sirve una vez y no se encadena.
8. **Retos**: el dinero queda retenido hasta resolverse; todo camino (cancelar, caducar, empate) lo devuelve o lo paga.
9. Un juego nuevo va en `NOMBRE_JUEGO` de `casinoLimites.js`, para sus topes propios. El dinero sigue `economia-dinero`: cárgala también.

## Juegos de sala

- **Entrada y bote**: se cobra al entrar o apostar; si la partida se cancela, no llega al mínimo o la corta un reinicio, se devuelve todo.
- **El resultado lo decide el servidor** y se fija antes de la animación; lo que pilló el bot apagado se resuelve al arrancar.
- **Póker**: el dinero solo entra al sentarse y sale al levantarse o al cerrar la mesa; dentro se juega con fichas y sin comisión.
- **Carreras**: cuota fija guardada con la apuesta. **Torneos**: uno a la vez por servidor, reparto 50/30/20, sin tocar los juegos (leen la tabla del casino).

## Tests

Carga `estandar-tests`. Azar controlado, saldo y filas de historial comprobados. Referencias: `tests/casinoTransactions.test.js`, `casinoPorJuego`, `casinoAutoexclusion`, `blackjack`, `rasca`, `pptMejorDeTres`.
