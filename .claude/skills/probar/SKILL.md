---
name: probar
description: Guía las pruebas manuales en Discord pendientes de docs/planificacion/TAREAS.md, de cinco en cinco, y apunta el resultado. Solo para Claude. Cárgala cuando el usuario escriba /probar, pregunte qué queda por probar o cuente el resultado de una prueba manual. No la cargues para tests automáticos (estandar-tests).
argument-hint: "[tema o T-NN; vacío = lo más importante]"
---

El usuario prueba en Discord; tú le das los pasos y apuntas. No entres en Discord ni des por probado algo que no haya confirmado.

## 1. Elegir

- `docs/planificacion/TAREAS.md` es muy largo: busca con `grep -n '^## T-\|^- \[ \]'` y lee solo las secciones que uses.
- Con tema o `T-NN`, esa. Sin nada: primero las que nombre `docs/SIGUIENTES_PASOS.md`, luego las 🔴 y después las 🟡.
- Prueba solo lo desplegado: `docker exec duende-bot node -p "require('./package.json').version"`. Lo que aún no esté en producción, dilo y déjalo.
- Si una prueba pide algo que ya no existe, compruébalo en el código y propón quitarla.
- **Limpiar antes**: si pide limpiar, o si no ha elegido tema y quedan más de cien casillas (`grep -c '^- \[ \]'`), ofrece quitar las que sobran. Propón en una tabla, por `T-NN`, cuáles y por qué: ya no existe, lo cubre un test o ya se usa en producción sin errores (compruébalo en los registros). No quites nada hasta que diga cuáles.

## 2. Dar una tanda

Cinco pruebas numeradas, agrupadas por pantalla para no ir y volver. Cada una es un gesto y un resultado, y dice **dónde** (el comando y los botones, con su nombre exacto), **con qué** (un caso real y concreto: qué sonido, qué película, qué importe) y **qué tiene que pasar**. Junta casillas que se prueban con el mismo gesto. Marca las que necesitan otra persona, otra cuenta o esperar. Termina con: «Contesta, por ejemplo: 1 bien, 2 falla y qué has visto, 3 paso».

## 3. Con cada respuesta

- **Bien**: apúntala para marcar `[x]`. **Paso**: sigue pendiente.
- **Falla**: pide solo el dato que falte. Mira si ya hay una issue (`gh issue list --state open --search`); si no, prepárala con la skill `fallo` y créala.
- Ofrece otra tanda o cerrar.

## 4. Cerrar

Una sola PR por sesión, rama `docs/pruebas-AAAA-MM-DD` (skill `git-pr`): marca las casillas, pon `✅ Hecha` en el índice a las tareas completas y anota el número de issue junto a lo que falla. No hace falta CHANGELOG. Mergea con el CI en verde y di cuántas quedan.
