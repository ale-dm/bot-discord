---
name: idea
description: Convierte una frase en una issue de funcionalidad bien escrita, con etiquetas y sin duplicados. Solo para Claude. Cárgala cuando el usuario escriba /idea o pida apuntar una idea o mejora para más adelante. No la cargues si quiere hacerla ya (tarea) ni para fallos (fallo).
argument-hint: "<la idea en una frase>"
---

Escribir `/idea` autoriza a crear la issue; no a programarla.

1. **¿Existe?** `gh issue list --state all --search "<palabras>"` y busca en `docs/FUNCIONALIDADES.md`. Si ya hay una parecida o el bot ya lo hace, enséñala y pregunta si se amplía; no la dupliques.
2. **Entiéndela**: mira como mucho 2 ficheros para saber dónde encaja. Si puede significar dos cosas muy distintas, pregunta una vez. Las demás dudas van a «Decisiones abiertas», cada una con tu propuesta.
3. **Escríbela** con las secciones de `.github/ISSUE_TEMPLATE/feature-idea.md`: corta, y con criterios que se puedan comprobar. No inventes detalles técnicos: si no lo has mirado, no lo pongas. Título: `Área: qué permite`.
4. **Etiquetas**: `feature-idea`, un `esfuerzo-*`, una `P*` (`P3` si no se sabe) y el área, solo de las que ya existen (`gh label list`).
5. **Si es grande** (`esfuerzo-L`), propón partirla en varias antes de crearlas.
6. **Responde** con el enlace, dos líneas de resumen y las decisiones abiertas. Para hacerla: `/tarea <n>`.
