# CertiStudy: plantilla

App web para estudiar certificaciones con tu propio banco de preguntas: práctica con retroalimentación, simulación de examen, repaso de errores, preguntas difíciles, racha diaria y progreso por tipo de pregunta.

Este repositorio es una **plantilla**: el código es genérico y cada certificación aporta su propio JSON de preguntas y sus imágenes, que se quedan locales (fuera de git).

## Empezar una certificación nueva

1. Crea un repositorio a partir de esta plantilla (botón **Use this template** en GitHub) y clónalo.
2. Instala y arranca:
   ```bash
   cd certistudy-src
   npm install
   npm run dev          # → http://localhost:3000
   ```
3. Prepara tus preguntas en un JSON con el formato de [`plantilla/preguntas-ejemplo.json`](plantilla/preguntas-ejemplo.json) y guárdalo en la raíz (por ejemplo `AZ104.json`).
4. Copia las imágenes en `imagenes/`, nombradas por el `Id` de la pregunta con 3 dígitos:
   - `001p1.png`, `001p2.png`…: se muestran donde el enunciado dice `{{img1}}`, `{{img2}}`…
   - `001r.png`: imagen de la respuesta correcta (se muestra al comprobar las preguntas DropDown, Verdadero/Falso y Arrastrar y soltar).
5. En la app: **Configuración → Importar preguntas** y elige tu JSON.

## Tipos de pregunta

| `TipoPregunta` | Cómo se responde | Campos clave |
|---|---|---|
| `Normal` | Una sola opción correcta | `Correcto` en una respuesta |
| `Multiple` | Varias opciones correctas | `Correcto` en varias respuestas |
| `DropDown` | Desplegables dentro de una oración | `DropDown` de la pregunta con `{{drop1}}`…; `DropDown` de cada respuesta = número de hueco |
| `DragAndDrop` | Arrastrar opciones a huecos | `DragAndDrop` con `{{drag1}}`…; `Drag` de cada respuesta = hueco(s) válido(s), ej. `"2"` o `"2,3"`. Sin `Drag` en ninguna respuesta se autoevalúa con la imagen |
| `3TrueFalse` | Sí / No por afirmación | `Correcto` = si la afirmación es verdadera |

`PreguntaEsp` y `RespuestaEsp` son la traducción opcional (casilla "Mostrar traducción"). `UrlOrigen` es un enlace opcional a la explicación.

## Estructura

```
certistudy-src/     código de la app (ver su README)
plantilla/          JSON de ejemplo con un caso de cada tipo
imagenes/           imágenes de la certificación (locales, fuera de git)
data/               base SQLite con preguntas y progreso (se crea sola, fuera de git)
CLAUDE.md, .claude/ configuración de Claude Code: Opus orquesta, Sonnet programa y Haiku documenta
```
