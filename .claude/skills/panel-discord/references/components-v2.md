# Components V2 (referencia de `src/panelSonidos/`)

El panel de `/sonidos` en `src/panelSonidos/` usa **Components V2** de Discord y es la referencia del proyecto (también
es la excepción a `src/paneles/`; ver `AGENTS.md`). Piezas: `v2.js` (ayudantes), `panel.js` (panel público),
`myinstants.js`, `opciones/comun.js`, `opciones/escuchar.js`, `opciones/favoritos.js` y `opciones/importar.js`.

## Payload V2

- Lleva **`flags: MessageFlags.IsComponentsV2`** (`FLAG_V2` en `v2.js`). Un mensaje V2 **no puede llevar `content` ni
  `embeds`**: todo el texto va en `TextDisplayBuilder` dentro de un `ContainerBuilder` (`contenedor(color, ...hijos)`), con
  `SeparatorBuilder`, `ActionRowBuilder`, `SectionBuilder` y `FileBuilder` como hijos admitidos.
- Para pantallas privadas que se envían o actualizan directamente:
  `flags: FLAG_V2 | MessageFlags.Ephemeral` (`privadoV2` en `v2.js`).
- Mantén `allowedMentions: { parse: [] }`, escapa markdown y quita menciones de los textos que vengan de usuarios
  (`escapeMarkdown`, `quitarMenciones`).

## Límites

- Máximo **40 componentes contando los anidados** (contenedor, textos, separadores, filas, botones/selects, ficheros…).
  El contador de los tests es `tests/helpers/limitesV2.js` (`contarLimites`), que recorre `components` y `accessory`
  recursivamente.
- Máximo 4.000 caracteres; el helper separa el texto de las etiquetas de botones y opciones
  (`caracteres` y `caracteresEtiquetas`) y los tests exigen ambos por debajo de 4.000.
- Se siguen respetando los límites de siempre: 5 botones por fila, 25 opciones por select, 100 caracteres por `customId`.

## `editReply` tras un `deferReply` efímero

- Si la respuesta se difiere con `await interaction.deferReply({ flags: MessageFlags.Ephemeral })`, el `editReply`
  posterior con Components V2 lleva **solo `flags: FLAG_V2`**, sin `MessageFlags.Ephemeral` (el efímero ya está en la
  respuesta diferida). Ejemplo: `opciones/favoritos.js` → `llevar` y `opciones/importar.js` → `traer`/`vistaPrevia`.
- En ese `editReply` los errores pueden ser texto normal; la pantalla V2 va con `flags: FLAG_V2` y sin `content` ni
  `embeds`.
- Si no se ha diferido, `interaction.update`/`reply` con pantalla V2 usa `FLAG_V2 | MessageFlags.Ephemeral` para lo
  privado (`pantallaPrivada` de `opciones/comun.js`).

## Adjuntos y ediciones

- Los ficheros se declaran con `FileBuilder().setURL("attachment://<archivo>")` dentro del contenedor y
  `files: [new AttachmentBuilder(datos, { name: archivo })]` en el payload.
- En **cada edición** pasa un `attachments: []` **nuevo** (no reutilices ni mutes el array anterior; discord.js lo muta al
  enviar ficheros). Así se quita el adjunto anterior si la pantalla nueva no lleva audio, o se sustituye si lleva otro:
  `escuchar.js` (`pantallaSelector`, `pantallaAudio`, `pantallaMensaje`), `favoritos.js`, `importar.js` y `menu.js`.
- El nombre del adjunto va saneado (sin acentos, solo ASCII y guiones) con `nombreAdjunto` de `opciones/comun.js`; el
  texto visible puede conservar tildes.
- Un aviso de una línea tras descartar o guardar una vista previa se pinta con `pantallaAviso` (contenedor V2) y
  `attachments: []` para limpiar el audio anterior, no con un mensaje de texto plano.

## Tests

- Referencias: `tests/panelSonidosPanel.test.js` (peor caso de 38 componentes y 4.000 caracteres),
  `tests/panelSonidosMyinstantsVista.test.js` (34), `tests/panelSonidosOpcionesVista.test.js` (27/25),
  `tests/panelSonidosOpcionesFavoritos.test.js` (27, `deferReply` efímero + `editReply` solo V2, `attachments` nueva),
  `tests/panelSonidosOpcionesEscuchar.test.js` (sustitución y limpieza de adjuntos) y `tests/helpers/limitesV2.js`.
