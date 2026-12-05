import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Download, RotateCcw, Save, Upload, X } from "lucide-react";
import { getAssetBlob, loadProjectById, loadRuntimeSnapshotLocally, listRuntimeSaveSlots, saveRuntimeSnapshotLocally, type RuntimeSaveSlotSummary } from "./browser-storage";
import { advanceRuntime, evaluateChoiceAvailability, selectRuntimeChoice, startRuntime, type RuntimeStep } from "./runtime-engine";
import { createRuntimeSnapshot, restoreRuntimeSnapshot } from "./runtime-snapshot";
import { isProject } from "./project";
import { initializeRuntimeState, type RuntimeState } from "./state-engine";
import { readPlayableBundle } from "./playable-bundle";
import type { Subscene, VNovelProject } from "./types";

type StageEntrance = "none" | "fade" | "reveal-left" | "reveal-right" | "rise";
type Media = { background: string; cg: string; sprites: Array<{ id: string; name: string; url: string; position: "left" | "center" | "right"; layer: number; expression: string; entrance: StageEntrance }>; overlays: Array<{ id: string; name: string; url: string }> };
const emptyMedia: Media = { background: "", cg: "", sprites: [], overlays: [] };


/** Player-owned audio channels with per-channel crossfades and persistent looping tracks. */
function StandaloneAudio({ projectId, assets, subscene, playing, musicVolume, ambienceVolume, onError }: {
  projectId?: string;
  assets?: Map<string, Blob>;
  subscene?: Subscene;
  playing: boolean;
  musicVolume: number;
  ambienceVolume: number;
  onError: (message: string) => void;
}) {
  type LoopChannel = { audio: HTMLAudioElement; assetId: string };
  const channels = useRef<{ music?: LoopChannel; ambience?: LoopChannel; oneShots: HTMLAudioElement[] }>({ oneShots: [] });
  const urls = useRef(new Map<string, string>());
  const fadeTimers = useRef(new Map<HTMLAudioElement, number>());

  const fadeTo = (audio: HTMLAudioElement, target: number, duration = 420) => new Promise<void>(resolve => {
    const previous = fadeTimers.current.get(audio);
    if (previous !== undefined) window.clearInterval(previous);
    const startVolume = audio.volume;
    const startedAt = performance.now();
    if (duration <= 0 || Math.abs(startVolume - target) < 0.01) {
      audio.volume = target;
      fadeTimers.current.delete(audio);
      resolve();
      return;
    }
    const timer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / duration);
      audio.volume = startVolume + (target - startVolume) * progress;
      if (progress >= 1) {
        window.clearInterval(timer);
        if (fadeTimers.current.get(audio) === timer) fadeTimers.current.delete(audio);
        resolve();
      }
    }, 20);
    fadeTimers.current.set(audio, timer);
  });

  useEffect(() => {
    let cancelled = false;
    const getUrl = async (assetId?: string) => {
      if (!assetId) return "";
      const cached = urls.current.get(assetId);
      if (cached) return cached;
      const blob = assets?.get(assetId) ?? (projectId ? await getAssetBlob(assetId, projectId) : undefined);
      if (!blob) throw new Error(`Audio asset "${assetId}" is missing`);
      const url = URL.createObjectURL(blob);
      urls.current.set(assetId, url);
      return url;
    };
    const stop = (channel: "music" | "ambience") => {
      const current = channels.current[channel];
      if (!current) return;
      void fadeTo(current.audio, 0).then(() => {
        if (channels.current[channel] === current) {
          current.audio.pause();
          current.audio.currentTime = 0;
          channels.current[channel] = undefined;
        }
      });
    };
    const replace = async (channel: "music" | "ambience", assetId: string | undefined, volume: number) => {
      if (!assetId) { stop(channel); return; }
      const url = await getUrl(assetId);
      if (cancelled) return;
      const previous = channels.current[channel];
      if (previous?.assetId === assetId && !previous.audio.ended) {
        await fadeTo(previous.audio, volume);
        return;
      }
      const next: LoopChannel = { assetId, audio: new Audio(url) };
      next.audio.loop = true;
      next.audio.volume = 0;
      channels.current[channel] = next;
      try {
        await next.audio.play();
        if (cancelled) { next.audio.pause(); return; }
        const fades = [fadeTo(next.audio, volume)];
        if (previous) fades.push(fadeTo(previous.audio, 0));
        await Promise.all(fades);
        if (previous && channels.current[channel] === next) {
          previous.audio.pause();
          previous.audio.currentTime = 0;
        }
      } catch (reason) {
        if (channels.current[channel] === next) channels.current[channel] = previous;
        next.audio.pause();
        throw reason;
      }
    };
    const oneShot = async (assetId?: string) => {
      if (!assetId) return;
      const url = await getUrl(assetId);
      if (cancelled) return;
      const audio = new Audio(url);
      audio.volume = 0.8;
      channels.current.oneShots.push(audio);
      audio.addEventListener("ended", () => {
        channels.current.oneShots = channels.current.oneShots.filter(item => item !== audio);
      }, { once: true });
      await audio.play();
    };
    if (!playing || !subscene) {
      stop("music");
      stop("ambience");
      channels.current.oneShots.forEach(audio => audio.pause());
      channels.current.oneShots = [];
      return () => { cancelled = true; };
    }
    void (async () => {
      try {
        if (subscene.musicMode === "stop") stop("music");
        else if (subscene.musicMode === "replace") await replace("music", subscene.musicAssetId, musicVolume);
        else if (channels.current.music) await fadeTo(channels.current.music.audio, musicVolume);
        if (subscene.ambienceMode === "stop") stop("ambience");
        else if (subscene.ambienceMode === "replace") await replace("ambience", subscene.ambienceAssetId, ambienceVolume);
        else if (channels.current.ambience) await fadeTo(channels.current.ambience.audio, ambienceVolume);
        await Promise.all([oneShot(subscene.sfxAssetId), oneShot(subscene.voiceoverAssetId)]);
      } catch (reason) {
        if (!cancelled) onError(`Audio playback: ${reason instanceof Error ? reason.message : "playback unavailable"}`);
      }
    })();
    return () => { cancelled = true; };
  }, [playing, projectId, assets, subscene?.id]);

  useEffect(() => {
    const music = channels.current.music;
    const ambience = channels.current.ambience;
    if (music) void fadeTo(music.audio, musicVolume);
    if (ambience) void fadeTo(ambience.audio, ambienceVolume);
  }, [musicVolume, ambienceVolume]);

  useEffect(() => () => {
    const current = channels.current;
    fadeTimers.current.forEach(timer => window.clearInterval(timer));
    fadeTimers.current.clear();
    [current.music?.audio, current.ambience?.audio, ...current.oneShots].forEach(audio => audio?.pause());
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
  }, []);
  return null;
}

export default function StandalonePlayer({ projectId }: { projectId?: string }) {
  const [project, setProject] = useState<VNovelProject | null>(null);
  const [bundleAssets, setBundleAssets] = useState<Map<string, Blob>>(new Map());
  const bundleInputRef = useRef<HTMLInputElement>(null);
  const saveInputRef = useRef<HTMLInputElement>(null);
  const dialogueTimerRef = useRef<number | null>(null);
  const [sceneId, setSceneId] = useState("");
  const [subsceneIndex, setSubsceneIndex] = useState(0);
  const [runtimeState, setRuntimeState] = useState<RuntimeState | null>(null);
  const [visibleTextLength, setVisibleTextLength] = useState(0);
  const [musicVolume, setMusicVolume] = useState(0.65);
  const [ambienceVolume, setAmbienceVolume] = useState(0.45);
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
    if (!projectId) { setNotice("Choose a portable VNovel ZIP bundle to start playing."); setReady(true); return () => { active = false; }; }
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
  const choiceAvailability = subscene?.type === "choice" && currentState ? evaluateChoiceAvailability(project!, subscene, currentState) : undefined;
  const visibleChoiceOptions = choiceAvailability?.kind === "ok" && subscene?.type === "choice" ? subscene.options.filter(option => choiceAvailability.available.some(item => item.id === option.id) || selectedChoice === option.id) : [];
  const dialogueText = subscene?.text || "Continue to progress the story.";
  const dialogueCharacters = Array.from(dialogueText);
  const dialogueComplete = visibleTextLength >= dialogueCharacters.length;

  useEffect(() => {
    if (dialogueTimerRef.current !== null) {
      window.clearInterval(dialogueTimerRef.current);
      dialogueTimerRef.current = null;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVisibleTextLength(dialogueCharacters.length);
      return;
    }
    setVisibleTextLength(0);
    if (!dialogueCharacters.length) return;
    let visible = 0;
    const timer = window.setInterval(() => {
      visible = Math.min(visible + 2, dialogueCharacters.length);
      setVisibleTextLength(visible);
      if (visible >= dialogueCharacters.length) {
        window.clearInterval(timer);
        if (dialogueTimerRef.current === timer) dialogueTimerRef.current = null;
      }
    }, 28);
    dialogueTimerRef.current = timer;
    return () => {
      window.clearInterval(timer);
      if (dialogueTimerRef.current === timer) dialogueTimerRef.current = null;
    };
  }, [subscene?.id, dialogueText]);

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
      const blob = bundleAssets.get(assetId) ?? (project.projectId ? await getAssetBlob(assetId, project.projectId) : undefined);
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
          return { id: `${stage.characterId}-${index}`, name: character?.name ?? "Character", url: url || fallback, position: stage.position ?? (stages.length === 1 ? "center" : index === 0 ? "left" : "right"), layer: stage.layer ?? index, expression, entrance: stage.entrance ?? "none" };
        }));
        const legacySprite = stages.length === 0 ? await loadImage(subscene.characterAssetId) : "";
        if (legacySprite) sprites.push({ id: "legacy-stage", name: "Character", url: legacySprite, position: "center", layer: 0, expression: "neutral", entrance: "none" });
        const overlays = await Promise.all((subscene.overlayAssetIds ?? []).map(async id => ({ id, name: project.assets.find(asset => asset.id === id)?.name ?? "Missing overlay asset", url: await loadImage(id) })));
        if (!cancelled) setMedia({ background, cg, sprites: sprites.filter(item => item.url), overlays: overlays.filter(item => item.url) });
      } catch (reason) {
        if (!cancelled) setNotice(`Some scene artwork could not be loaded: ${reason instanceof Error ? reason.message : "missing media"}`);
      }
    })();
    return () => { cancelled = true; urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [project, bundleAssets, subscene?.id]);

  const backgroundStyle = useMemo(() => media.background ? { backgroundImage: `linear-gradient(180deg,#10131b22,#10131b66),url("${media.background}")` } : undefined, [media.background]);

  async function openPlayableBundle(file?: File) {
    if (!file) return;
    try {
      const playable = readPlayableBundle(new Uint8Array(await file.arrayBuffer()));
      if (!playable.project.scenes.length) throw new Error("This project has no Game Scenes.");
      const started = startRuntime(playable.project, playable.project.scenes[0].id);
      if (started.kind !== "scene") throw new Error(started.kind === "stopped" ? started.message : "The game could not start.");
      setProject(playable.project); setBundleAssets(playable.assets);
      setSceneId(started.sceneId); setSubsceneIndex(started.subsceneIndex); setRuntimeState(started.state);
      setSelectedChoiceId(""); setTerminal(""); setError(""); setSlots([]);
      setNotice(`Portable game loaded · ${playable.assets.size} media file(s)`); setReady(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The playable bundle could not be opened."); }
  }

  function restart() {
    if (!project?.scenes[0]) return;
    const result = startRuntime(project, project.scenes[0].id);
    if (result.kind === "scene") {
      setSceneId(result.sceneId); setSubsceneIndex(result.subsceneIndex); setRuntimeState(result.state);
      setSelectedChoiceId(""); setTerminal(""); setNotice("Game restarted");
    }
  }
  function advance() {
    if (!project || !scene || !currentState) return;
    if (!dialogueComplete) { setVisibleTextLength(dialogueCharacters.length); return; }
    if (subscene?.type === "choice" && (choiceAvailability?.kind === "error" || Boolean(visibleChoiceOptions.length && !selectedChoice))) return;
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
  function exportSaveFile() {
    if (!project || !scene || !currentState) return;
    try {
      const snapshot = createRuntimeSnapshot(project, scene.id, subsceneIndex, currentState);
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${project.name.trim().replace(/[^a-z0-9-_]+/gi, "-") || "vnovel-game"}-save.json`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Portable save file exported");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Save export failed"); }
  }
  async function importSaveFile(file?: File) {
    if (!file || !project) return;
    try {
      if (file.size > 1024 * 1024) throw new Error("Runtime save files must be smaller than 1 MB");
      const payload: unknown = JSON.parse(await file.text());
      const restored = restoreRuntimeSnapshot(project, payload);
      setSceneId(restored.sceneId); setSubsceneIndex(restored.subsceneIndex); setRuntimeState(restored.state);
      setSelectedChoiceId(restored.subsceneId ? restored.state.selectedChoices[restored.subsceneId] ?? "" : "");
      setTerminal(""); setError(""); setNotice("Portable save file loaded");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Save file could not be loaded"); }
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
  if (error && !project && projectId) return <main className="standalone-player"><section className="standalone-message"><h1>Unable to open game</h1><p>{error}</p><a href={window.location.pathname}>Return to VNovel Maker</a></section></main>;
  if (!project) return <main className="standalone-player">
    <input ref={bundleInputRef} type="file" accept=".vnovel.zip,application/zip" hidden onChange={event => { void openPlayableBundle(event.target.files?.[0]); event.currentTarget.value = ""; }}/>
    <section className="standalone-message"><span className="eyebrow">PORTABLE GAME PLAYER</span><h1>Open a game bundle</h1><p>{error || "Choose a complete .vnovel.zip export. The game and its media are loaded directly from the file; no editor project or prior browser storage is required."}</p><button className="standalone-primary" onClick={() => bundleInputRef.current?.click()}>Choose VNovel ZIP</button><a href={window.location.pathname}>Return to VNovel Maker</a></section>
  </main>;
  return <main className="standalone-player">
    <input ref={saveInputRef} type="file" accept=".json,application/json" hidden onChange={event => { void importSaveFile(event.target.files?.[0]); event.currentTarget.value = ""; }}/>
    <header className="standalone-header"><div><span className="eyebrow">STANDALONE PLAYER</span><h1>{project.name}</h1></div><div className="standalone-actions"><label className="standalone-volume"><span>Music</span><input aria-label="Music volume" type="range" min="0" max="1" step="0.05" value={musicVolume} onChange={event => setMusicVolume(Number(event.target.value))}/></label><label className="standalone-volume"><span>Ambience</span><input aria-label="Ambience volume" type="range" min="0" max="1" step="0.05" value={ambienceVolume} onChange={event => setAmbienceVolume(Number(event.target.value))}/></label><label className="standalone-slot"><span>Save slot</span><select aria-label="Player save slot" value={slotId} onChange={event => setSlotId(event.target.value)}>{[1,2,3].map(slot => <option key={slot} value={`slot-${slot}`}>Slot {slot}{slots.some(item => item.slotId === `slot-${slot}`) ? " · saved" : ""}</option>)}</select></label><button onClick={() => void saveSlot()} disabled={!scene || Boolean(terminal)}><Save size={14}/> Save</button><button onClick={() => void loadSlot()}><RotateCcw size={14}/> Load</button><button onClick={exportSaveFile} disabled={!scene}><Download size={14}/> Export Save</button><button onClick={() => saveInputRef.current?.click()}><Upload size={14}/> Import Save</button><a href={window.location.pathname} aria-label="Return to editor"><ArrowLeft size={15}/> Editor</a></div></header>
    <StandaloneAudio projectId={project.projectId} assets={bundleAssets} subscene={subscene} playing={!terminal} musicVolume={musicVolume} ambienceVolume={ambienceVolume} onError={setNotice}/>
    {error && <p className="standalone-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={14}/></button></p>}
    {terminal ? <section className="standalone-message"><span className="eyebrow">STORY FINISHED</span><h2>{terminal}</h2><p>{notice}</p><button className="standalone-primary" onClick={restart}><RotateCcw size={15}/> Restart story</button></section> : <section className="standalone-game" aria-label="Visual novel player">
      <div key={subscene?.id ?? "empty"} className={`standalone-stage transition-${subscene?.transition ?? "cut"}`} style={backgroundStyle}>
        <div className="preview-character-stage">{media.sprites.map(sprite => <img key={sprite.id} className={`preview-sprite-image position-${sprite.position} stage-enter-${sprite.entrance}`} style={{ zIndex: sprite.layer }} src={sprite.url} alt={sprite.name} title={`${sprite.name} · ${sprite.expression}`}/>)}</div>
        {media.cg && <img className="preview-cg-image" style={{ zIndex: subscene?.cgPlacement === "behind" ? 1 : 3, objectFit: subscene?.cgFit ?? "contain" }} src={media.cg} alt="Scene illustration"/>}
        {media.overlays.map((overlay,index) => <img key={overlay.id} className="preview-overlay-image" style={{ zIndex: 100 + index }} src={overlay.url} alt={overlay.name} title={overlay.name}/>)}
        <div className="standalone-dialogue"><strong>{subscene?.speaker || "Narrator"}</strong><p aria-label={dialogueText}>{dialogueCharacters.slice(0, visibleTextLength).join("")}</p>{!dialogueComplete && <button type="button" className="dialogue-skip" onClick={() => { if (dialogueTimerRef.current !== null) { window.clearInterval(dialogueTimerRef.current); dialogueTimerRef.current = null; } setVisibleTextLength(dialogueCharacters.length); }}>Skip text</button>}
          {subscene?.type === "choice" && <div className="player-choices">{choiceAvailability?.kind === "error" ? <p className="choice-availability-error" role="alert">{choiceAvailability.error}</p> : visibleChoiceOptions.length ? visibleChoiceOptions.map(option => <button key={option.id} disabled={Boolean(selectedChoice)} className={selectedChoice === option.id ? "selected-choice" : ""} onClick={() => choose(option.id)}>{option.text}</button>) : <p className="choice-unavailable-message">No choices are available under the current story state. Continue to proceed.</p>}</div>}
        </div>
      </div>
      <div className="standalone-footer"><span>{scene?.name ?? "Game Scene"} · Sub-scene {subsceneIndex + 1} / {scene?.subscenes.length ?? 0}</span><button className="standalone-primary" onClick={advance} disabled={subscene?.type === "choice" && (choiceAvailability?.kind === "error" || Boolean(visibleChoiceOptions.length && !selectedChoice))}>Continue <ChevronRight size={15}/></button></div>
    </section>}
    <section className="standalone-state"><strong>Story state</strong>{project.variables.map(variable => <span key={variable.id}>{variable.name}: {String(currentState?.variables[variable.id] ?? variable.initialValue)}</span>)}{project.characters.map(character => <span key={character.id}>{character.name}: {currentState?.dispositions[character.id] ?? character.disposition}</span>)}</section>
    <footer className="standalone-notice" role="status">{notice}</footer>
  </main>;
}
