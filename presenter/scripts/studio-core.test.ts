import assert from "node:assert/strict";
import JSZip from "jszip";
import { audienceDraft, newScene, sceneAtStep, validateDraft, type StudioDraft } from "../src/lib/studio/model";
import { studioTemplates } from "../src/lib/studio/templates";
import { studioPptx } from "../src/lib/studio/pptx";

async function main() {
  assert.equal(studioTemplates.length, 17);
  for (const template of studioTemplates) {
    assert.ok(validateDraft({ schemaVersion: 1, slides: [template.scene] }), `${template.id} must be valid`);
    assert.deepEqual(sceneAtStep(template.scene, 1), sceneAtStep(template.scene, 1), `${template.id} must be deterministic`);
  }
  const scene = newScene("Test");
  scene.objects.push({ id: "later", kind: "text", x: 100, y: 650, w: 1000, h: 90, visible: false, text: "Klicksteg", fill: "accent", fontSize: 36 });
  scene.steps.push({ id: "click_1", label: "Visa", patches: [{ objectId: "later", set: { visible: true } }], animations: [], notes: "Säg detta." });
  scene.notes = "Föreläsarmanus";
  const draft: StudioDraft = { schemaVersion: 1, slides: [scene] };
  assert.ok(validateDraft(draft));
  assert.equal(sceneAtStep(scene, 0).objects.find(item => item.id === "later")?.visible, false);
  assert.equal(sceneAtStep(scene, 1).objects.find(item => item.id === "later")?.visible, true);
  assert.equal(scene.objects.find(item => item.id === "later")?.visible, false, "rendering may not mutate source");
  const hidden = { ...newScene("Internt material"), id: "slide_hidden", visibility: "hidden" as const, notes: "Dolt manus" };
  const publicInput = { schemaVersion: 1 as const, slides: [
    { ...scene, internalInstruction: "Får inte skickas", objects: [{ ...scene.objects[0], internalData: "Privat" }, ...scene.objects.slice(1)] },
    hidden,
  ] };
  assert.ok(validateDraft(publicInput));
  const published = audienceDraft(publicInput);
  assert.equal(published.slides.length, 1);
  assert.equal(published.slides[0].notes, "");
  assert.equal(published.slides[0].steps[0].notes, "");
  assert.doesNotMatch(JSON.stringify(published), /Får inte skickas|Privat|Internt material|Föreläsarmanus|Säg detta/);
  for (const mode of ["editable", "steps", "visual"] as const) {
    const buffer = await studioPptx(draft, mode);
    const archive = await JSZip.loadAsync(buffer);
    const slides = Object.keys(archive.files).filter(path => /^ppt\/slides\/slide\d+\.xml$/.test(path));
    assert.equal(slides.length, mode === "steps" ? 2 : 1, `${mode} slide count`);
    assert.ok(archive.file("ppt/presentation.xml"), `${mode} is a PPTX package`);
    const notesXml = await Promise.all(Object.keys(archive.files).filter(path => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(path)).map(path => archive.file(path)!.async("string")));
    assert.doesNotMatch(notesXml.join(""), /Föreläsarmanus|Säg detta/, "speaker notes are excluded by default");
    if (mode === "editable") {
      const xml = await archive.file(slides[0])!.async("string");
      assert.match(xml, /Test/);
      assert.match(xml, /Klicksteg/);
    }
  }
  const withNotes = await JSZip.loadAsync(await studioPptx(draft, "editable", true));
  const notesPath = Object.keys(withNotes.files).find(path => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(path));
  assert.ok(notesPath, "optional speaker notes are included");
  assert.match(await withNotes.file(notesPath)!.async("string"), /Föreläsarmanus/);
  console.log("Studio model, 17 fixtures, click state and 3 PPTX packages: OK");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
