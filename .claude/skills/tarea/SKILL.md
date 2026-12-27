---
name: tarea
description: Lleva una tarea de El Duende de principio a fin como orquestador (encargo al programador, revisión, merge y resumen). Solo para Claude. Cárgala cuando el usuario escriba /tarea, dé un número de issue para hacer («haz la #852»), pida un cambio del bot o pregunte qué toca ahora. No la cargues si eres el programador, ni para varias issues seguidas (paquete), releases (release) o preguntas que no cambian nada.
argument-hint: "[nº de issue o descripción; vacío = qué toca ahora]"
---

Aplica «Si eres Claude» de `AGENTS.md`; aquí va el orden y la plantilla. Pedir la tarea autoriza la rama, la PR a `developer` y su merge con el CI en verde. No autoriza releases ni despliegues.

## 0. Sin número ni descripción

Lee la sección 2 de `docs/SIGUIENTES_PASOS.md` y `gh issue list --state open --json number,title,labels`. Lo que ya esté cerrado no cuenta: quítalo del plan en la siguiente PR. Propón hasta tres tareas, por prioridad, con una línea cada una y tu recomendación. No encargues nada hasta que elija.

## 1. Entender

- Empieza con una línea: «Lo preparo y se lo encargo al `programador`». Tú no editas ficheros del proyecto, ni aunque el cambio sea pequeño.
- Con número: `gh issue view <n> --comments`. Si está cerrada o ya hay una PR suya (`gh pr list --search <n>`), dilo y para.
- Pregunta solo si una decisión abierta cambia el resultado (dinero, datos, permisos, lo que ve la gente), todo en un mensaje. En lo demás, elige y dilo en el encargo.
- Si son varias cosas independientes, una PR por cada una. Si no cabe en una PR, para y usa la skill `planear`.

## 2. Encargar

Con `delegate_task` y el `target` de `AGENTS.md`. Plantilla (quita lo que no aplique):

```
Objetivo: <qué debe pasar, visto por el usuario>. Issue #<n>.
Contexto: <decisiones tomadas y ficheros o área donde empezar>
Skills: <las del tema según AGENTS.md>, estandar-tests, docs-proyecto, git-pr
Hecho cuando:
- <criterio comprobable>
- Casos, los que toquen: pulsarlo dos veces seguidas · otra persona o sin permiso · datos a medias o de antes del cambio · Discord o la API de fuera no responde
- Hay un test del caso que podría romperlo y `npm run check` pasa
Muestras: <si cambia algo que se ve en Discord> genera las imágenes como dice panel-discord («Muestras») y di dónde están
No toques: <límites>
Plan: si #<n> sale en docs/SIGUIENTES_PASOS.md, quítala de ahí en esta misma PR y pon al día lo que cambie
Entrega: rama desde developer al día y PR a developer con «Closes #<n>». Espera al CI. No mergees.
```

Dile al usuario en una línea qué has encargado y espera el aviso de T3.

## 3. Revisar y mergear

1. Lee el diff como dice `AGENTS.md` y compáralo con «Hecho cuando». Si falla algo, una ronda de correcciones al mismo hilo, con la lista completa.
2. **Si cambia algo que se ve en Discord, enséñalo antes de mergear** (siempre, sin que te lo pidan): abre las imágenes que ha generado el `programador` y ponlas en el hilo (`html_preview` y `html_render`), junto a la muestra de la issue si la tiene, y di en qué se diferencian. Si algo no se parece o se ve mal, va en la ronda de correcciones. No esperes respuesta para mergear, salvo que la issue pida visto bueno o la duda sea de gusto.
3. **Para y pregunta antes de mergear** si borra o cambia datos de producción, añade una variable de entorno obligatoria o se sale de lo pedido.
4. Con el check `test` en verde y la PR `CLEAN`: squash, cierra la issue a mano con el enlace a la PR, borra la rama remota y deja el repo en `developer` al día.
5. **Limpia lo tuyo**: con la PR en `MERGED`, `git worktree remove <ruta>` si el encargo usó copia de trabajo y `git branch -D` de sus dos ramas locales, la de la PR y la `t3/…` que crea T3. Si la copia tiene cambios sin guardar, no la fuerces: dilo. No toques ramas ni copias de otras tareas.

## 4. Resumen al usuario

Breve, para decidir sin abrir la PR: qué cambia para la gente, las imágenes de cómo ha quedado si se ve, PR, qué probar en Discord paso a paso, qué ha quedado sin comprobar y la siguiente tarea recomendada, en un hilo nuevo.
