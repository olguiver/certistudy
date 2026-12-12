/** Descarga un texto como archivo (va a la carpeta de descargas del navegador). */
export function downloadTextFile(content: string, fileName: string, mimeType = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Abre el selector de archivos y devuelve el texto del archivo elegido,
 * o null si el usuario cancela.
 */
export function pickTextFile(accept: string): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(resolve, () => reject("No se pudo leer el archivo seleccionado."));
    });
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}
