---
name: idea
description: Convierte una frase en una issue de funcionalidad bien escrita, con etiquetas y sin duplicados, o busca ideas nuevas y las propone. Solo para Claude. Cárgala cuando el usuario escriba /idea o pida apuntar una idea o mejora para más adelante, o que le busques ideas. No la cargues si quiere hacerla ya (tarea) ni para fallos (fallo).
argument-hint: "<la idea en una frase, o «busca ideas de…»>"
---

Escribir `/idea` autoriza a crear la issue; no a programarla.

**Si pide que las busques tú** («dame ideas», «qué mejorarías»), no crees nada todavía: mira `docs/FUNCIONALIDADES.md` (busca la sección, no lo leas entero) y las issues abiertas y cerradas, y las aplicaciones parecidas que nombre. Propón hasta diez que no estén ya apuntadas ni descartadas, por secciones, en una línea cada una, con esfuerzo (S, M o L) y tu recomendación marcada. Con las que elija, o si ya ha dicho que las crees, sigue los pasos para cada una.

1. **¿Existe?** `gh issue list --state all --search "<palabras>"` y busca en `docs/FUNCIONALIDADES.md`. Si ya hay una parecida o el bot ya lo hace, enséñala y pregunta si se amplía; no la dupliques.
2. **Entiéndela**: mira como mucho 2 ficheros para saber dónde encaja. Si puede significar dos cosas muy distintas, pregunta una vez. Las demás dudas van a «Decisiones abiertas», cada una con tu propuesta.
3. **Escríbela** con las secciones de `.github/ISSUE_TEMPLATE/feature-idea.md`: corta, y con criterios que se puedan comprobar. No inventes detalles técnicos: si no lo has mirado, no lo pongas. Título: `Área: qué permite`.
4. **Etiquetas**: `feature-idea`, un `esfuerzo-*`, una `P*` (`P3` si no se sabe) y el área, solo de las que ya existen (`gh label list`).
5. **Si es grande** (`esfuerzo-L`), propón partirla en varias antes de crearlas.
6. **Responde** con el enlace, un resumen corto y las decisiones abiertas. Para hacerla: `/tarea <n>`.
