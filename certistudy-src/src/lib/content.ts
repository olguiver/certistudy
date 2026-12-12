// Ruta base de las imágenes que sirve el servidor ("/imagenes"); se fija al cargar el banco.
let imagesDir = "";

export function setImagesDir(dir: string) {
  imagesDir = dir;
}

/** 1 → "001" (las imágenes se nombran con el id a 3 dígitos). */
function padId(id: number | string) {
  return String(id).padStart(3, "0");
}

function imageSrc(file: string) {
  return imagesDir ? `${imagesDir}/${file}` : file;
}

/** Reemplaza {{imgN}} por <img> apuntando a imagenes/{id}{sufijo}{N}.png */
export function renderImages(html: string, id: number | string, suffix: string) {
  return html.replace(
    /\{\{img(\d+)\}\}/g,
    (_, n) =>
      `<img src="${imageSrc(`${padId(id)}${suffix}${n}.png`)}" alt="Imagen ${n}" loading="lazy" />`,
  );
}

export function nl2br(text: string) {
  return text.replace(/\n/g, "<br />");
}

/** Imagen con la respuesta correcta: imagenes/{id}r.png */
export function answerImageSrc(id: number | string) {
  return imageSrc(`${padId(id)}r.png`);
}

export type TemplatePart =
  | { type: "text"; value: string }
  | { type: "field"; num: string };

/** Divide una plantilla en texto y huecos {{dropN}} / {{dragN}}. */
export function parseTemplate(template: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  const re = /\{\{(?:drop|drag)(\d+)\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(template))) {
    if (m.index > last) parts.push({ type: "text", value: template.slice(last, m.index) });
    parts.push({ type: "field", num: m[1] });
    last = re.lastIndex;
  }
  if (last < template.length) parts.push({ type: "text", value: template.slice(last) });
  return parts;
}
