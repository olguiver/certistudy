// Servidor local de CertiStudy: API (SQLite) + imágenes + frontend React.
//
//   npm run dev    → frontend con recarga en caliente (Vite en modo middleware)
//   npm start      → sirve el build de producción (dist/)
//
// Variables de entorno opcionales:
//   PORT                    puerto (por defecto 3000)
//   CERTISTUDY_DATA_DIR     carpeta con certistudy.db (por defecto ../data)
//   CERTISTUDY_IMAGES_DIR   carpeta de imágenes      (por defecto ../imagenes)

import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { AppError, openDatabase } from "./db.js";
import { configCommands } from "./config.js";
import { questionCommands } from "./questions.js";
import { studyCommands } from "./study.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isProd = process.argv.includes("--prod");
const port = Number(process.env.PORT ?? 3000);
const dataDir = path.resolve(process.env.CERTISTUDY_DATA_DIR ?? path.join(rootDir, "..", "data"));
const imagesDir = path.resolve(process.env.CERTISTUDY_IMAGES_DIR ?? path.join(rootDir, "..", "imagenes"));

const db = openDatabase(dataDir);

const commands = {
  ...configCommands,
  ...questionCommands,
  ...studyCommands,
  get_images_dir: () => "/imagenes",
  // Ruta absoluta en disco de la carpeta de imágenes (para herramientas externas que copian archivos).
  get_images_path: () => ({ imagesDir }),
};

const app = express();
app.use(express.json({ limit: "50mb" }));

// Cada comando se expone como POST /api/<comando> con sus argumentos en el body.
app.post("/api/:command", (req, res) => {
  const handler = commands[req.params.command];
  if (!handler) return res.status(404).json({ error: `Comando desconocido: ${req.params.command}` });
  try {
    res.json({ result: handler(db, req.body ?? {}) ?? null });
  } catch (err) {
    if (!(err instanceof AppError)) console.error(err);
    res.status(err instanceof AppError ? 400 : 500).json({ error: err.message });
  }
});

app.use("/imagenes", express.static(imagesDir));

if (isProd) {
  const distDir = path.join(rootDir, "dist");
  app.use(express.static(distDir));
  app.get("/{*splat}", (_req, res) => res.sendFile(path.join(distDir, "index.html")));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: rootDir,
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
}

app.listen(port, () => {
  console.log(`CertiStudy listo en http://localhost:${port}`);
  console.log(`  Base de datos: ${path.join(dataDir, "certistudy.db")}`);
  console.log(`  Imágenes:      ${imagesDir}`);
});
