import { useMemo, useState, type DragEvent } from "react";
import { nl2br, parseTemplate } from "../../lib/content";
import { parseDragPositions } from "../../lib/questions";
import type { Pregunta } from "../../types";
import { sectionTitleClass } from "./shared";

interface Props {
  pregunta: Pregunta;
  /** hueco -> Id de la respuesta colocada */
  placed: Record<string, number>;
  onPlace: (num: string, id: number) => void;
  onClear: (num: string) => void;
  disabled: boolean;
}

/**
 * Tablero compartido de DragAndDrop: columna de opciones y plantilla con huecos.
 * Se puede arrastrar (HTML5) o hacer clic en una opción y luego en el hueco.
 */
export default function DragDropBoard({ pregunta, placed, onPlace, onClear, disabled }: Props) {
  const templateParts = useMemo(() => parseTemplate(pregunta.DragAndDrop), [pregunta.DragAndDrop]);
  // Sin ningún hueco en la plantilla se generan huecos automáticos numerados "1", "2"…
  const autoSlots = useMemo(() => {
    if (templateParts.some((p) => p.type === "field")) return null;
    const rs = pregunta.Respuestas;
    const maxPos = Math.max(0, ...rs.flatMap((r) => parseDragPositions(r.Drag).map(Number)));
    const correctas = rs.filter((r) => r.Correcto === true).length;
    const n = Math.max(1, maxPos || correctas || rs.length);
    return Array.from({ length: n }, (_, i) => String(i + 1));
  }, [templateParts, pregunta.Respuestas]);
  const byId = useMemo(
    () => new Map(pregunta.Respuestas.map((r) => [r.Id, r])),
    [pregunta.Respuestas],
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  function handleDrop(num: string, e: DragEvent) {
    e.preventDefault();
    setHovered(null);
    if (disabled) return;
    const raw = e.dataTransfer.getData("text/plain");
    if (raw === "") return;
    const id = Number(raw);
    if (byId.has(id)) onPlace(num, id);
  }

  function toggleSelected(id: number) {
    if (disabled) return;
    setSelected((s) => (s === id ? null : id));
  }

  function handleSlotClick(num: string) {
    if (disabled) return;
    if (selected != null) {
      onPlace(num, selected);
      setSelected(null);
    } else if (placed[num] != null) {
      onClear(num);
    }
  }

  function renderSlot(num: string, key: string | number) {
    return (
      <button
        type="button"
        key={key}
        disabled={disabled}
        title={placed[num] != null && !disabled ? "Clic para quitar" : undefined}
        onClick={() => handleSlotClick(num)}
        onDragEnter={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          setHovered(num);
        }}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          setHovered(num);
        }}
        onDragLeave={() => setHovered((h) => (h === num ? null : h))}
        onDrop={(e) => handleDrop(num, e)}
        className={`mx-1 inline-flex min-h-8.5 min-w-35 items-center justify-center rounded-lg border-2 border-dashed px-2 align-middle text-[13px] font-medium text-primary transition-colors ${hovered === num ? "border-primary bg-primary/15" : "border-primary/50 bg-primary/5"} ${disabled ? "cursor-default" : "cursor-pointer"}`}
      >
        {placed[num] != null ? (byId.get(placed[num])?.Respuesta ?? "") : ""}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:flex-row">
      <div className="w-full shrink-0 md:w-56">
        <div className={sectionTitleClass}>Opciones</div>
        {!disabled && (
          <p className="-mt-2 mb-3 text-[11px] text-foreground/40">
            Arrastra cada opción a su hueco, o haz clic en una opción y luego en el hueco. Clic en
            un hueco lleno para vaciarlo.
          </p>
        )}
        {pregunta.Respuestas.map((r) => (
          <div
            key={r.Id}
            role="button"
            tabIndex={disabled ? -1 : 0}
            draggable={!disabled}
            aria-pressed={selected === r.Id}
            aria-disabled={disabled}
            onClick={() => toggleSelected(r.Id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleSelected(r.Id);
              }
            }}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", String(r.Id));
              e.dataTransfer.effectAllowed = "move";
            }}
            className={`mb-2 block w-full select-none rounded-lg border-[1.5px] border-primary/40 bg-primary/10 px-3 py-2 text-left text-[13px] font-medium text-primary transition-transform focus-visible:outline-2 focus-visible:outline-primary ${disabled ? "cursor-default opacity-70" : "cursor-grab active:scale-[1.02] active:cursor-grabbing"} ${selected === r.Id ? "ring-2 ring-primary" : ""}`}
          >
            {r.Respuesta}
          </div>
        ))}
      </div>
      <div className="flex-1 text-[15px] leading-relaxed text-foreground/90">
        {autoSlots ? (
          <>
            {pregunta.DragAndDrop.trim() !== "" && (
              <div
                className="mb-3"
                dangerouslySetInnerHTML={{ __html: nl2br(pregunta.DragAndDrop) }}
              />
            )}
            <p className="mb-3 text-[11px] text-foreground/40">
              Esta pregunta no tiene plantilla de huecos: ordena las opciones según el área de
              respuesta de la imagen.
            </p>
            <div className="flex flex-col gap-3">
              {autoSlots.map((num) => (
                <div key={num} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-[13px] text-foreground/60">Hueco {num}</span>
                  {renderSlot(num, num)}
                </div>
              ))}
            </div>
          </>
        ) : (
          templateParts.map((part, i) =>
            part.type === "text" ? (
              <span key={i} dangerouslySetInnerHTML={{ __html: nl2br(part.value) }} />
            ) : (
              renderSlot(part.num, i)
            ),
          )
        )}
      </div>
    </div>
  );
}
