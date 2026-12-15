import themes from "./themes.json";

export type ColorRole = "bg" | "surface" | "text" | "muted" | "accent" | "accent2" | "line" | "alert";
export type StudioObject = { id: string; kind: "text" | "rect" | "circle" | "line"; x: number; y: number; w: number; h: number; visible: boolean; text?: string; fill?: ColorRole; stroke?: ColorRole; fontSize?: number };
export type StudioStep = { id: string; label: string; patches: { objectId: string; set: Partial<StudioObject> }[]; animations: { objectId: string; effect: string; durationMs: number; delayMs: number; trigger: string; easing: string }[]; notes: string };
export type StudioScene = { schemaVersion: 1; id: string; title: string; templateId: string; themeId: string; width: 1600; height: 900; objects: StudioObject[]; steps: StudioStep[]; notes: string; visibility: "visible" | "hidden" | "reserve"; transition: string; sources?: string[] };
export type StudioDraft = { schemaVersion: 1; slides: StudioScene[] };
export type StudioProject = { id: string; title: string; revision: number; draft: StudioDraft; updated_at: string };

export const studioThemes = themes;
export const defaultTheme = themes[0];
const idPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;
const roles = new Set(Object.keys(defaultTheme.roles));
const transitions = new Set(["cut", "fade", "slide-left", "slide-right", "zoom", "pan", "morph", "crossfade"]);
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

export function newScene(title = "Ny tanke"): StudioScene {
  return { schemaVersion: 1, id: `slide_${crypto.randomUUID().slice(0, 8)}`, title, templateId: "rubrik", themeId: "vagledarlabbet", width: 1600, height: 900,
    objects: [
      { id: "heading", kind: "text", x: 110, y: 170, w: 1380, h: 200, visible: true, text: title, fill: "text", fontSize: 76 },
      { id: "body", kind: "text", x: 115, y: 400, w: 1300, h: 240, visible: true, text: "En tanke som publiken ska förstå", fill: "muted", fontSize: 40 },
    ], steps: [], notes: "", visibility: "visible", transition: "fade" };
}

export function validateDraft(value: unknown): value is StudioDraft {
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.slides) || value.slides.length < 1 || value.slides.length > 300) return false;
  const slideIds = new Set<string>();
  for (const scene of value.slides) {
    if (!isRecord(scene) || scene.schemaVersion !== 1 || typeof scene.id !== "string" || !idPattern.test(scene.id) || slideIds.has(scene.id)) return false;
    slideIds.add(scene.id);
    if (typeof scene.title !== "string" || !scene.title.trim() || scene.title.length > 250 || typeof scene.templateId !== "string" || !idPattern.test(scene.templateId) || typeof scene.themeId !== "string" || !themes.some(t => t.id === scene.themeId) || scene.width !== 1600 || scene.height !== 900 || typeof scene.notes !== "string" || scene.notes.length > 30000 || !["visible", "hidden", "reserve"].includes(String(scene.visibility)) || !transitions.has(String(scene.transition))) return false;
    if (!Array.isArray(scene.objects) || scene.objects.length > 500 || !Array.isArray(scene.steps) || scene.steps.length > 100) return false;
    const objectIds = new Set<string>();
    for (const object of scene.objects) {
      if (!isRecord(object) || typeof object.id !== "string" || !idPattern.test(object.id) || objectIds.has(object.id) || !["text", "rect", "circle", "line"].includes(String(object.kind)) || ![object.x, object.y, object.w, object.h].every(finite) || Number(object.w) < 0 || Number(object.h) < 0 || typeof object.visible !== "boolean") return false;
      if (object.text !== undefined && (typeof object.text !== "string" || object.text.length > 10000)) return false;
      if (object.fill !== undefined && !roles.has(String(object.fill))) return false;
      if (object.stroke !== undefined && !roles.has(String(object.stroke))) return false;
      if (object.fontSize !== undefined && (!finite(object.fontSize) || object.fontSize < 8 || object.fontSize > 220)) return false;
      objectIds.add(object.id);
    }
    for (const step of scene.steps) {
      if (!isRecord(step) || typeof step.id !== "string" || !idPattern.test(step.id) || typeof step.label !== "string" || typeof step.notes !== "string" || !Array.isArray(step.patches) || !Array.isArray(step.animations)) return false;
      for (const patch of step.patches) {
        if (!isRecord(patch) || typeof patch.objectId !== "string" || !objectIds.has(patch.objectId) || !isRecord(patch.set) || !Object.keys(patch.set).length) return false;
        if (Object.keys(patch.set).some(key => !["x", "y", "w", "h", "text", "fill", "stroke", "fontSize", "visible"].includes(key))) return false;
      }
      for (const animation of step.animations) if (!isRecord(animation) || typeof animation.objectId !== "string" || !objectIds.has(animation.objectId) || typeof animation.effect !== "string" || !finite(animation.durationMs) || animation.durationMs < 0 || animation.durationMs > 15000) return false;
    }
  }
  return true;
}

export function audienceDraft(draft: StudioDraft): StudioDraft {
  return {
    schemaVersion: 1,
    slides: draft.slides.filter(scene => scene.visibility === "visible").map(scene => ({
      schemaVersion: 1,
      id: scene.id,
      title: scene.title,
      templateId: scene.templateId,
      themeId: scene.themeId,
      width: 1600,
      height: 900,
      objects: scene.objects.map(({ id, kind, x, y, w, h, visible, text, fill, stroke, fontSize }) =>
        ({ id, kind, x, y, w, h, visible, text, fill, stroke, fontSize })),
      steps: scene.steps.map(step => ({
        id: step.id,
        label: step.label,
        patches: step.patches.map(patch => ({ objectId: patch.objectId, set: { ...patch.set } })),
        animations: step.animations.map(({ objectId, effect, durationMs, delayMs, trigger, easing }) =>
          ({ objectId, effect, durationMs, delayMs, trigger, easing })),
        notes: "",
      })),
      notes: "",
      visibility: "visible",
      transition: scene.transition,
    })),
  };
}

export function sceneAtStep(scene: StudioScene, count: number): StudioScene {
  const objects = scene.objects.map(object => ({ ...object }));
  for (const step of scene.steps.slice(0, Math.max(0, Math.min(count, scene.steps.length)))) for (const patch of step.patches) {
    const object = objects.find(item => item.id === patch.objectId);
    if (object) Object.assign(object, patch.set);
  }
  return { ...scene, objects };
}
