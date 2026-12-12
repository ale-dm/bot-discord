# Errores conocidos

Fallos concretos encontrados en las revisiones que **aún no están corregidos**, normalmente porque hace
falta decidir cómo debe funcionar. Los ya corregidos están en el [CHANGELOG](../CHANGELOG.md) (sección
"Errores corregidos" de cada revisión). La deuda técnica está en [DEUDA_TECNICA.md](DEUDA_TECNICA.md).

Al corregir uno: borrarlo de aquí y apuntarlo en el CHANGELOG.

**Gravedad:** 🔴 pierde dinero o datos · 🟠 comportamiento incorrecto · 🟢 detalle.

Los encontrados en el [análisis de paneles](diseno/reorganizacion-paneles.md) del 2026-09-25 están corregidos o
descartados (ver el CHANGELOG). Los dos de abajo salieron en la revisión de la migración a OpenCode del 2026-12-12.

| ID | Error | Área | Gravedad | Falta |
|---|---|---|---|---|
| E-16 | `/ayuda` sigue listando `/ia` (`src/commands/general/ayuda.js:18`), un comando que ya no existe. También lo nombran `.env.example` (l.11) y la alerta de cuota (`src/services/geminiClient.js:68`) | Ayuda | 🟢 | Quitar la línea de `/ayuda`; `.env.example` y la alerta se corrigen en la F1 de la [migración](MIGRACION_OPENCODE.md) |
| E-17 | `scripts/voz-test.js` imprime `undefined` como modelo (l.78: `tts.GEMINI_TTS_MODEL` no se exporta) y, si el audio no es un WAV válido, sigue y falla al leer `info.segundos` con `info` null (l.90 y l.94) | Scripts / voz | 🟢 | Se corrige en la F3 de la [migración](MIGRACION_OPENCODE.md) |
