import { type StudioScene } from "./model";
import aiDemo from "./fixtures/ai-demo.json";
import avslut from "./fixtures/avslut.json";
import citat from "./fixtures/citat.json";
import dialog from "./fixtures/dialog.json";
import dilemma from "./fixtures/dilemma.json";
import ekosystem from "./fixtures/ekosystem.json";
import forskning from "./fixtures/forskning.json";
import fraga from "./fixtures/fraga.json";
import hjul from "./fixtures/hjul.json";
import kapitel from "./fixtures/kapitel.json";
import natverk from "./fixtures/natverk.json";
import nyckeltal from "./fixtures/nyckeltal.json";
import oversikt from "./fixtures/oversikt.json";
import scenario from "./fixtures/scenario.json";
import studentberattelse from "./fixtures/studentberattelse.json";
import titel from "./fixtures/titel.json";
import venn from "./fixtures/venn.json";

const examples = [aiDemo, avslut, citat, dialog, dilemma, ekosystem, forskning, fraga, hjul, kapitel, natverk, nyckeltal, oversikt, scenario, studentberattelse, titel, venn];
export const studioTemplates = examples.map(example => ({ id: example.templateId, name: example.title, scene: example as StudioScene }));
export function sceneFromTemplate(templateId: string): StudioScene | null {
  const template = studioTemplates.find(item => item.id === templateId);
  return template ? { ...structuredClone(template.scene), id: `slide_${crypto.randomUUID().slice(0, 8)}` } : null;
}
