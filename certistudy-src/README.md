# CertiStudy (versión web)

Reconstruido a partir de `certistudy.exe` (originalmente Tauri + React 19.3 + Tailwind 4.3 + lucide-react 1.46).
Ahora corre en el navegador con un servidor local de Node (Express + SQLite) que reemplaza al backend Rust de Tauri.

## Requisitos

- Node.js 20.19+ o 22.12+ (con 20.18 funciona, pero Vite muestra un aviso)

## Uso

```bash
npm install
npm run dev        # desarrollo con recarga en caliente → http://localhost:3000
npm run build      # compila el frontend en dist/
npm start          # sirve el build compilado → http://localhost:3000
```

## Datos

Por defecto usa los datos de la carpeta padre (los mismos del `.exe` original):

- `../data/certistudy.db`: banco de preguntas, progreso y tema
- `../imagenes/`: `001p1.png` (`{{img1}}` del enunciado de la pregunta 1) y `001r.png` (respuesta correcta)

Se pueden cambiar con variables de entorno: `PORT`, `CERTISTUDY_DATA_DIR`, `CERTISTUDY_IMAGES_DIR`.

## Documentación

- [docs/funcionalidad.md](docs/funcionalidad.md): funcionalidad completa (pantallas, modos de estudio, calificación, estadísticas, API, base de datos, mapa de archivos y observaciones).

## Estructura

```
server/
  index.js      Express: POST /api/<comando>, /imagenes y el frontend (Vite en dev)
  db.js         conexión, esquema y migraciones (user_version = 5)
  questions.js  banco: CRUD, importar/exportar/agregar JSON
  study.js      historial, racha, objetivo diario, sesiones
  config.js     tema
src/
  main.tsx, App.tsx, index.css, types.ts
  context/    AppContext (sección, tema, modal de configuración)
              StudyContext (banco, sesión de estudio, progreso, toasts)
  lib/        api.ts (llamadas al servidor), content.ts (imágenes/plantillas),
              questions.ts (estadísticas, dificultad), files.ts (descargas / selector de archivo)
  views/      Dashboard, StudyView, SessionSummary, ProgressView
  components/ layout/, modals/, study/ (un componente por tipo de pregunta)
```

## Diferencias con la versión de escritorio

- **Importar**: se elige el JSON con el selector de archivos del navegador.
- **Exportar** preguntas o errores: se descarga a la carpeta de descargas del navegador.
- Al importar, los ids vuelven a empezar en 1 para que coincidan con los nombres de las imágenes.
- `src-tauri/` es la reconstrucción del backend Rust de la versión `.exe`; la versión web no lo usa.
