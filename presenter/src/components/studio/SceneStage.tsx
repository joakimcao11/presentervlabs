"use client";
import { sceneAtStep, studioThemes, type StudioScene } from "@/lib/studio/model";

export function SceneStage({ scene, step = 0, onClick }: { scene: StudioScene; step?: number; onClick?: () => void }) {
  const shown = sceneAtStep(scene, step);
  const colors = (studioThemes.find(theme => theme.id === scene.themeId) ?? studioThemes[0]).roles;
  const currentStep = step > 0 ? scene.steps[step - 1] : null;
  const animations = new Map(currentStep?.animations.map(item => [item.objectId, item]) ?? []);
  const effectName: Record<string, string> = { "fade-in": "studioFadeIn", "word-reveal": "studioReveal", "line-draw": "studioReveal", "scale-in": "studioScaleIn" };
  const transitionName: Record<string, string> = { fade: "studioFadeIn", "slide-left": "studioSlideLeft", "slide-right": "studioSlideRight", zoom: "studioScaleIn", pan: "studioPan", crossfade: "studioFadeIn" };
  return (
    <div className="studio-stage" onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined} aria-label={onClick ? "Nästa klicksteg" : undefined}>
      <svg key={scene.id} viewBox="0 0 1600 900" aria-label={scene.title} role="img" style={{ background: colors.bg, animation: transitionName[scene.transition] ? `${transitionName[scene.transition]} 450ms ease-out both` : undefined }}>
        {shown.objects.filter(object => object.visible).map(object => {
          const animation = animations.get(object.id);
          const name = animation && effectName[animation.effect];
          const style = animation && name ? { animation: `${name} ${animation.durationMs}ms ${animation.easing} ${animation.delayMs}ms both` } : undefined;
          if (object.kind === "rect") return <rect key={`${object.id}-${step}`} style={style} x={object.x} y={object.y} width={object.w} height={object.h} fill={colors[object.fill ?? "surface"]} />;
          if (object.kind === "circle") return <ellipse key={`${object.id}-${step}`} style={style} cx={object.x + object.w / 2} cy={object.y + object.h / 2} rx={object.w / 2} ry={object.h / 2} fill={colors[object.fill ?? "accent"]} />;
          if (object.kind === "line") return <line key={`${object.id}-${step}`} style={style} x1={object.x} y1={object.y} x2={object.x + object.w} y2={object.y + object.h} stroke={colors[object.stroke ?? "line"]} strokeWidth="4" />;
          return <foreignObject key={`${object.id}-${step}`} style={style} x={object.x} y={object.y} width={object.w} height={object.h}><div style={{ color: colors[object.fill ?? "text"], fontSize: object.fontSize ?? 40, fontFamily: "Arial, sans-serif", whiteSpace: "pre-wrap", overflow: "hidden", lineHeight: 1.2 }}>{object.text}</div></foreignObject>;
        })}
      </svg>
    </div>
  );
}
