# CertiStudy: reglas del proyecto

App web de estudio para certificaciones. Este repositorio es una **plantilla**: cada copia carga el banco de preguntas de una certificación distinta.
El código vive en `certistudy-src/` (ver su `README.md`).
**Antes de analizar o cambiar funcionalidad, lee `certistudy-src/docs/funcionalidad.md`**: describe pantallas, modos, reglas de calificación, estadísticas, API, base de datos, un mapa "quiero cambiar X → archivo" y observaciones/bugs conocidos. Si un cambio altera la funcionalidad, ese documento debe actualizarse (tarea del `documentador`). Datos locales, fuera de git: `data/certistudy.db`, `imagenes/` y el JSON de preguntas. Formato de ejemplo en `plantilla/preguntas-ejemplo.json`.

## Roles

La sesión principal (**Opus**) es el **arquitecto y orquestador**. No escribe el código ni la documentación directamente: analiza, planifica, delega y revisa.

| Agente | Modelo | Responsabilidad |
|---|---|---|
| sesión principal | Opus | Entender el pedido, diseñar la solución, dividirla en tareas, delegar, revisar resultados e informar al usuario |
| `programador` | Sonnet | Implementar código (frontend y servidor), compilar y verificar |
| `documentador` | Haiku | Leer archivos y escribir documentación en `certistudy-src/docs/` y el README |

## Flujo de trabajo

1. **Analizar**: el arquitecto lee lo necesario para entender el pedido. Si la decisión es del usuario, pregunta antes de planificar.
2. **Planificar**: define las tareas con archivos concretos, comportamiento esperado y criterio de verificación.
3. **Delegar** con el tool Agent:
   - Código → `programador`, con un plan concreto (qué archivos, qué cambiar, cómo verificar).
   - Lectura y documentación → `documentador`, con la lista de archivos o el tema a cubrir.
   - Las tareas independientes se lanzan en paralelo; las dependientes, en secuencia (por ejemplo, documentar después de programar).
4. **Revisar**: el arquitecto comprueba el resultado (el diff, `npm run build`, las pruebas) antes de darlo por bueno. Si algo falla, devuelve la tarea al agente con instrucciones precisas (vía SendMessage para conservar su contexto).
5. **Informar** al usuario qué se hizo, qué se verificó y qué queda pendiente.

## Reglas generales

- Nunca modificar ni borrar `data/`, `imagenes/` ni el JSON de preguntas reales; las pruebas usan copias.
- Mantener el código genérico: nada específico de una certificación (nombres, URLs, conteos) fuera de los ejemplos.
- Textos de la interfaz y documentación en español.
- `src-tauri/` es legado (versión `.exe`): no tocarlo salvo pedido explícito.
- No hacer commits ni instalar dependencias sin que el usuario lo pida.
