# CertiStudy: documentación funcional

Referencia rápida para futuras sesiones. Describe lo que el código hace hoy. Rutas relativas a `certistudy-src/`.

---

## 1. Resumen

- App web local para estudiar una certificación con **banco de preguntas propio** (JSON importado por el usuario).
- Frontend: React 19 + Tailwind 4 + Vite (`src/`). Backend: Node + Express 5 + SQLite (`better-sqlite3`, `server/`).
- El repositorio es una **plantilla**: cada copia carga el banco de una certificación distinta. No hay contenido de certificación embebido (salvo un ejemplo en el modal JSON, ver Observaciones).
- Todo corre en local; el progreso vive en `data/certistudy.db`.

---

## 2. Cómo se ejecuta y dónde están los datos

### Comandos (`package.json`)

| Comando | Qué hace |
|---|---|
| `npm run dev` | `node server/index.js`. Vite corre en modo middleware dentro de Express (recarga en caliente). |
| `npm run build` | `tsc -b && vite build`. Genera `dist/`. |
| `npm start` | `node server/index.js --prod`. Sirve `dist/` (requiere haber hecho `build` antes). |

### Puerto y variables de entorno (`server/index.js`)

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP. URL: `http://localhost:3000`. |
| `CERTISTUDY_DATA_DIR` | `../data` (relativo a `certistudy-src/`, o sea `D:\dp900\CertiStudyExe\data`) | Carpeta de `certistudy.db`. Se crea si no existe (`server/db.js`). |
| `CERTISTUDY_IMAGES_DIR` | `../imagenes` (o sea `D:\dp900\CertiStudyExe\imagenes`) | Imágenes; se sirven en `/imagenes`. |

- `rootDir` = carpeta padre de `server/` (`certistudy-src/`).
- Al arrancar imprime la ruta de la base y de las imágenes.
- Archivos de datos: `data/certistudy.db` (+ `-wal` y `-shm`, porque usa `journal_mode = WAL`). Foreign keys activadas.
- Esquema: `PRAGMA user_version = 5` (ver sección 12).

---

## 3. Pantallas y navegación

Estado global de sección: `activeSection` en `src/context/AppContext.tsx` (tipo `Section` en `src/types.ts`). Render en `src/App.tsx` (`Layout`).

### Secciones principales

| Sección | Qué muestra | Archivo |
|---|---|---|
| `DASHBOARD` | Dominio general, racha, objetivo del día, próximo paso recomendado, 4 botones de modo, "Áreas de estudio" por tipo. | `src/views/Dashboard.tsx` |
| `STUDY` | Si no hay sesión: texto "Elige un modo de estudio en el menú lateral". Si hay sesión en fase `question`: la pregunta actual y botones. Si fase `summary`: resumen. | `src/views/StudyView.tsx`, `src/views/SessionSummary.tsx` |
| `PROGRESS` | Tarjetas (Dominio, Practicadas, Aciertos, Errores), gráfica de precisión de los últimos 7 días con actividad, áreas de estudio, áreas para reforzar. | `src/views/ProgressView.tsx` |

`SessionSummary` no es una sección propia: se renderiza dentro de `STUDY` cuando `session.phase === "summary"`.

### Estado vacío (sin preguntas)

- Condición: `!bankLoading && !hasQuestions` (`hasQuestions` = `preguntas.length > 0`, incluye ocultas). `src/App.tsx`.
- Muestra `src/components/EmptyState.tsx`: título "No hay preguntas cargadas", botón "Importar preguntas" (llama `importFromDialog`).
- Mientras carga el banco (`bankLoading`) no muestra el estado vacío.
- Sin preguntas: no se muestran Sidebar ni BottomNav. El header y el modal de Configuración sí están disponibles.

### Header (`src/components/layout/Header.tsx`)

- Logo `/favicon.png`, título "CertiStudy" y, si hay certificación, " - {certificación}" (en gris).
- Botón "Configuración" (icono engranaje; texto oculto en pantallas pequeñas) → abre `ConfigModal`.

### Sidebar (`src/components/layout/Sidebar.tsx`)

Visible solo con `hasQuestions` y en pantallas `sm` o mayores (`hidden sm:flex`).

- **Nav**: Inicio (`DASHBOARD`); sección "Estudiar": Practicar, Repasar errores, Preguntas difíciles (subitems); Simulación; Mi progreso (`PROGRESS`).
- **Herramientas**: input "Ir a pregunta #...", Randomizar, Personalizar examen (abre `PersonalizeModal`), Exportar errores, checkbox "Desordenar respuestas".
- **Filtrar tipos (sesión actual)**: solo si hay `session`. Lista los tipos presentes en la cola actual.
- **Pie**: checkbox "Mostrar traducción", botón "Reiniciar progreso" (abre `ConfirmDialog`).

Detalle de cada herramienta en la sección 7.

### Navegación inferior móvil (`src/components/layout/BottomNav.tsx`)

- Visible con `hasQuestions` y solo en pantallas menores a `sm` (`sm:hidden`).
- Tres botones: Inicio (`DASHBOARD`), Estudiar (`STUDY`), Progreso (`PROGRESS`).
- Limitación: en móvil no hay Sidebar, así que los modos solo se inician desde el Dashboard. "Estudiar" sin sesión muestra el texto que remite al menú lateral (no visible en móvil). Ver Observaciones.

### Otros componentes de capa

| Componente | Función | Archivo |
|---|---|---|
| Toast | Mensaje fijo arriba a la derecha (`top-20`). Duración: 3500 ms si `warn`, 2200 ms en los demás. | `src/components/layout/Toast.tsx`, `showToast` en `StudyContext.tsx` |
| `StatCard` | Tarjeta de número + etiqueta. | `src/components/StatCard.tsx` |
| `ConfigModal` | Tema, importar, exportar, abrir edición de preguntas. | `src/components/modals/ConfigModal.tsx` |

---

## 4. Modos de estudio

Tipo `StudyMode` (`src/types.ts`): `"practicar" | "simulacion" | "errores" | "dificiles"`. Punto de entrada: `startMode(mode, tipo?)` en `src/context/StudyContext.tsx`. La cola se construye a partir de `visiblePreguntas` (= preguntas con `Oculta === false`).

| Modo (botón) | Dónde se inicia | Cola (criterio exacto) | Retroalimentación inmediata | Si la cola queda vacía |
|---|---|---|---|---|
| **Practicar** (`practicar`) | Dashboard "Practicar" y "Continuar estudiando"; Sidebar | Todas las visibles, en el orden del banco (no se mezclan). | Sí: panel de resultado tras "Comprobar". | Toast warn: "No hay preguntas disponibles para estudiar — revisa que no estén todas marcadas "No mostrar"." |
| **Simulación de examen** (`simulacion`) | Dashboard; Sidebar "Simulación" | Todas las visibles, en orden del banco. | No: botón "Ver respuesta", sin panel. Sí se puede marcar con estrella. | Mismo toast genérico. |
| **Repasar errores** (`errores`) | Dashboard; Sidebar | Visibles con `history[id].wrong > 0`. | Sí (como Practicar). | Toast warn: "Aún no tienes errores registrados. ¡Buen trabajo!" |
| **Preguntas difíciles** (`dificiles`) | Dashboard; Sidebar | Visibles con `right + wrong >= 2` **y** `right / (right + wrong) < 0.5`. | Sí. | Toast warn: "No hay preguntas difíciles detectadas todavía." |
| **Personalizar examen** | Sidebar "Personalizar examen" → `PersonalizeModal` | Modo `simulacion`. Ver detalle abajo. | No (es simulación). | Toast warn: "No se encontraron preguntas con esos parámetros." (el modal no se cierra). |

### Modo "Practicar" por tipo (filtro por área)

- En el Dashboard, cada fila de "Áreas de estudio" llama `startMode("practicar", tipo)`.
- Filtro: `queue = visiblePreguntas.filter(p => p.TipoPregunta === tipo)`. Sigue siendo modo `practicar` (con retroalimentación).

### Personalizar examen (`personalize(ids, quantity)`)

1. `ids`: texto separado por comas. Se toman solo las preguntas visibles cuyo `String(id)` coincide (un id inexistente se ignora en silencio). Quedan en el orden del banco, no en el orden escrito.
2. `quantity`: si es un entero > 0, se agregan preguntas visibles aleatorias (no incluidas ya) hasta llegar a `quantity`. Si los ids ya superan `quantity`, se conservan todos (no se recorta).
3. Si no hay ids y `quantity` es NaN o 0, o la cola queda vacía: toast warn, no inicia.
4. Siempre inicia en modo `simulacion`. El modal se cierra solo si tuvo éxito.

Campos del modal (`src/components/modals/PersonalizeModal.tsx`): "IDs específicos (separados por coma)" y "Número de preguntas aleatorias". Botones Cancelar / Generar examen.

### Otros comportamientos de inicio

- Al iniciar cualquier modo: se crea una sesión nueva (`qIndex 0`, sin aciertos/errores, sin estrellas), la sección pasa a `STUDY`, y se borra `lastResult`.
- El orden de la cola de Practicar y Simulación **no es aleatorio**. Para mezclar, usar "Randomizar" (Sidebar).

### Función interna `openSession`

- `openSession(mode, queue, qIndex)` en `src/context/StudyContext.tsx`: crea la sesión (aciertos y errores vacíos, sin estrellas), borra `lastResult` y pasa a `STUDY`.
- `startMode` construye la cola (filtros por tipo, errores, difíciles) y llama a `openSession(mode, queue, 0)`.
- El enlace directo (abajo) también llama a `openSession`, directamente y con la cola completa de visibles.

### Enlace directo `?pregunta=N`

`N` es el `id` de la pregunta en la BD (el mismo que aparece como "#id" en la pregunta). Efecto en `src/context/StudyContext.tsx` (`deepLinkDone`, un `useRef`).

- Se evalúa **una sola vez por carga**, cuando termina `bankLoading`.
- Usa la cola completa de preguntas visibles (orden del banco) y abre la pregunta N en modo `practicar`.

| Situación | Resultado |
|---|---|
| Banco vacío (`preguntas.length === 0`) | No hace nada. El parámetro **no** se quita de la URL. |
| `N` existe y está visible | Inicia `practicar` con la cola completa visible, en la posición de N. Quita el parámetro. |
| `N` no existe, está oculta o no es numérico | Toast warn "La pregunta #N no existe o está oculta." (con el valor tal cual). No cambia de sección. Quita el parámetro. |

- Quitar el parámetro: `window.history.replaceState` (conserva ruta y hash).
- No pasa por `startMode`, así que no aplica sus filtros ni su toast de cola vacía.

---

## 5. Flujo de una pregunta

Componente principal: `src/views/StudyView.tsx`. Respuesta por tipo: `src/components/study/AnswerArea.tsx`.

### Encabezado de la pregunta

- Texto: "{Modo} · {i} / {total}" y barra de progreso.
- `QuestionMeta` (`src/components/study/QuestionMeta.tsx`): "Pregunta i de N · #id", **badge de dificultad** (Nueva / Fácil para ti / Media / Difícil, ver sección 8), badge de tipo (etiqueta de `tipoLabel`), y **estrella** (solo en simulación).
- Enunciado: `Pregunta` con `\n` → `<br>`; `{{imgN}}` → `<img>` de `imagenes/{id}p{N}.png`. Si `idiomaEsp` está activo y hay `PreguntaEsp`, se muestra un bloque "Español" debajo.

### Botones (fila inferior)

| Botón | Comportamiento |
|---|---|
| **Anterior** | `goPrev`: retrocede una pregunta (deshabilitado en la primera). Borra `lastResult`. |
| **Comprobar respuesta** (en simulación: **Ver respuesta**) | Llama `runPrimaryAction` del área de respuesta. Se deshabilita cuando ya hay `lastResult`. |
| **Siguiente** (en la última: **Finalizar**) | `goNext`: avanza; en la última pasa a `phase = "summary"`. Siempre habilitado, incluso sin responder. |

### Qué pasa al comprobar

- `submitAnswer(correcto)`:
  - Agrega `{id, tipo}` a `aciertos` o `errores` de la sesión.
  - Toast: "¡Correcto!" (success) o "Incorrecto" (error).
  - Fija `lastResult`.
  - Llama `api.recordAnswer(id, correcto)` → el servidor actualiza el historial, racha, objetivo y sesión del día; el estado de estudio se actualiza con la respuesta.
- Tipo `DragAndDrop` manual: "Comprobar" solo **revela** la imagen y muestra "Estuvo bien" / "Marcar como error". La respuesta se registra al elegir una de las dos.

### Panel de retroalimentación (`src/components/study/FeedbackPanel.tsx`)

- Se muestra arriba de la pregunta cuando hay `lastResult` y el modo **no** es simulación.
- Contenido: "¡Correcto!" / "No exactamente", texto de apoyo, botón "Ver explicación en la fuente" (solo si `UrlOrigen`; abre en pestaña nueva), y botón "Continuar →" (`goNext`).

### Estrella (marcar)

- Solo en simulación (`session.mode === "simulacion"`). `toggleFlag` alterna el id en `session.flagged`.
- Solo cambia el icono. No se guarda en BD, no filtra nada y no aparece en el resumen.

### Estadísticas de la sesión (cuatro tarjetas bajo los botones)

| Tarjeta | Cálculo |
|---|---|
| Calificación | `aciertos / (aciertos + errores)` de la sesión, redondeado. Las no respondidas no cuentan. |
| Aciertos | `aciertos.length` |
| Errores | `errores.length` |
| Total | `queue.length` |

### Resumen de sesión (`src/views/SessionSummary.tsx`)

- Se muestra cuando la fase es `summary` (después de "Finalizar" en la última).
- Porcentaje: `aciertos / respondidas`. Texto "Respondiste correctamente X / N".
- Agrupa por tipo las respondidas de la sesión:
  - **"Lo hiciste bien en"**: tipos con `ok / total >= 0.7`.
  - **"Necesitas repasar"**: el resto (`< 0.7`). Si está vacía, muestra "✓ Ninguna".
- "Próximo paso recomendado": `Practica más preguntas de {bad[0]}` o "¡Excelente desempeño en esta sesión!".
- Botón "Volver al inicio" → `backToDashboard` (solo cambia de sección; **no borra la sesión**, ver Observaciones).

---

## 6. Tipos de pregunta y cómo se califican

Etiquetas (`TIPO_LABELS` en `src/lib/questions.ts`): Normal = "Opción única", Multiple = "Opción múltiple", DropDown = "Selección desplegable", DragAndDrop = "Arrastrar y soltar", 3TrueFalse = "Verdadero / Falso".

Mapeo de tipo a componente: `switch` en `src/components/study/AnswerArea.tsx`. DragAndDrop se divide según haya o no posiciones (`isAutoGradedDrag`: al menos una respuesta con `Drag` numérico).

| Tipo (`TipoPregunta`) | Componente | Cómo se responde | Regla exacta de calificación (código) | Imagen `{id}r.png` |
|---|---|---|---|---|
| `Normal` | `SingleChoice.tsx` | Radio: una opción. | Correcta si hay una opción seleccionada **y** es `Correcto`. Sin selección = incorrecta. | No se muestra. |
| `Multiple` | `MultipleChoice.tsx` | Checkbox: varias opciones. | Correcta si **todas** las respuestas con `Correcto` están seleccionadas. Marcar opciones incorrectas **no** penaliza. | No se muestra. |
| `DropDown` | `DropDownAnswer.tsx` | Un `<select>` por cada hueco `{{dropN}}` en `DropDown`. Opciones = respuestas con `DropDown == N`. | Correcta si, en **cada** hueco, la opción elegida tiene `Correcto === true`. Cada select empieza con la **primera opción de su grupo** ya seleccionada. | Sí, al comprobar (siempre, acierte o no). |
| `DragAndDrop` **automático** (al menos una respuesta con `Drag`) | `DragAndDropAuto.tsx` | Arrastrar la opción al hueco `{{dragN}}`, o clic en la opción y luego en el hueco. Teclado: foco en la opción + Enter/Espacio, luego Enter en el hueco. Clic en un hueco lleno lo vacía. Interfaz compartida en `DragDropBoard.tsx`. Se bloquea tras comprobar. | Correcta si, para **cada posición** que aparece en algún `Drag`, la respuesta colocada en ese hueco tiene esa posición entre sus `Drag`. Huecos sin solución o respuestas sobrantes no afectan. | Sí, al comprobar. |
| `DragAndDrop` **manual** (ninguna respuesta con `Drag`) | `DragAndDropManual.tsx` | Igual que el automático (arrastrar, clic o teclado; interfaz compartida en `DragDropBoard.tsx`). Solo visual: mientras la imagen está revelada se puede seguir moviendo; se bloquea al calificar. | No se califica. "Comprobar" revela la imagen y los botones "Estuvo bien" (`true`) / "Marcar como error" (`false`) → el usuario se autoevalúa. | Sí, al revelar (antes de calificar). |
| `3TrueFalse` | `TrueFalseAnswer.tsx` | Tabla: cada afirmación, Sí / No (radio). | Correcta si **cada fila contestada** coincide con `Correcto` (`"true"`→Sí, `"false"`→No). Filas sin contestar **no cuentan como error**. Ojo: si no se contesta nada, la comprobación da correcta (ver Observaciones). | Sí, al comprobar. |

**DragAndDrop sin plantilla de huecos (huecos automáticos).** Si `DragAndDrop` no tiene ningún marcador `{{dragN}}` (vacío o solo texto), `DragDropBoard.tsx` (`autoSlots`) no usa la plantilla y genera huecos:

- Huecos numerados `"1"`… `"N"`, en columna vertical, cada uno con la etiqueta "Hueco N". Encima aparece la nota: "Esta pregunta no tiene plantilla de huecos: ordena las opciones según el área de respuesta de la imagen."
- N = mayor posición de los `Drag` de las respuestas. Si no hay ninguna, nº de respuestas con `Correcto: true`. Si tampoco, nº de respuestas. Mínimo 1.
- Las claves `"1"`… `"N"` son las mismas posiciones que `Drag`. Si las respuestas tienen `Drag`, la pregunta se autocalifica igual que una plantilla normal (modo automático). Si ninguna respuesta tiene `Drag`, queda en modo manual (autoevaluación con la imagen).
- Si la plantilla tiene texto sin marcadores, ese texto se muestra encima de la nota y de la lista "Hueco N" (`DragDropBoard.tsx`, bloque `autoSlots`).

Notas comunes:
- "Desordenar respuestas" (`shuffleAnswers`, por defecto activo) baraja `Respuestas` una vez por pregunta al montarla (incluye opciones de DropDown). No afecta a DragAndDrop por posiciones (se usa `Id`).
- Traducción (`idiomaEsp`): muestra `RespuestaEsp` debajo de cada opción en Normal, Multiple y 3TrueFalse, y `PreguntaEsp` en el enunciado. No se muestra en DropDown ni DragAndDrop.
- La regla de "Multiple" y "3TrueFalse" es la que está en el código; el comentario del código dice que "igual que en la versión original".

---

## 7. Herramientas del sidebar

| Herramienta | Qué hace | Implementación |
|---|---|---|
| **Ir a pregunta #** | Enter con un número: busca el `id` en la **cola de la sesión actual**. Si está, salta a esa posición y abre STUDY (fase `question`). Si no, toast warn "La pregunta #N no está en la lista actual." | `jumpTo` en `StudyContext.tsx`; formulario en `Sidebar.tsx` |
| **Randomizar** | Baraja la cola de la sesión actual y reinicia el índice a 0, aciertos y errores de la sesión (no la BD). | `randomize` |
| **Personalizar examen** | Abre el modal descrito en la sección 4. | `PersonalizeModal.tsx` → `personalize` |
| **Exportar errores** | Descarga `Errores.txt` con los ids (separados por `, `) de todas las preguntas con `wrong > 0` en el historial. Incluye ocultas. | `exportErrors` → `downloadTextFile` (`src/lib/files.ts`) |
| **Desordenar respuestas** | Checkbox. Estado en memoria, por defecto activo. Aplica a la pregunta que se monte después. | `shuffleAnswers` en `StudyContext.tsx`; `AnswerArea.tsx` |
| **Filtrar tipos (sesión actual)** | Solo aparece con sesión. Marcar un tipo **quita de la cola** todas las preguntas de ese tipo y reinicia el índice a 0. Si la cola quedaría vacía, restaura la lista visible completa. | `removeTipo` |
| **Mostrar traducción** | Checkbox. Muestra `RespuestaEsp`/`PreguntaEsp`. En memoria. | `idiomaEsp` |
| **Reiniciar progreso** | Pide confirmación. Borra en BD: historial por pregunta, sesiones diarias, racha y objetivo (vuelve a 20). No borra preguntas. Cierra la sesión y va a DASHBOARD. | `resetProgress` → `reset_study_progress` |

---

## 8. Progreso y estadísticas

Datos: `StudyState` (`src/types.ts`), cargado desde el servidor con `get_study_state`. Cálculos en `src/lib/questions.ts`. Cada respuesta se registra en el servidor (`server/study.js`, `record_answer`).

### Historial por pregunta

- `history[id] = { right, wrong }`. Se actualiza en cada "Comprobar" (ver sección 5).
- Se borra al eliminar la pregunta (cascada) y al importar un banco nuevo.
- Ocultar una pregunta ("No mostrar") **no** borra su historial.

### Dificultad por pregunta (`difficultyOf`, `src/lib/questions.ts`)

Calculada con `ratio = right / (right + wrong)`:

| Condición | Etiqueta | Nivel (color) |
|---|---|---|
| `right + wrong < 2` | Nueva | `new` (gris) |
| `ratio >= 0.8` | Fácil para ti | `easy` (verde) |
| `ratio >= 0.5` | Media | `mid` (amarillo) |
| si no | Difícil | `hard` (rojo) |

Se muestra en `QuestionMeta` y se actualiza al responder.

### Dominio general (`overallStats`)

Sobre **preguntas visibles** (`visiblePreguntas`):

- `answered` = preguntas con `right + wrong > 0`.
- `correct` = de esas, las que tienen **`right > wrong`** (estricto; empate no cuenta).
- `pct` = `round(correct / answered * 100)`; 0 si no hay respondidas.
- `wrongEver` = preguntas con `wrong > 0` alguna vez.
- Dashboard muestra `pct` como "dominio general" y "Preguntas: answered / total".

### Áreas de estudio por tipo (`statsByType`)

- Por `TipoPregunta`: `total`, `answered`, `correct` (mismo criterio `right > wrong`). Orden: por `total` descendente.
- Dashboard y Progreso muestran barra con `correct / answered` y texto "{answered} / {total} practicadas".

### Áreas para reforzar

- Tipo "débil" si `answered >= 3` y `correct / answered < 0.7`.
- Progreso: chips de los tipos débiles, o "✓ Sin áreas débiles detectadas".

### Recomendación del Dashboard ("Próximo paso recomendado")

1. Si `wrongEver > 0`: "Tienes N pregunta(s) para repasar."
2. Si no, si hay tipos débiles: "Practica un poco más de {tipo}." (el más débil, ordenado por ratio ascendente).
3. Si no: "Continúa practicando para descubrir tus áreas de oportunidad."

### Racha diaria (`server/study.js`)

- `streak.count` aumenta en 1 si la última fecha con respuesta fue **ayer**; si no, reinicia a 1. Solo cambia en la primera respuesta de cada día.
- Fechas en hora local del servidor (`YYYY-MM-DD`).
- Se muestra en Dashboard ("N día(s)" con icono de llama) y en Progreso.

### Objetivo diario

- `goal = { date, answered, target }`. `target` = **20** (fijo; ver `server/db.js` y `server/study.js`).
- `answered` cuenta **todas** las respuestas del día (correctas y erróneas).
- Se reinicia a 0 cuando cambia la fecha (al leer el estado o al responder).
- Dashboard: "Responder X / 20 preguntas", barra y mensaje ("¡Objetivo del día completado! 🎉" o "¡Solo faltan N preguntas!").

### Gráfica de días (`AccuracyChart` en `ProgressView.tsx`)

- Usa `study_sessions` (una fila por día: `correct`, `total`).
- Muestra los **últimos 7** días del arreglo, con % de aciertos por día y etiqueta de día de la semana (`es-MX`).
- Sin datos: "Aún no hay datos suficientes. ¡Contesta algunas preguntas!".

### Sesiones guardadas

- `study_sessions` conserva los **últimos 30 días** con actividad (se poda en `record_answer`).
- La gráfica muestra solo los últimos 7.

### Tarjetas de Progreso

| Tarjeta | Valor |
|---|---|
| Dominio | `overall.pct` |
| Practicadas | `overall.answered` |
| Aciertos | `overall.correct` (ver nota en Observaciones) |
| Errores | `overall.wrongEver` |

---

## 9. Configuración y gestión del banco

Modal `ConfigModal` (botón Configuración del header). Cierra con X o clic fuera.

### Tema

- Interruptor claro/oscuro (`role="switch"`). Por defecto **oscuro**.
- Persistido en BD: `set_theme` guarda `theme` y `theme_updated_at` en `app_config`. Al arrancar lee `get_config`.
- Se aplica con `data-theme` en `<html>` (`AppContext.tsx`). Colores en `src/index.css` (`:root` y `:root[data-theme="light"]`).

### Importar preguntas (JSON completo)

- Abre selector de archivos (`.json`). Desde ConfigModal o EmptyState.
- **Reemplaza el banco completo** (`import_questions`):
  - Borra todas las preguntas, respuestas e historial por pregunta (cascada).
  - Ids vuelven a empezar en 1 según el orden del archivo (las imágenes se nombran por id).
  - Todas las preguntas quedan visibles (`Oculta = 0`).
  - **Conserva** racha, objetivo, sesiones diarias y tema.
  - Cierra la sesión y va a DASHBOARD.
- **No pide confirmación.**
- Éxito: "Se importaron N preguntas de {certificación}." Error: toast warn con el mensaje del servidor.

### Exportar preguntas

- Botón deshabilitado si no hay preguntas. Descarga `preguntas.json` (`export_questions`).
- Incluye: `Certificacion` y `Preguntas` (con `Id`, `TipoPregunta`, `Pregunta`, `PreguntaEsp`, `UrlOrigen`, `DragAndDrop`, `DropDown`, `Respuestas` con `Id`, `Respuesta`, `RespuestaEsp`, `DropDown`, `Drag`, `Correcto`).
- **No incluye**: "No mostrar" (`Oculta`), historial, racha, objetivo, tema ni imágenes.

### Edición de preguntas (`QuestionsEditor.tsx`)

- Buscador: filtra por `id` (texto), `Pregunta`, `PreguntaEsp` y `TipoPregunta` (sin distinguir mayúsculas).
- Tabla: `#`, Tipo (badge "Auto" / "Manual" en DragAndDrop), Pregunta (truncada), nº de respuestas, checkbox **"No mostrar"**, botones editar y eliminar. Las ocultas se ven atenuadas.
- Botón **Agregar** → formulario de creación. Botón **JSON** → modal de JSON.
- **Editar**: `update_question` reemplaza el contenido y las respuestas, conserva el `id`, historial e imágenes.
- **Eliminar**: pide confirmación; borra la pregunta, sus respuestas y su historial (cascada).
- **No mostrar** (`set_question_oculta`): excluye la pregunta de Practicar, Simulación, Errores, Difíciles, Personalizar, Dashboard y Progreso (todo lo que usa `visiblePreguntas`). Sigue visible y editable en la grilla. No borra historial. No se exporta.
- Crear, editar o eliminar cierra la sesión activa (`setSession(null)`). Cambiar "No mostrar" no la cierra.

### Formulario de pregunta (`QuestionForm.tsx`)

- Campos: Tipo (select de los 5 tipos), Pregunta (inglés, obligatoria), Pregunta (español), URL de origen (opcional, se muestra como "Ver explicación en la fuente").
- Si Tipo = DropDown: "Plantilla de la oración" (`DropDown`), con marcadores `{{drop1}}`…
- Si Tipo = DragAndDrop: "Plantilla de arrastrar y soltar" (`DragAndDrop`), con `{{drag1}}`…
- Respuestas (mínimo 1 para guardar; se puede quitar si hay más de una): casilla "Correcta", texto inglés, texto español, y según el tipo: "Grupo" (DropDown, por defecto `"0"`) o "Posición(es)" (DragAndDrop, ej. `2` o `2,3`).
- Validaciones en cliente: texto de pregunta obligatorio ("El texto de la pregunta es obligatorio."), cada respuesta con texto ("Cada respuesta necesita texto."), y posición con formato `^\d+(\s*,\s*\d+)*$` ("La posición de cada respuesta debe ser un número, o varios separados por comas (ej: 2,3).").
- Advertencia no bloqueante (no impide guardar): en el bloque `tipo === "DragAndDrop"`, debajo de "Plantilla de arrastrar y soltar", aparece "Sin marcadores {{dragN}} se generarán huecos automáticos numerados." cuando la plantilla no contiene ningún `{{dragN}}` (regex `/\{\{drag\d+\}\}/`, `QuestionForm.tsx`). No aparece en DropDown ni en otros tipos.

### Agregar por JSON (`JsonQuestionModal.tsx`)

- Textarea para pegar JSON, o "Seleccionar archivo JSON" (lee el archivo en el navegador), o "Descargar ejemplo de JSON" (`pregunta-ejemplo.json`, ejemplo de tipo DropDown).
- Acepta **un objeto** (una pregunta) o **un arreglo** (varias).
- `add_questions_json` agrega al **final** del banco. Los ids `Id` del JSON se ignoran; el servidor asigna ids nuevos (secuencia de SQLite, no se reutilizan ids borrados).
- Cierra la sesión activa. Toast: "Se agregó(ron) N pregunta(s)."
- Mensajes de error:
  - Cliente: "Pega o carga el JSON de la pregunta primero.", "JSON inválido: {detalle}".
  - Servidor: "JSON inválido: {detalle}", "El JSON debe ser un objeto de pregunta o un arreglo de preguntas.", "El JSON no contiene preguntas.", "Falta el tipo de pregunta.", "Pregunta #N sin \"TipoPregunta\".", "Pregunta #N no tiene respuestas.".

### Validaciones del servidor (`server/questions.js`)

- Crear y editar (`validate`): `TipoPregunta` no vacío ("Falta el tipo de pregunta."); `Pregunta` no vacío ("El texto de la pregunta no puede estar vacío."); al menos una respuesta ("Agrega al menos una respuesta.").
- Importar: `Certificacion` string ('Falta el campo "Certificacion".'); `Preguntas` arreglo ('Falta el arreglo "Preguntas".'); no vacío ("El archivo no contiene preguntas."); cada pregunta con tipo y respuestas (ver arriba). Error de sintaxis: 'El archivo no es un JSON válido: {detalle}'.
- Acepta BOM al inicio. Tolera números donde se espera texto (ej. `"DropDown": 1`) y booleanos como `0/1`, `"true"/"1"`.

---

## 10. Formato del banco de preguntas e imágenes

Ejemplo completo: `D:\dp900\CertiStudyExe\plantilla\preguntas-ejemplo.json` (cinco preguntas, una de cada tipo).

### Estructura

```
{ "Certificacion": "EJEMPLO-101",
  "Preguntas": [
    { "Id", "TipoPregunta", "Pregunta", "PreguntaEsp", "UrlOrigen",
      "DragAndDrop", "DropDown",
      "Respuestas": [ { "Id", "Respuesta", "RespuestaEsp", "DropDown", "Drag", "Correcto" } ] } ] }
```

| Campo | Obligatorio | Uso |
|---|---|---|
| `Certificacion` | Sí (string) | Nombre de la certificación (header). |
| `Preguntas` | Sí (arreglo no vacío) | Banco. |
| `Id` | No (se ignora al importar) | Solo se escribe al exportar. |
| `TipoPregunta` | Sí | `Normal`, `Multiple`, `DropDown`, `DragAndDrop`, `3TrueFalse`. Otro valor se guarda pero no tiene componente (no renderiza nada). |
| `Pregunta` | Sí en el formulario; en importación no se valida vacío | Enunciado. Acepta `\n` y `{{imgN}}`. |
| `PreguntaEsp` | No | Enunciado en español (se muestra con "Mostrar traducción"). |
| `UrlOrigen` | No | Enlace de "Ver explicación en la fuente". |
| `DragAndDrop` | Solo DragAndDrop | Plantilla con `{{dragN}}`. Puede ir vacía o sin marcadores: el tablero genera huecos automáticos (sección 6). El servidor no valida este campo. |
| `DropDown` | Solo DropDown | Plantilla con `{{dropN}}`. |
| `Respuestas` | Sí (mín. 1) | Opciones. |
| `Respuestas[].Respuesta` | Sí | Texto de la opción. |
| `Respuestas[].RespuestaEsp` | No | Traducción de la opción. |
| `Respuestas[].DropDown` | Para DropDown | Grupo del hueco: `"1"` para `{{drop1}}`, etc. Usar `"0"` en otros tipos. |
| `Respuestas[].Drag` | Para DragAndDrop automático | Posición(es): `"1"`, `"2,3"`, o `null` (distractor, no se valida). |
| `Respuestas[].Correcto` | Sí | `true` / `false`. |

Importante: nada en la validación exige que haya al menos una respuesta correcta (ver Observaciones).

### Marcadores

| Marcador | Dónde | Efecto |
|---|---|---|
| `{{imgN}}` | `Pregunta` (cualquier tipo) | Se reemplaza por `<img src="/imagenes/{id}p{N}.png">`. |
| `{{dropN}}` | `DropDown` | Hueco con `<select>`. Opciones = respuestas con `DropDown: "N"`. |
| `{{dragN}}` | `DragAndDrop` | Zona donde se suelta una opción. Posición = `Drag` de la respuesta. |

Los marcadores se leen con `src/lib/content.ts` (`renderImages`, `parseTemplate`). Los `<drop>` o marcadores no reconocidos se muestran tal cual.

### Imágenes (`imagenes/`)

- Nombres con el **id de la pregunta en la BD a 3 dígitos** (`padStart(3, "0")`).
- `{id}p{N}.png`: imagen N del enunciado (`{{imgN}}`).
- `{id}r.png`: imagen de la respuesta correcta (se muestra según la sección 6).
- Ejemplo: pregunta 1 → `001p1.png`, `001r.png`.
- El id es el de la BD. Tras una importación completa es la posición en el archivo (1..N). Con "Agregar" es el siguiente id libre, no la posición del JSON. Ver Observaciones.
- Si el archivo no existe: imagen rota, sin mensaje.

---

## 11. API del servidor

Todas son `POST /api/<comando>` con JSON en el cuerpo. Respuesta `200 {"result": ...}`. Error de validación (`AppError`): `400 {"error": "..."}`. Error interno: `500 {"error": mensaje}`. Comando inexistente: `404`. Implementado en `server/index.js` (router genérico) y en `server/config.js`, `server/questions.js`, `server/study.js`. Cliente: `src/lib/api.ts`.

| Comando | Argumentos | Devuelve | Notas |
|---|---|---|---|
| `get_config` | — | `{ theme, updatedAt }` | `theme` por defecto `"dark"`. |
| `set_theme` | `{ theme }` | `{ theme, updatedAt }` | Solo `"light"` o `"dark"` (cualquier otro → dark). |
| `get_images_dir` | — | `"/imagenes"` | Ruta pública de las imágenes (en `index.js`). |
| `get_images_path` | — | `{ imagesDir }` | Ruta absoluta en disco de la carpeta de imágenes (en `index.js`, `CERTISTUDY_IMAGES_DIR` o `../imagenes`). Lo usan herramientas externas (CertiQuestion) que copian imágenes antes de llamar a `import_questions`. Sin wrapper en `src/lib/api.ts`. |
| `get_questions_bank` | — | `{ certification, preguntas[] }` | Incluye ocultas (`Oculta: true`); el cliente las filtra. |
| `create_question` | `{ input }` (PreguntaInput) | Pregunta creada | Valida; inserta al final. |
| `update_question` | `{ id, input }` | Pregunta actualizada | Reemplaza respuestas. Conserva id, `oculta` y orden. |
| `delete_question` | `{ id }` | `null` | Cascada a respuestas e historial. |
| `set_question_oculta` | `{ id, oculta }` | `null` | Checkbox "No mostrar". |
| `import_questions` | `{ content }` (texto JSON) | `{ certification, preguntas[] }` | Reemplaza todo el banco. |
| `export_questions` | — | Texto JSON (string) | Sin `Oculta`. Error si no hay preguntas. |
| `add_questions_json` | `{ content }` (objeto o arreglo) | `{ certification, preguntas[] }` | Agrega al final. |
| `get_study_state` | — | `StudyState` | `{ history, streak, goal, sessions }`. Actualiza el día del objetivo. |
| `record_answer` | `{ questionId, correct }` | `StudyState` | Actualiza historial, racha, objetivo y sesión del día; poda a 30 días. |
| `reset_study_progress` | — | `StudyState` (vacío) | Borra historial y sesiones; racha y objetivo a cero (objetivo 20). |

Cliente (`src/lib/api.ts`): `fetch("/api/<comando>")`. Si el servidor no responde, lanza "No se pudo conectar con el servidor de CertiStudy. ¿Está ejecutándose npm run dev?" como texto.

---

## 12. Base de datos

Archivo: `CERTISTUDY_DATA_DIR/certistudy.db` (por defecto `D:\dp900\CertiStudyExe\data\certistudy.db`). Esquema y migraciones en `server/db.js`. **Versión de esquema: 5** (`SCHEMA_VERSION`, guardada en `PRAGMA user_version`).

| Tabla | Para qué sirve |
|---|---|
| `app_config(key, value)` | Clave/valor. Hoy: `theme`, `theme_updated_at`. |
| `certification(id=1, nombre)` | Nombre de la certificación activa. Una sola. |
| `preguntas(id, tipo, pregunta, pregunta_esp, url_origen, drag_and_drop, drop_down, orden, oculta)` | Banco. `orden` = orden de presentación. `oculta` = "No mostrar". |
| `respuestas(id, pregunta_id, orden, respuesta, respuesta_esp, drop_down_grupo, drag, correcto)` | Opciones. `drag` es TEXT (ej. `"2,3"`). Cascada desde `preguntas`. |
| `question_stats(question_id, right, wrong)` | Historial de aciertos y errores por pregunta. Cascada desde `preguntas`. |
| `study_sessions(date, correct, total)` | Una fila por día con actividad. Se conservan 30 días. |
| `study_progress(id=1, streak_count, streak_last_date, goal_date, goal_answered, goal_target=20)` | Fila única de racha y objetivo diario. |

### Migraciones (`migrate`)

- `user_version = 0` (bases antiguas): borra `question_overrides` y `question_stats` (progreso) y recrea el esquema.
- Columna `respuestas.drag`: si no existe la crea; si era INTEGER la convierte a TEXT.
- Columna `preguntas.oculta`: si no existe la agrega.
- Luego fija `user_version = 5`.
- Para una columna nueva: sumarla a `SCHEMA` (para instalaciones nuevas), agregar su `ALTER` en `migrate` y subir `SCHEMA_VERSION`.

---

## 13. Mapa rápido: "quiero cambiar X → archivo"

| Quiero cambiar… | Archivo(s) |
|---|---|
| Agregar un tipo de pregunta nuevo | `src/types.ts` (`TipoPregunta`); componente nuevo en `src/components/study/`; `case` en `src/components/study/AnswerArea.tsx`; etiqueta y lista `TIPOS` en `src/lib/questions.ts`; opción del select en `src/components/modals/QuestionForm.tsx` |
| Regla de calificación de un tipo | Su componente en `src/components/study/` (`SingleChoice`, `MultipleChoice`, `DropDownAnswer`, `DragAndDropAuto`, `DragAndDropManual`, `TrueFalseAnswer`) |
| Interacción de arrastrar/clic en DragAndDrop | `src/components/study/DragDropBoard.tsx` (columna de opciones, huecos, arrastre, clic y teclado) |
| Huecos automáticos de DragAndDrop sin plantilla | `src/components/study/DragDropBoard.tsx` (`autoSlots`) |
| Etiquetas de tipo (texto en pantalla) | `TIPO_LABELS` en `src/lib/questions.ts` |
| Umbrales de dificultad (Nueva/Fácil/Media/Difícil, 80% / 50%, mínimo 2) | `difficultyOf` en `src/lib/questions.ts` |
| Umbral del modo "Preguntas difíciles" (< 50%, mínimo 2) | `startMode`, rama `dificiles`, en `src/context/StudyContext.tsx` |
| Criterio de "acierto" por pregunta para dominio y áreas (hoy `right > wrong`) | `overallStats` y `statsByType` en `src/lib/questions.ts` |
| Umbral de área débil (3 respuestas, 70%) | `weakTypes` en `src/views/Dashboard.tsx` y `src/views/ProgressView.tsx` |
| Umbral "bien" vs "repasar" en el resumen (70%) | `src/views/SessionSummary.tsx` |
| Recomendación del Dashboard | `recommendation` en `src/views/Dashboard.tsx` |
| Objetivo diario (20) | `server/db.js` (default de `goal_target`), `server/study.js` (`reset_study_progress`), `emptyStudyState` en `src/context/StudyContext.tsx` |
| Días de la gráfica (7) / días guardados (30) | `src/views/ProgressView.tsx` (`slice(-7)`); `server/study.js` (`record_answer`, `LIMIT 30`) |
| Lógica de racha | `record_answer` en `server/study.js` |
| Agregar un modo de estudio | `StudyMode` en `src/types.ts`; `startMode` en `StudyContext.tsx`; tarjeta en `MODES` de `Dashboard.tsx`; `MODE_LABELS` en `StudyView.tsx`; entrada en `Sidebar.tsx` |
| Agregar una sección de navegación | `Section` en `src/types.ts`; render en `src/App.tsx`; `ITEMS` de `BottomNav.tsx`; botón en `Sidebar.tsx` |
| Mensajes y toasts | `src/context/StudyContext.tsx` (`showToast`) y `src/components/layout/Toast.tsx` (duración y estilos) |
| Agregar un campo nuevo a la pregunta | `Pregunta` en `src/types.ts`; `toPregunta`, `loadBank`, `insertPregunta`, `update_question`, `export_questions`, `parsePregunta` en `server/questions.js`; columna en `server/db.js` (+ migración); campo en `QuestionForm.tsx` |
| Formato de importación / exportación JSON | `server/questions.js` (`import_questions`, `parsePregunta`, `export_questions`) |
| Nombres de imágenes (`p`, `r`, padding 3) | `src/lib/content.ts` (`renderImages`, `answerImageSrc`, `padId`) |
| Carpeta de imágenes o de datos, puerto | Variables `CERTISTUDY_IMAGES_DIR`, `CERTISTUDY_DATA_DIR`, `PORT` en `server/index.js` |
| Agregar un comando API | Función en `server/config.js`, `server/questions.js` o `server/study.js` (se registra en su objeto `*Commands`); wrapper en `src/lib/api.ts` |
| Ejemplo que descarga el modal JSON | `EXAMPLE_QUESTION` en `src/components/modals/JsonQuestionModal.tsx` |
| Colores y tema claro/oscuro | `src/index.css` (variables `--color-*` en `:root` y `:root[data-theme="light"]`); `src/context/AppContext.tsx` (`toggleTheme`); `server/config.js` (`set_theme`) |
| Reglas de "No mostrar" (qué se excluye) | `visiblePreguntas` en `src/context/StudyContext.tsx` |
| Enlace directo a una pregunta (`?pregunta=N`) | Efecto `deepLinkDone` en `src/context/StudyContext.tsx` |
| Esquema de la base de datos | `server/db.js` (`SCHEMA`, `migrate`, `SCHEMA_VERSION`) |

---

## 14. Observaciones

Comportamientos peculiares o posibles bugs. **No se corrigieron.**

### Calificación de respuestas

1. **3TrueFalse sin responder**: "Comprobar" sin contestar ninguna fila da **correcta** (`every` con `undefined` devuelve `true`; ver `src/components/study/TrueFalseAnswer.tsx`). Además, una pregunta con varias filas se aprueba aunque solo se conteste una bien.
2. **Normal sin selección**: "Comprobar" sin elegir opción cuenta como **error** y se registra en la BD (`SingleChoice.tsx`).
3. **Multiple**: marcar opciones incorrectas además de las correctas **no** penaliza (`MultipleChoice.tsx`, comentario "igual que en la versión original"). Puede ser decisión intencional; conviene confirmarlo.
4. **DropDown**: cada select empieza con la primera opción de su grupo ya seleccionada. Si no se toca y esa opción es la correcta, pasa sin contestar (`DropDownAnswer.tsx`).
5. **DragAndDrop automático**: una misma respuesta se puede colocar en varios huecos a la vez, sin validación. Al ponerla en un hueco nuevo, su copia anterior no se quita del otro (`DragAndDropAuto.tsx`, `DragDropBoard.tsx`).
6. **DropDown sin opciones**: si un grupo `{{dropN}}` no tiene respuestas, el select queda vacío y la pregunta siempre falla. El formulario crea respuestas con grupo `"0"` por defecto (`QuestionForm.tsx`).
7. **Sin validación de respuesta correcta**: ni el servidor (`validate`) ni el formulario exigen al menos una respuesta con `Correcto: true`.

### Sesión y registro

8. **Volver a responder una pregunta**: "Anterior" borra `lastResult` y reinicia el componente de respuesta. Se puede volver a contestar y `record_answer` cuenta otra vez (historial, objetivo, sesión del día y `aciertos`/`errores` de la sesión). Doble conteo posible (`StudyContext.tsx` `submitAnswer`, `StudyView.tsx`).
9. **Saltar preguntas**: "Siguiente" sin responder no registra nada. La calificación de sesión excluye esas preguntas, aunque "Total" las cuenta.
10. **Sesión no se limpia al cerrar el resumen**: "Volver al inicio" solo cambia la sección. La sesión sigue en memoria: el Sidebar sigue mostrando "Filtrar tipos", y "Ir a pregunta #" desde el Dashboard reabre la sesión anterior (`backToDashboard`, `jumpTo`).
11. **Randomizar en fase resumen**: no sale del resumen (la fase no cambia).
12. **Filtrar tipos**: si quitar un tipo deja la cola vacía, se restaura **toda** la lista visible (no se muestra error), y el checkbox queda marcado porque no es controlado (`removeTipo`, `Sidebar.tsx`).
13. **Importar sin confirmación**: reemplaza todo el banco y borra el historial por pregunta sin pedir confirmación. Conserva racha, objetivo y sesiones diarias, lo que puede dejar la racha inconsistente con el historial (`import_questions`, `importFromDialog`).
14. **Ids tras exportar/importar**: exportar escribe los ids de la BD. Si hay huecos (preguntas eliminadas), al importar se renumeran 1..N, y las imágenes `{id}p{N}.png` / `{id}r.png` pueden dejar de coincidir.

### Progreso y estadísticas

15. **Racha sin decaimiento**: `loadState` no recalcula la racha. Si pasan días sin responder, Dashboard y Progreso siguen mostrando la racha anterior hasta la siguiente respuesta (`server/study.js`).
16. **Dos criterios de acierto distintos**: "Dominio", "Áreas" y "Áreas para reforzar" usan `right > wrong` (empate no cuenta). La dificultad y "Preguntas difíciles" usan proporciones (`>= 0.5`, `< 0.5`). Una pregunta con 1 acierto y 1 error aparece "Media" pero no cuenta como correcta en el dominio.
17. **Etiqueta "Aciertos" en Progreso**: muestra el número de **preguntas** con más aciertos que errores, no el número de aciertos (`ProgressView.tsx`).
18. **Dashboard con errores**: la recomendación prioriza "repasar N preguntas" si hay cualquier error histórico, por lo que el caso "practica más de {tipo}" casi nunca se muestra (`Dashboard.tsx`).
19. **Próximo paso en el resumen**: usa `bad[0]` (primer tipo en orden de aparición), no el más débil como hace el Dashboard (`SessionSummary.tsx`).
20. **Estadísticas de errores ocultos**: "Exportar errores" y el modo "Repasar errores" usan distinto criterio. El export incluye preguntas ocultas, pero el modo no (`exportErrors` usa `studyState.history` sin filtrar).
21. **Estrella sin efecto**: `flagged` solo cambia el icono. No se guarda ni se usa para filtrar.

### Interfaz

22. **Móvil sin modos**: el Sidebar está oculto bajo `sm`, así que en móvil solo se inicia un modo desde el Dashboard. El botón "Estudiar" de BottomNav sin sesión muestra un texto que remite al menú lateral (no visible en móvil) (`BottomNav.tsx`, `StudyView.tsx`).
23. **Error al cargar el banco**: si falla `get_questions_bank`, `bankLoading` pasa a false y se muestra el estado vacío "No hay preguntas cargadas". El error solo va a la consola (`StudyContext.tsx`).
24. **Tema inicial**: el tema arranca en `dark` hasta que llega `get_config`, así que en modo claro puede haber un parpadeo (`AppContext.tsx`).
25. **Efecto dentro de setState**: `toggleTheme` llama `saveTheme` dentro del updater de `setTheme`. En StrictMode puede ejecutarse dos veces (no rompe, pero es frágil) (`AppContext.tsx`).
26. **HTML sin escapar**: el enunciado (`Pregunta`) y el texto de plantillas DropDown/DragAndDrop se insertan con `dangerouslySetInnerHTML`. Cualquier HTML del JSON se interpreta (`StudyView.tsx`, `DropDownAnswer.tsx`, `DragDropBoard.tsx`). Es un riesgo bajo porque el JSON es local, pero conviene saberlo.
27. **Textos de DP-900 en el código**: `EXAMPLE_QUESTION` en `JsonQuestionModal.tsx` tiene contenido y URL de DP-900 (examtopics). Un comentario en `server/questions.js` también usa "DP-900" como ejemplo. Contradice la regla de CLAUDE.md de no tener contenido específico de una certificación fuera de los ejemplos.
28. **Cierre de modales inconsistente**: `ConfigModal`, `PersonalizeModal` y `ConfirmDialog` cierran al hacer clic fuera. `QuestionForm`, `QuestionsEditor` y `JsonQuestionModal` solo cierran con sus botones.

### Servidor

29. **Sin autenticación y en todas las interfaces**: `app.listen(port)` sin host escucha en todas las interfaces, así que el servidor puede ser accesible desde la red local. No hay autenticación.
30. **Despacho de comandos por objeto plano**: `commands[req.params.command]` acepta propiedades heredadas (p. ej. `toString`). Son llamadas inofensivas, pero conviene usar `Object.hasOwn` (`server/index.js`).
31. **Migración v0**: si `user_version` es 0 (base muy antigua), `migrate` borra `question_stats`, o sea el progreso, antes de recrear el esquema (`server/db.js`).
32. **Import ignora campos obligatorios**: `parsePregunta` no valida que `Pregunta` no esté vacío (a diferencia de crear/editar). `Certificacion` puede ser `""`.
33. **Meta fija**: el objetivo diario de 20 no se puede cambiar desde la UI ni desde la API (no hay comando para cambiarlo).
34. **Imágenes faltantes**: no hay manejo de error; la imagen aparece rota.

### Enlace directo `?pregunta=N`

35. **Banco vacío**: con `preguntas.length === 0`, el efecto marca `deepLinkDone` como hecho antes de comprobar nada. No quita `?pregunta=N` de la URL y no vuelve a evaluarlo, aunque después se importen preguntas. Solo se reevalúa al recargar la página. Lo mismo ocurre si falla la carga del banco (`StudyContext.tsx`, efecto de `deepLinkDone`).
36. **Valor no numérico**: `Number("abc")` da `NaN`, así que no encuentra nada y el toast muestra el texto tal cual ("La pregunta #abc no existe o está oculta."). Un valor vacío (`?pregunta=`) da `0` y el toast queda "La pregunta # no existe o está oculta.".

### DragAndDrop

37. **Posición 0 en huecos automáticos**: `parseDragPositions` acepta `"0"`, pero los huecos automáticos empiezan en `"1"`. Una respuesta con `Drag: "0"` en una pregunta sin plantilla no puede colocarse en ningún hueco y la pregunta no tiene solución. `maxPos` también ignora el 0 (cae a la cuenta de correctas). Con plantilla `{{drag0}}` sí funciona (`DragDropBoard.tsx`, `src/lib/questions.ts`).
