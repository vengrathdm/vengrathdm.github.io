import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, RotateCcw, Save, X } from "lucide-react";
import { getAssetBlob, loadProjectById, loadRuntimeSnapshotLocally, listRuntimeSaveSlots, saveRuntimeSnapshotLocally, type RuntimeSaveSlotSummary } from "./browser-storage";
import { advanceRuntime, selectRuntimeChoice, startRuntime, type RuntimeStep } from "./runtime-engine";
import { createRuntimeSnapshot, restoreRuntimeSnapshot } from "./runtime-snapshot";
import { isProject } from "./project";
import { initializeRuntimeState, type RuntimeState } from "./state-engine";
import type { Subscene, VNovelProject } from "./types";

type Media = { background: string; cg: string; sprites: Array<{ id: string; name: string; url: string; position: "left" | "center" | "right"; layer: number; expression: string }>; overlays: string[] };
const emptyMedia: Media = { background: "", cg: "", sprites: [], overlays: [] };

export default function StandalonePlayer({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<VNovelProject | null>(null);
  const [sceneId, setSceneId] = useState("");
  const [subsceneIndex, setSubsceneIndex] = useState(0);
  const [runtimeState, setRuntimeState] = useState<RuntimeState | null>(null);
  const [selectedChoiceId, setSelectedChoiceId] = useState("");
  const [terminal, setTerminal] = useState("");
  const [error, setError] = useState("");
  const [media, setMedia] = useState<Media>(emptyMedia);
  const [slotId, setSlotId] = useState("slot-1");
  const [slots, setSlots] = useState<RuntimeSaveSlotSummary[]>([]);
  const [notice, setNotice] = useState("Loading game…");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void loadProjectById(projectId).then(saved => {
      if (!active) return;
      if (!saved || !isProject(saved)) throw new Error("This project is unavailable or failed validation in this browser profile.");
      setProject(saved);
      const firstScene = saved.scenes[0];
      if (!firstScene) throw new Error("This project has no Game Scenes.");
      const started = startRuntime(saved, firstScene.id);
      if (started.kind !== "scene") throw new Error(started.kind === "stopped" ? started.message : "The game could not start.");
      setSceneId(started.sceneId);
      setSubsceneIndex(started.subsceneIndex);
      setRuntimeState(started.state);
      setNotice("Game ready");
      setReady(true);
    }).catch(reason => { if (active) { setError(reason instanceof Error ? reason.message : "The game could not be loaded."); setReady(true); } });
    return () => { active = false; };
  }, [projectId]);

  const scene = project?.scenes.find(item => item.id === sceneId);
  const subscene: Subscene | undefined = scene?.subscenes[subsceneIndex];
  const currentState = runtimeState ?? (project ? initializeRuntimeState(project) : null);
  const selectedChoice = subscene ? currentState?.selectedChoices[subscene.id] ?? selectedChoiceId : "";

  useEffect(() => {
    if (!project?.projectId) return;
    let active = true;
    void listRuntimeSaveSlots(project.projectId).then(result => { if (active) setSlots(result); }).catch(() => undefined);
    return () => { active = false; };
  }, [project?.projectId]);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    setMedia(emptyMedia);
    if (!project || !subscene) return () => { cancelled = true; };
    const loadImage = async (assetId?: string) => {
      if (!assetId) return "";
      const blob = await getAssetBlob(assetId, project.projectId);
      if (!blob || cancelled) return "";
      const url = URL.createObjectURL(blob);
      urls.push(url);
      return url;
    };
    void (async () => {
      try {
        const background = await loadImage(subscene.backgroundAssetId);
        const cg = await loadImage(subscene.cgAssetId);
        const stages = (subscene.characterStages ?? []).filter(stage => stage.visible !== false);
        const sprites = await Promise.all(stages.map(async (stage, index) => {
          const character = project.characters.find(item => item.id === stage.characterId);
          const expression = stage.expression ?? character?.defaultExpression ?? "neutral";
          const expressionSprite = character?.expressions?.find(item => item.name === expression)?.spriteAssetId;
          const spriteId = stage.spriteAssetId ?? expressionSprite ?? character?.spriteAssetIds?.[0];
          const url = await loadImage(spriteId);
          const fallback = subscene.characterAssetId && stages.length === 0 ? await loadImage(subscene.characterAssetId) : "";
          return { id: `${stage.characterId}-${index}`, name: character?.name ?? "Character", url: url || fallback, position: stage.position ?? (stages.length === 1 ? "center" : index === 0 ? "left" : "right"), layer: stage.layer ?? index, expression };
        }));
        const overlays = await Promise.all((subscene.overlayAssetIds ?? []).map(loadImage));
        if (!cancelled) setMedia({ background, cg, sprites: sprites.filter(item => item.url), overlays: overlays.filter(Boolean) });
      } catch (reason) {
        if (!cancelled) setNotice(`Some scene artwork could not be loaded: ${reason instanceof Error ? reason.message : "missing media"}`);
      }
    })();
    return () => { cancelled = true; urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [project, subscene?.id]);

  const backgroundStyle = useMemo(() => media.background ? { backgroundImage: `linear-gradient(180deg,#10131b22,#10131b66),url("${media.background}")` } : undefined, [media.background]);

  function restart() {
    if (!project?.scenes[0]) return;
    const result = startRuntime(project, project.scenes[0].id);
    if (result.kind === "scene") {
      setSceneId(result.sceneId); setSubsceneIndex(result.subsceneIndex); setRuntimeState(result.state);
      setSelectedChoiceId(""); setTerminal(""); setNotice("Game restarted");
    }
  }
  function advance() {
    if (!project || !scene || !currentState || (subscene?.type === "choice" && !selectedChoice)) return;
    try {
      const result: RuntimeStep = advanceRuntime(project, scene.id, subsceneIndex, currentState);
      setRuntimeState(result.state);
      if (result.kind === "scene") {
        setSceneId(result.sceneId); setSubsceneIndex(result.subsceneIndex); setSelectedChoiceId("");
        setNotice(result.sceneId !== scene.id ? `Entered ${project.scenes.find(item => item.id === result.sceneId)?.name ?? "next Game Scene"}` : "Continuing");
      } else {
        setTerminal(result.kind === "end" ? "End Game" : result.message);
        setNotice(result.kind === "end" ? "Story completed" : "Story stopped");
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Runtime error"); }
  }
  async function saveSlot() {
    if (!project || !project.projectId || !currentState || !scene) return;
    try {
      const snapshot = createRuntimeSnapshot(project, scene.id, subsceneIndex, currentState);
      await saveRuntimeSnapshotLocally(project.projectId, slotId, snapshot);
      setSlots(await listRuntimeSaveSlots(project.projectId));
      setNotice(`Saved ${slotId.replace("slot-", "Slot ")}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Save failed"); }
  }
  async function loadSlot() {
    if (!project?.projectId) return;
    try {
      const snapshot = await loadRuntimeSnapshotLocally(project.projectId, slotId);
      if (!snapshot) { setNotice(`No data in ${slotId.replace("slot-", "Slot ")}`); return; }
      const restored = restoreRuntimeSnapshot(project, snapshot);
      setSceneId(restored.sceneId); setSubsceneIndex(restored.subsceneIndex); setRuntimeState(restored.state);
      setSelectedChoiceId(restored.subsceneId ? restored.state.selectedChoices[restored.subsceneId] ?? "" : "");
      setTerminal(""); setNotice(`Loaded ${slotId.replace("slot-", "Slot ")}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Load failed"); }
  }
  function choose(optionId: string) {
    if (!project || !subscene || !currentState || selectedChoice) return;
    try {
      const next = selectRuntimeChoice(project, currentState, subscene.id, optionId);
      setRuntimeState(next); setSelectedChoiceId(optionId);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Choice selection failed"); }
  }

  if (!ready) return <main className="standalone-player"><p className="standalone-status">Loading game…</p></main>;
  if (error && !project) return <main className="standalone-player"><section className="standalone-message"><h1>Unable to open game</h1><p>{error}</p><a href={window.location.pathname}>Return to VNovel Maker</a></section></main>;
  if (!project) return null;
  return <main className="standalone-player">
    <header className="standalone-header"><div><span className="eyebrow">STANDALONE PLAYER</span><h1>{project.name}</h1></div><div className="standalone-actions"><label className="standalone-slot"><span>Save slot</span><select aria-label="Player save slot" value={slotId} onChange={event => setSlotId(event.target.value)}>{[1,2,3].map(slot => <option key={slot} value={`slot-${slot}`}>Slot {slot}{slots.some(item => item.slotId === `slot-${slot}`) ? " · saved" : ""}</option>)}</select></label><button onClick={() => void saveSlot()} disabled={!scene || Boolean(terminal)}><Save size={14}/> Save</button><button onClick={() => void loadSlot()}><RotateCcw size={14}/> Load</button><a href={window.location.pathname} aria-label="Return to editor"><ArrowLeft size={15}/> Editor</a></div></header>
    {error && <p className="standalone-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={14}/></button></p>}
    {terminal ? <section className="standalone-message"><span className="eyebrow">STORY FINISHED</span><h2>{terminal}</h2><p>{notice}</p><button className="standalone-primary" onClick={restart}><RotateCcw size={15}/> Restart story</button></section> : <section className="standalone-game" aria-label="Visual novel player">
      <div className={`standalone-stage transition-${subscene?.transition ?? "cut"}`} style={backgroundStyle}>
        {media.sprites.map(sprite => <img key={sprite.id} className={`preview-sprite-image position-${sprite.position}`} style={{ zIndex: sprite.layer }} src={sprite.url} alt={sprite.name} title={`${sprite.name} · ${sprite.expression}`}/>)}
        {media.cg && <img className="preview-cg-image" src={media.cg} alt="Scene illustration"/>}
        {media.overlays.map((url,index) => <img key={url} className="preview-overlay-image" style={{ zIndex: 4 + index }} src={url} alt="Scene overlay"/>)}
        <div className="standalone-dialogue"><strong>{subscene?.speaker || "Narrator"}</strong><p>{subscene?.text || "Continue to progress the story."}</p>
          {subscene?.type === "choice" && <div className="player-choices">{subscene.options.map(option => <button key={option.id} disabled={Boolean(selectedChoice)} className={selectedChoice === option.id ? "selected-choice" : ""} onClick={() => choose(option.id)}>{option.text}</button>)}</div>}
        </div>
      </div>
      <div className="standalone-footer"><span>{scene?.name ?? "Game Scene"} · Sub-scene {subsceneIndex + 1} / {scene?.subscenes.length ?? 0}</span><button className="standalone-primary" onClick={advance} disabled={subscene?.type === "choice" && !selectedChoice}>Continue <ChevronRight size={15}/></button></div>
    </section>}
    <section className="standalone-state"><strong>Story state</strong>{project.variables.map(variable => <span key={variable.id}>{variable.name}: {String(currentState?.variables[variable.id] ?? variable.initialValue)}</span>)}{project.characters.map(character => <span key={character.id}>{character.name}: {currentState?.dispositions[character.id] ?? character.disposition}</span>)}</section>
    <footer className="standalone-notice" role="status">{notice}</footer>
  </main>;
}
