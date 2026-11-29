import PptxGenJS from "pptxgenjs";
import { sceneAtStep, studioThemes, type StudioDraft, type StudioObject, type StudioScene } from "./model";

export type ExportMode = "editable" | "steps" | "visual";
const W = 13.333;
const H = 7.5;
const inch = (px: number) => px / 120;
const hex = (value: string) => value.replace("#", "");

function palette(scene: StudioScene) {
  return (studioThemes.find(theme => theme.id === scene.themeId) ?? studioThemes[0]).roles;
}

function objectSvg(object: StudioObject, colors: ReturnType<typeof palette>) {
  if (!object.visible) return "";
  const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const fill = colors[object.fill ?? "text"];
  if (object.kind === "rect") return `<rect x="${object.x}" y="${object.y}" width="${object.w}" height="${object.h}" fill="${fill}"/>`;
  if (object.kind === "circle") return `<ellipse cx="${object.x + object.w / 2}" cy="${object.y + object.h / 2}" rx="${object.w / 2}" ry="${object.h / 2}" fill="${fill}"/>`;
  if (object.kind === "line") return `<line x1="${object.x}" y1="${object.y}" x2="${object.x + object.w}" y2="${object.y + object.h}" stroke="${colors[object.stroke ?? "line"]}" stroke-width="4"/>`;
  const size = object.fontSize ?? 40;
  const limit = Math.max(1, Math.floor(object.w / (size * 0.55)));
  const lines: string[] = [];
  for (const paragraph of (object.text ?? "").split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      if (line && `${line} ${word}`.length > limit) { lines.push(line); line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  return `<text font-family="Arial, sans-serif" font-size="${size}" fill="${fill}">${lines.filter((_, index) => index * size * 1.2 < object.h).map((line, index) => `<tspan x="${object.x}" y="${object.y + size + index * size * 1.2}">${escape(line)}</tspan>`).join("")}</text>`;
}

function addNative(slide: PptxGenJS.Slide, scene: StudioScene) {
  const colors = palette(scene);
  slide.background = { color: hex(colors.bg) };
  for (const object of scene.objects) {
    if (!object.visible) continue;
    const x = inch(object.x), y = inch(object.y), w = inch(object.w), h = inch(object.h);
    if (object.kind === "text") slide.addText(object.text ?? "", { x, y, w, h, fontFace: "Arial", fontSize: (object.fontSize ?? 40) * 0.75, color: hex(colors[object.fill ?? "text"]), margin: 0, breakLine: false, valign: "middle" });
    if (object.kind === "rect" || object.kind === "circle") slide.addShape(object.kind === "rect" ? "rect" : "ellipse", { x, y, w, h, line: { color: hex(colors[object.stroke ?? object.fill ?? "surface"]) }, fill: { color: hex(colors[object.fill ?? "surface"]) } });
    if (object.kind === "line") slide.addShape("line", { x, y, w, h, line: { color: hex(colors[object.stroke ?? "line"]), width: 2 } });
  }
}

function addVisual(slide: PptxGenJS.Slide, scene: StudioScene) {
  const colors = palette(scene);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="${colors.bg}"/>${scene.objects.map(object => objectSvg(object, colors)).join("")}</svg>`;
  slide.addImage({ data: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, x: 0, y: 0, w: W, h: H });
}

export async function studioPptx(draft: StudioDraft, mode: ExportMode, includeNotes = false): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Vägledarlabbet Presentation Studio";
  pptx.subject = "Presentation skapad i Studio 2.0";
  for (const scene of draft.slides.filter(item => item.visibility === "visible")) {
    const states = mode === "steps" ? Array.from({ length: scene.steps.length + 1 }, (_, i) => sceneAtStep(scene, i)) : [sceneAtStep(scene, scene.steps.length)];
    for (const state of states) {
      const slide = pptx.addSlide();
      if (mode === "visual") addVisual(slide, state);
      else addNative(slide, state);
      if (includeNotes && scene.notes) slide.addNotes(scene.notes);
    }
  }
  const output = await pptx.write({ outputType: "nodebuffer" });
  if (Buffer.isBuffer(output)) return output;
  if (output instanceof ArrayBuffer) return Buffer.from(output);
  throw new Error("PowerPoint-generering gav ett oväntat format.");
}
