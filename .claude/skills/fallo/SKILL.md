---
name: fallo
description: Investiga un fallo del bot en producción (registros y código), explica la causa y prepara el arreglo. Solo para Claude. Cárgala cuando el usuario escriba /fallo o cuente que algo del bot no funciona, va lento o hace algo raro. No la cargues para fallos de tests o del CI ni para ideas nuevas (idea).
argument-hint: "<qué falla y, si se sabe, cuándo>"
---

Investigar es solo lectura: no reinicies el bot, no toques la base de datos y no cambies código.

## 1. Datos

- Qué se hizo, qué pasó, qué se esperaba y a qué hora. Pregunta solo lo que te impida empezar.
- ¿Ya se conoce? `gh issue list --state all --search "<palabras>"` y `docs/planificacion/ERRORES.md`.
- Versión en marcha: `docker exec duende-bot node -p "require('./package.json').version"`. Puede estar ya arreglado en `developer`.

## 2. Registros

`docker logs --since <hora> --until <hora> duende-bot 2>&1 | grep -E 'ERROR|WARN|<módulo>' | tail -50`. Acota siempre: hay miles de líneas. Las horas de los registros son UTC; las del usuario, de Madrid. En producción la consola saca desde `info`: si el filtro no da nada, repite sin `ERROR|WARN`, acotando por módulo y hora. No encontrar nada no prueba que no pasara. No copies en la issue tokens, mensajes privados ni nombres.

## 3. Causa

Sigue el recorrido en el código (2 o 3 ficheros). Si hace falta más, encarga la búsqueda al `programador` en solo lectura. Separa lo **comprobado** (línea de registro o `fichero:línea`) de lo **probable**. Si no la encuentras, dilo y propón qué dato la aclararía.

## 4. Responder

Breve: qué pasa, por qué, a quién afecta, si hay pérdida de dinero o datos y cómo se arregla. Después pregunta si lo arreglas. Con el sí, crea la issue (etiqueta `bug`, área, esfuerzo y prioridad; secciones «Qué pasa», «Causa», «Cómo reproducirlo» y «Criterios de aceptación», con un test que falle antes del arreglo) y sigue con la skill `tarea`. Si solo quiere apuntarlo, crea la issue y para.
