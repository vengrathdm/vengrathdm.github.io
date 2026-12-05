import { useEffect, useRef, useState } from "react";
import { clearRecoveryProject, deleteProjectLocally, downloadProjectJson, getAssetBlob, getLastOpenedProjectId, loadRecoveryProject, getStorageUsage, saveProjectBundleLocally, listProjectsLocally, loadProjectById, loadProjectLocally, markProjectOpened, saveAssetBlob, saveProjectLocally, listRuntimeSaveSlots, loadRuntimeSnapshotLocally, saveRuntimeSnapshotLocally, type RuntimeSaveSlotSummary, type StoredProjectSummary } from "./browser-storage";
import {
  BookOpen, Boxes, Braces, ChevronDown, CirclePlay, Copy, FilePlus2, FolderOpen,
  GitBranch, Image, Layers3, Plus, Save, Settings2, SlidersHorizontal,
  Sparkles, Trash2, Users, Volume2, X
} from "lucide-react";
import ReactFlow, { Background, Controls, MiniMap, useNodesState, type Node, type Edge, type Connection } from "reactflow";
import "reactflow/dist/style.css";
import type { Asset, GameScene, StateEffect, Subscene, VNovelProject } from "./types";
import { createStarterProject, isProject, makeId, validateProject } from "./project";
import { createStoredZip, readStoredZip } from "./zip-bundle";
import { resolveSceneRoute, validateRouting, type ConditionContext } from "./condition-engine";
import { createConditionContext, initializeRuntimeState, type RuntimeState } from "./state-engine";
import { advanceRuntime, evaluateChoiceAvailability, selectRuntimeChoice, startRuntime, type RuntimeStep } from "./runtime-engine";
import { createRuntimeSnapshot, restoreRuntimeSnapshot } from "./runtime-snapshot";

type Workspace = "scene" | "storyboard" | "characters" | "variables" | "assets";
const nav: { id: Workspace; label: string; icon: typeof BookOpen }[] = [
  { id: "scene", label: "Scene Builder", icon: Layers3 },
  { id: "storyboard", label: "Storyboard", icon: GitBranch },
  { id: "characters", label: "Character Manager", icon: Users },
  { id: "variables", label: "Variables", icon: Braces },
  { id: "assets", label: "Asset Library", icon: Image }
];


/** Preview-only audio channels. Music and ambience persist across Sub-scenes;
 * SFX and voiceover are triggered once whenever a Sub-scene is entered. */
function AudioPreview({ projectId, subscene, playing, onError }: {
  projectId?: string;
  subscene?: Subscene;
  playing: boolean;
  onError: (message: string) => void;
}) {
  const channels = useRef<{ music?: HTMLAudioElement; ambience?: HTMLAudioElement; oneShots: HTMLAudioElement[] }>({ oneShots: [] });
  const urls = useRef(new Map<string, string>());

  useEffect(() => {
    let cancelled = false;
    const getUrl = async (assetId?: string) => {
      if (!assetId || !projectId) return "";
      const cached = urls.current.get(assetId);
      if (cached) return cached;
      const blob = await getAssetBlob(assetId, projectId);
      if (!blob) throw new Error(`Audio asset "${assetId}" is missing`);
      const url = URL.createObjectURL(blob);
      urls.current.set(assetId, url);
      return url;
    };
    const stop = (channel: "music" | "ambience") => {
      const audio = channels.current[channel];
      if (audio) { audio.pause(); audio.currentTime = 0; channels.current[channel] = undefined; }
    };
    const replace = async (channel: "music" | "ambience", assetId?: string) => {
      if (!assetId) { stop(channel); return; }
      const url = await getUrl(assetId);
      if (cancelled) return;
      stop(channel);
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0.65;
      channels.current[channel] = audio;
      await audio.play();
    };
    const oneShot = async (assetId?: string) => {
      if (!assetId) return;
      const url = await getUrl(assetId);
      if (cancelled) return;
      const audio = new Audio(url);
      channels.current.oneShots.push(audio);
      audio.addEventListener("ended", () => {
        channels.current.oneShots = channels.current.oneShots.filter(item => item !== audio);
      }, { once: true });
      await audio.play();
    };
    if (!playing || !subscene) return () => { cancelled = true; };
    void (async () => {
      try {
        if (subscene.musicMode === "stop") stop("music");
        else if (subscene.musicMode === "replace") await replace("music", subscene.musicAssetId);
        if (subscene.ambienceMode === "stop") stop("ambience");
        else if (subscene.ambienceMode === "replace") await replace("ambience", subscene.ambienceAssetId);
        await Promise.all([oneShot(subscene.sfxAssetId), oneShot(subscene.voiceoverAssetId)]);
      } catch (error) {
        if (!cancelled) onError(`Audio preview: ${error instanceof Error ? error.message : "playback unavailable"}`);
      }
    })();
    return () => { cancelled = true; };
  }, [playing, projectId, subscene?.id]);

  useEffect(() => () => {
    const current = channels.current;
    [current.music, current.ambience, ...current.oneShots].forEach(audio => audio?.pause());
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
  }, []);
  return null;
}

export default function App() {
  const [project, setProject] = useState<VNovelProject>(() => createStarterProject());
  const [workspace, setWorkspace] = useState<Workspace>("scene");
  const [activeSceneId, setActiveSceneId] = useState(project.scenes[0].id);
  const [activeSubsceneId, setActiveSubsceneId] = useState(project.scenes[0].subscenes[0].id);
  const [playing, setPlaying] = useState(false);
  const [playIndex, setPlayIndex] = useState(0);
  const [runtimeState, setRuntimeState] = useState<RuntimeState | null>(null);
  const [selectedChoiceId, setSelectedChoiceId] = useState("");
  const [runtimeSaveSlot, setRuntimeSaveSlot] = useState("slot-1");
  const [runtimeSaveSlots, setRuntimeSaveSlots] = useState<RuntimeSaveSlotSummary[]>([]);
  const [notice, setNotice] = useState("Project ready");
  const [projectPath, setProjectPath] = useState("Local browser project");
  const [storageReady, setStorageReady] = useState(false);
  const [projectLibraryOpen, setProjectLibraryOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState<StoredProjectSummary[]>([]);
  const [storageUsage, setStorageUsage] = useState<{ usage?: number; quota?: number }>({});
  const [selectedConnectionId, setSelectedConnectionId] = useState("");
  type DebugSnapshot = { step: RuntimeStep; trace: string[] };
  type DebugRun = DebugSnapshot & { history: DebugSnapshot[] };
  const [debugRun, setDebugRun] = useState<DebugRun | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [routeTestSceneId, setRouteTestSceneId] = useState(project.scenes[0].id);
  const [routeTestMessage, setRouteTestMessage] = useState("");
  const [routeTestVariableValues, setRouteTestVariableValues] = useState<Record<string, number | boolean | string>>({});
  const [routeTestDispositionValues, setRouteTestDispositionValues] = useState<Record<string, number>>({});
  const [previewBackgroundUrl, setPreviewBackgroundUrl] = useState("");
  const [previewCgUrl, setPreviewCgUrl] = useState("");
  const [previewStageSprites, setPreviewStageSprites] = useState<Array<{ characterId: string; characterName: string; url: string; position: "left" | "center" | "right"; expression: string; layer: number; entrance: "none" | "fade" | "reveal-left" | "reveal-right" | "rise" }>>([]);
  const [previewOverlayUrls, setPreviewOverlayUrls] = useState<Array<{ id: string; url: string }>>([]);
  const projectRef = useRef(project);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const storageReadyRef = useRef(false);
  projectRef.current = project;
  const projectInputRef = useRef<HTMLInputElement>(null);
  const assetInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await loadProjectLocally();
      if (!active) return;
      if (!saved) {
        const initial = { ...projectRef.current, projectId: projectRef.current.projectId || makeId(), createdAt: projectRef.current.createdAt || new Date().toISOString() };
        setProject(initial);
        await saveProjectLocally(initial);
        await markProjectOpened(initial.projectId!);
      }
      if (saved && isProject(saved)) {
        const restored = { ...saved, projectId: saved.projectId || makeId(), createdAt: saved.createdAt || new Date().toISOString() };
        setProject(restored);
        setActiveSceneId(restored.scenes[0]?.id ?? "");
        setActiveSubsceneId(restored.scenes[0]?.subscenes[0]?.id ?? "");
        if (!saved.projectId) await saveProjectLocally(restored);
        await markProjectOpened(restored.projectId!);
        const recovery = await loadRecoveryProject(restored.projectId!);
        if (recovery && active && window.confirm(`A previous version of "${restored.name}" is available from ${new Date(recovery.savedAt).toLocaleString()}. Restore that recovery checkpoint?`)) {
          setProject(recovery.project);
          setActiveSceneId(recovery.project.scenes[0]?.id ?? "");
          setActiveSubsceneId(recovery.project.scenes[0]?.subscenes[0]?.id ?? "");
          await saveProjectLocally(recovery.project, { checkpoint: false });
          await clearRecoveryProject(restored.projectId!);
        }
        setProjectPath("Local browser project");
        setNotice("Last opened project restored");
      }
      const projects = await listProjectsLocally();
      const usage = await getStorageUsage();
      if (active) { setSavedProjects(projects); setStorageUsage(usage); setStorageReady(true); storageReadyRef.current = true; }
    })().catch(error => {
      if (active) { setNotice(`Local storage unavailable: ${error instanceof Error ? error.message : "check browser permissions"}`); setStorageReady(true); storageReadyRef.current = true; }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void saveProjectLocally(project).then(async () => {
        setNotice("All changes saved locally");
        setSavedProjects(await listProjectsLocally());
        setStorageUsage(await getStorageUsage());
      }).catch(error => setNotice(`Autosave failed: ${error instanceof Error ? error.message : "download a backup"}`));
    }, 650);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [project, storageReady]);

  useEffect(() => {
    if (!playing || !project.projectId) return;
    let active = true;
    void listRuntimeSaveSlots(project.projectId).then(slots => { if (active) setRuntimeSaveSlots(slots); })
      .catch(() => { if (active) setNotice("Could not read runtime save slots"); });
    return () => { active = false; };
  }, [playing, project.projectId]);

  useEffect(() => {
    const flush = () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (storageReadyRef.current) void saveProjectLocally(projectRef.current).catch(error => setNotice(`Save on exit failed: ${error instanceof Error ? error.message : "download a backup"}`));
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);

  const activeScene = project.scenes.find(s => s.id === activeSceneId) ?? project.scenes[0];
  const activeSubscene = activeScene?.subscenes.find(s => s.id === activeSubsceneId) ?? activeScene?.subscenes[0];
  const selectedConnection = project.connections.find(connection => connection.id === selectedConnectionId);
  const initialRuntimeState = initializeRuntimeState(project);
  const routingContext: ConditionContext = createConditionContext(project, initialRuntimeState);
  const routeTestContext: ConditionContext = {
    variables: Object.fromEntries(project.variables.map(variable => [variable.name, routeTestVariableValues[variable.id] ?? variable.initialValue])),
    dispositions: Object.fromEntries(project.characters.map(character => [character.id, routeTestDispositionValues[character.id] ?? character.disposition]))
  };
  const effectiveRouteTestSceneId = project.scenes.some(scene => scene.id === routeTestSceneId) ? routeTestSceneId : project.scenes[0]?.id ?? "";

  const directChoiceRoutes = project.scenes.flatMap(scene => scene.subscenes.flatMap(subscene =>
    subscene.type === "choice" ? subscene.options.flatMap(option =>
      option.targetSceneId ? [{ fromSceneId: scene.id, toSceneId: option.targetSceneId, optionId: option.id }] : []
    ) : []
  ));
  const routingDiagnostics = validateRouting(project.scenes.map(scene => scene.id), project.connections, routingContext, project.scenes[0]?.id, directChoiceRoutes);

  // The graph is controlled so drag coordinates remain stable while editing.
  // Persist only after the drag ends; autosave then writes them with the project.
  useEffect(() => {
    setNodes([
      ...project.scenes.map((scene, i) => ({
        id: scene.id,
        position: scene.storyboardPosition ?? { x: 80 + (i % 3) * 260, y: 80 + Math.floor(i / 3) * 160 },
        data: { label: <div className="graph-node"><b>{scene.name}</b><small>{scene.subscenes.length} Sub-scenes</small></div> },
        style: { width: 190, borderRadius: 12, border: "1px solid #41495a", background: "#202532", color: "#eef0f6", padding: 10 }
      })),
      { id: "END", position: { x: 80 + (Math.max(0, Math.min(project.scenes.length, 3) - 1)) * 130, y: 110 + Math.ceil(project.scenes.length / 3) * 160 }, data: { label: <div className="graph-node graph-end-node"><b>END GAME</b><small>Terminal state</small></div> }, style: { width: 160, borderRadius: 12, border: "1px solid #8a6f52", background: "#30271f", color: "#f1dfc7", padding: 10 } }
    ]);
  }, [project.scenes, setNodes]);

  useEffect(() => {
    let disposed = false;
    const objectUrls: string[] = [];
    setPreviewBackgroundUrl("");
    setPreviewCgUrl("");
    setPreviewStageSprites([]);
    setPreviewOverlayUrls([]);

    const loadImage = async (assetId?: string) => {
      if (!assetId) return "";
      const blob = await getAssetBlob(assetId, project.projectId);
      if (!blob || disposed) return "";
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      return url;
    };

    const loadPreview = async () => {
      const backgroundUrl = await loadImage(activeSubscene?.backgroundAssetId);
      const cgUrl = await loadImage(activeSubscene?.cgAssetId);
      const stageRecords = activeSubscene?.characterStages ?? [];
      const resolvedStages = stageRecords.map((stage, index) => {
        const character = project.characters.find(item => item.id === stage.characterId);
        const defaultPosition = stageRecords.length === 1 ? "center" : index === 0 ? "left" : index === 1 ? "right" : "center";
        return {
          characterId: stage.characterId,
          characterName: character?.name ?? "Character",
          spriteAssetId: stage.spriteAssetId ?? character?.expressions?.find(item => item.name === (stage.expression ?? character?.defaultExpression))?.spriteAssetId ?? character?.spriteAssetIds?.[0],
          position: stage.position ?? defaultPosition,
          expression: stage.expression ?? character?.defaultExpression ?? "neutral",
          layer: Number.isFinite(stage.layer) ? stage.layer! : index,
          visible: stage.visible !== false,
          entrance: stage.entrance ?? "none"
        };
      });
      if (!resolvedStages.length && activeSubscene?.characterAssetId) {
        resolvedStages.push({
          characterId: "legacy-stage",
          characterName: "Staged character",
          spriteAssetId: activeSubscene.characterAssetId,
          position: "center" as const,
          expression: "neutral",
          layer: 0,
          visible: true,
          entrance: "none"
        });
      }
      const stageSprites = await Promise.all(resolvedStages.filter(stage => stage.visible).map(async stage => ({
        characterId: stage.characterId,
        characterName: stage.characterName,
        url: await loadImage(stage.spriteAssetId),
        position: stage.position as "left" | "center" | "right",
        expression: stage.expression,
        layer: stage.layer,
        entrance: stage.entrance
      }))).then(stages => stages.filter(stage => stage.url));
      const overlays = await Promise.all((activeSubscene?.overlayAssetIds ?? []).map(async id => ({
        id,
        url: await loadImage(id)
      })));
      if (disposed) return;
      setPreviewBackgroundUrl(backgroundUrl);
      setPreviewCgUrl(cgUrl);
      setPreviewStageSprites(stageSprites.filter(stage => stage.url));
      setPreviewOverlayUrls(overlays.filter(overlay => overlay.url));
    };

    void loadPreview().catch(error => {
      if (!disposed) setNotice(`Preview media could not be loaded: ${error instanceof Error ? error.message : "missing asset"}`);
    });
    return () => {
      disposed = true;
      objectUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [
    activeSubscene?.backgroundAssetId,
    activeSubscene?.cgAssetId,
    activeSubscene?.characterAssetId,
    activeSubscene?.characterStages,
    activeSubscene?.overlayAssetIds,
    project.characters,
    project.projectId
  ]);

  function updateProject(mutator: (p: VNovelProject) => VNovelProject) {
    setProject(p => mutator(p));
  }
  function duplicateCharacter(characterId: string) {
    updateProject(p => {
      const source = p.characters.find(character => character.id === characterId);
      if (!source) return p;
      const duplicate = { ...source, id: makeId(), name: `${source.name} Copy`, spriteAssetIds: [...(source.spriteAssetIds ?? [])], expressions: source.expressions?.map(expression => ({ ...expression })) };
      return { ...p, characters: [...p.characters, duplicate] };
    });
    setNotice("Character duplicated; profile and expression references copied");
  }

  function deleteCharacter(characterId: string) {
    updateProject(p => ({
      ...p,
      characters: p.characters.filter(character => character.id !== characterId),
      scenes: p.scenes.map(scene => ({ ...scene, subscenes: scene.subscenes.map(subscene => ({
        ...subscene,
        characterStages: subscene.characterStages?.filter(stage => stage.characterId !== characterId),
        effects: subscene.effects?.filter(effect => effect.targetType !== "disposition" || effect.targetId !== characterId),
        options: subscene.options.map(option => ({ ...option, effects: option.effects?.filter(effect => effect.targetType !== "disposition" || effect.targetId !== characterId) }))
      })) }))
    }));
    setNotice("Character deleted and its staging/disposition references cleared");
  }
  function updateScene(mutator: (scene: GameScene) => GameScene) {
    updateProject(p => ({ ...p, scenes: p.scenes.map(s => s.id === activeSceneId ? mutator(s) : s) }));
  }
  function updateSubscene(mutator: (sub: Subscene) => Subscene) {
    updateScene(s => ({ ...s, subscenes: s.subscenes.map(sub => sub.id === activeSubsceneId ? mutator(sub) : sub) }));
  }
  function makeDefaultEffect(): StateEffect {
    const variable = project.variables[0];
    if (variable) return { id: makeId(), targetType: "variable", targetId: variable.id, operation: "set", value: variable.initialValue };
    const character = project.characters[0];
    return { id: makeId(), targetType: "disposition", targetId: character?.id ?? "", operation: "add", value: 1 };
  }
  function renderEffectEditor(effects: StateEffect[], onChange: (next: StateEffect[]) => void, heading: string) {
    return <div className="effect-editor">
      <div className="effect-editor-heading"><strong>{heading}</strong><button className="secondary-button" disabled={!project.variables.length && !project.characters.length} onClick={() => onChange([...effects, makeDefaultEffect()])}><Plus size={12}/> Add effect</button></div>
      {effects.map((effect, index) => {
        const variable = effect.targetType === "variable" ? project.variables.find(item => item.id === effect.targetId) : undefined;
        const isNumeric = effect.targetType === "disposition" || variable?.type === "number";
        const isBoolean = variable?.type === "boolean";
        const targetValue = `${effect.targetType}:${effect.targetId}`;
        return <div className="effect-row" key={effect.id}>
          <select aria-label="Effect target" value={targetValue} onChange={event => {
            const [targetType, targetId] = event.target.value.split(":");
            const nextVariable = targetType === "variable" ? project.variables.find(item => item.id === targetId) : undefined;
            onChange(effects.map((item, i) => i === index ? {
              id: item.id, targetType: targetType as StateEffect["targetType"], targetId,
              operation: targetType === "disposition" ? "add" : "set",
              value: targetType === "disposition" ? 1 : nextVariable?.initialValue ?? ""
            } : item));
          }}>
            <optgroup label="Global variables">{project.variables.map(item => <option key={item.id} value={`variable:${item.id}`}>{item.name}</option>)}</optgroup>
            <optgroup label="Character disposition">{project.characters.map(item => <option key={item.id} value={`disposition:${item.id}`}>{item.name} · disposition</option>)}</optgroup>
          </select>
          <select aria-label="Effect operation" value={effect.operation} onChange={event => onChange(effects.map((item, i) => i === index ? { ...item, operation: event.target.value as StateEffect["operation"] } : item))}>
            <option value="set">Set</option>{isNumeric && <><option value="add">Add</option><option value="subtract">Subtract</option></>}
          </select>
          {isBoolean ? <select aria-label="Effect value" value={String(effect.value)} onChange={event => onChange(effects.map((item, i) => i === index ? { ...item, value: event.target.value === "true" } : item))}><option value="true">True</option><option value="false">False</option></select>
            : isNumeric ? <input aria-label="Effect value" type="number" value={String(effect.value)} onChange={event => onChange(effects.map((item, i) => i === index ? { ...item, value: Number(event.target.value) } : item))}/>
            : <input aria-label="Effect value" value={String(effect.value)} onChange={event => onChange(effects.map((item, i) => i === index ? { ...item, value: event.target.value } : item))}/>}
          <button className="tiny-icon danger" title="Remove state effect" onClick={() => onChange(effects.filter((_, i) => i !== index))}><X size={13}/></button>
        </div>;
      })}
      <p className="field-hint">Effects run in order. Numeric values support Set, Add, and Subtract. Boolean/text/enum values support Set only.</p>
    </div>;
  }
  function startPreview() {
    const scene = project.scenes.find(item => item.id === activeSceneId) ?? project.scenes[0];
    if (!scene) return;
    const result = startRuntime(project, scene.id);
    if (result.kind !== "scene") { setNotice(result.kind === "stopped" ? result.message : "Could not start preview"); return; }
    setRuntimeState(result.state);
    setActiveSceneId(result.sceneId); setActiveSubsceneId(result.subsceneId ?? "");
    setSelectedChoiceId(""); setPlayIndex(result.subsceneIndex); setPlaying(true);
  }
  async function savePreviewSlot() {
    if (!project.projectId) { setNotice("Save requires a locally identified project"); return; }
    try {
      const snapshot = createRuntimeSnapshot(project, activeSceneId, playIndex, runtimeState ?? initializeRuntimeState(project));
      await saveRuntimeSnapshotLocally(project.projectId, runtimeSaveSlot, snapshot);
      setRuntimeSaveSlots(await listRuntimeSaveSlots(project.projectId));
      setNotice(`Preview saved to ${runtimeSaveSlot.replace("slot-", "Slot ")}`);
    } catch (error) {
      setNotice(error instanceof Error ? `Could not save preview: ${error.message}` : "Could not save preview");
    }
  }
  async function loadPreviewSlot() {
    if (!project.projectId) { setNotice("Load requires a locally identified project"); return; }
    try {
      const snapshot = await loadRuntimeSnapshotLocally(project.projectId, runtimeSaveSlot);
      if (!snapshot) { setNotice(`No save exists in ${runtimeSaveSlot.replace("slot-", "Slot ")}`); return; }
      const restored = restoreRuntimeSnapshot(project, snapshot);
      setRuntimeState(restored.state);
      setActiveSceneId(restored.sceneId); setActiveSubsceneId(restored.subsceneId ?? "");
      setPlayIndex(restored.subsceneIndex);
      setSelectedChoiceId(restored.subsceneId ? restored.state.selectedChoices[restored.subsceneId] ?? "" : "");
      setNotice(`Preview loaded from ${runtimeSaveSlot.replace("slot-", "Slot ")}`);
    } catch (error) {
      setNotice(error instanceof Error ? `Could not load preview: ${error.message}` : "Could not load preview");
    }
  }
  function addSubscene(type: "dialogue" | "choice") {
    const sub: Subscene = {
      id: makeId(), type, title: type === "dialogue" ? "New Dialogue" : "New Choice",
      speaker: "Narrator", text: "", musicMode: "keep",
      options: type === "choice" ? [
        { id: makeId(), text: "Option one" }, { id: makeId(), text: "Option two" }
      ] : []
    };
    updateScene(s => ({ ...s, subscenes: [...s.subscenes, sub] }));
    setActiveSubsceneId(sub.id);
  }
  function addScene() {
    const scene: GameScene = { id: makeId(), name: `Game Scene ${project.scenes.length + 1}`, subscenes: [] };
    updateProject(p => ({ ...p, scenes: [...p.scenes, scene] }));
    setActiveSceneId(scene.id);
    setActiveSubsceneId("");
    setWorkspace("scene");
  }
  async function refreshProjectLibrary() {
    try { setSavedProjects(await listProjectsLocally()); }
    catch { setNotice("Could not read the local project library."); }
  }
  async function createNewProject() {
    const next = { ...createStarterProject("Untitled Visual Novel"), projectId: makeId(), createdAt: new Date().toISOString() };
    setProject(next);
    setActiveSceneId(next.scenes[0].id);
    setActiveSubsceneId(next.scenes[0].subscenes[0].id);
    setProjectPath("Local browser project");
    setWorkspace("scene");
    setPlaying(false);
    try {
      await saveProjectLocally(next);
      await markProjectOpened(next.projectId!);
      await refreshProjectLibrary();
      setNotice("New project created");
    } catch { setNotice("New project created in memory; local storage failed."); }
  }
  async function openSavedProject(projectId: string) {
    try {
      const saved = await loadProjectById(projectId);
      if (!saved || !isProject(saved)) throw new Error("Project record is invalid");
      // Cancel any pending autosave for the project being left before switching IDs.
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      projectRef.current = saved;
      await saveProjectLocally(saved);
      await markProjectOpened(projectId);
      setProject(saved);
      setActiveSceneId(saved.scenes[0]?.id ?? "");
      setActiveSubsceneId(saved.scenes[0]?.subscenes[0]?.id ?? "");
      setProjectPath("Local project library");
      setProjectLibraryOpen(false);
      setWorkspace("scene");
      setPlaying(false);
      setNotice("Project opened");
    } catch (error) {
      setNotice(`Could not open that local project: ${error instanceof Error ? error.message : "project data is unavailable"}`);
    }
  }
  async function renameSavedProject(projectId: string, currentName: string) {
    const name = window.prompt("Project name", currentName)?.trim();
    if (!name) return;
    const saved = await loadProjectById(projectId);
    if (!saved) return;
    const renamed = { ...saved, name };
    await saveProjectLocally(renamed);
    if (project.projectId === projectId) setProject(renamed);
    await refreshProjectLibrary();
    setNotice("Project renamed");
  }
  async function duplicateSavedProject(projectId: string) {
    try {
      const saved = await loadProjectById(projectId);
      if (!saved || !isProject(saved)) throw new Error("the saved project data is invalid");
      // Verify every media record before writing any copies, so a partial source
      // project cannot produce a duplicate with silently shared/broken assets.
      const sourceAssets = await Promise.all(saved.assets.map(async asset => ({
        asset,
        blob: await getAssetBlob(asset.id, projectId)
      })));
      const missingAsset = sourceAssets.find(item => !item.blob);
      if (missingAsset) throw new Error(`media file "${missingAsset.asset.name}" is missing`);
      const now = new Date().toISOString();
      const duplicateId = makeId();
      const assetIdMap = new Map<string, string>();
      const copiedAssets = await Promise.all(sourceAssets.map(async ({ asset, blob }) => {
        const copiedId = makeId();
        assetIdMap.set(asset.id, copiedId);
        await saveAssetBlob(copiedId, blob!, duplicateId);
        return { ...asset, id: copiedId, path: `asset://${copiedId}` };
      }));
    const remapAsset = (assetId?: string) => assetId ? (assetIdMap.get(assetId) ?? assetId) : undefined;
    const duplicate = {
      ...saved,
      projectId: duplicateId,
      assets: copiedAssets,
      characters: saved.characters.map(character => ({
        ...character,
        portraitAssetId: remapAsset(character.portraitAssetId),
        spriteAssetIds: character.spriteAssetIds?.map(id => remapAsset(id) ?? id),
        expressions: character.expressions?.map(expression => ({ ...expression, spriteAssetId: remapAsset(expression.spriteAssetId) }))
      })),
      scenes: saved.scenes.map(scene => ({
        ...scene,
        subscenes: scene.subscenes.map(subscene => ({
          ...subscene,
          backgroundAssetId: remapAsset(subscene.backgroundAssetId),
          characterAssetId: remapAsset(subscene.characterAssetId),
          cgAssetId: remapAsset(subscene.cgAssetId),
          overlayAssetIds: subscene.overlayAssetIds?.map(id => remapAsset(id) ?? id),
          voiceoverAssetId: remapAsset(subscene.voiceoverAssetId),
          musicAssetId: remapAsset(subscene.musicAssetId),
          ambienceAssetId: remapAsset(subscene.ambienceAssetId),
          sfxAssetId: remapAsset(subscene.sfxAssetId),
          characterStages: subscene.characterStages?.map(stage => ({ ...stage, spriteAssetId: remapAsset(stage.spriteAssetId) }))
        }))
      })),
      name: `${saved.name} Copy`,
      createdAt: now,
      updatedAt: now
    };
      await saveProjectLocally(duplicate);
      await refreshProjectLibrary();
      setNotice("Project duplicated with independent copies of its media");
    } catch (error) {
      setNotice(`Could not duplicate project: ${error instanceof Error ? error.message : "local storage is unavailable"}`);
    }
  }
  async function removeSavedProject(projectId: string) {
    if (!window.confirm("Delete this project from this browser? This cannot be undone.")) return;
    await deleteProjectLocally(projectId);
    if (project.projectId === projectId) {
      const replacement = { ...createStarterProject(), projectId: makeId(), createdAt: new Date().toISOString() };
      setProject(replacement);
      setActiveSceneId(replacement.scenes[0].id);
      setActiveSubsceneId(replacement.scenes[0].subscenes[0].id);
      await saveProjectLocally(replacement);
      await markProjectOpened(replacement.projectId!);
    }
    await refreshProjectLibrary();
    setNotice("Project deleted");
  }
  async function save() {
    try {
      await saveProjectLocally(project);
      await refreshProjectLibrary();
      downloadProjectJson(project);
      setProjectPath("Local browser project");
      setNotice("Project saved; JSON backup downloaded (media is not included)");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Save failed. Check browser storage permissions and try again.");
    }
  }
  async function exportProjectZip() {
    try {
      const bundleAssets = await Promise.all(project.assets.map(async asset => {
        const blob = await getAssetBlob(asset.id, project.projectId);
        if (!blob) throw new Error(`Missing media file: ${asset.name}. The ZIP was not created.`);
        const extension = asset.extension.replace(/[^a-z0-9]/gi, "").slice(0, 12) || "bin";
        return { asset, blob, filename: `assets/${asset.id}.${extension}` };
      }));
      const manifest = {
        format: "vnovel-maker-project",
        formatVersion: 1,
        exportedAt: new Date().toISOString(),
        assets: bundleAssets.map(({ asset, blob, filename }) => ({
          id: asset.id, name: asset.name, filename, mimeType: blob.type || "application/octet-stream", size: blob.size
        }))
      };
      const entries = [
        { name: "project.json", data: new TextEncoder().encode(JSON.stringify(project, null, 2)) },
        { name: "manifest.json", data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) },
        ...await Promise.all(bundleAssets.map(async ({ blob, filename }) => ({ name: filename, data: new Uint8Array(await blob.arrayBuffer()) })))
      ];
      const archive = createStoredZip(entries);
      const url = URL.createObjectURL(new Blob([archive.buffer.slice(archive.byteOffset, archive.byteOffset + archive.byteLength) as ArrayBuffer], { type: "application/zip" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${project.name.trim().replace(/[^a-z0-9-_]+/gi, "-") || "vnovel-project"}.vnovel.zip`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      await saveProjectLocally(project);
      setNotice(`Complete project bundle exported (${bundleAssets.length} media file(s))`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not export the complete project bundle.");
    }
  }
  function open() { projectInputRef.current?.click(); }
  async function handleProjectFile(file?: File) {
    if (!file) return;
    try {
      let imported: VNovelProject;
      if (file.name.toLowerCase().endsWith(".zip") || file.type === "application/zip") {
        const entries = readStoredZip(new Uint8Array(await file.arrayBuffer()));
        const projectBytes = entries.get("project.json");
        const manifestBytes = entries.get("manifest.json");
        if (!projectBytes || !manifestBytes) throw new Error("ZIP is missing project.json or manifest.json");
        const parsed: unknown = JSON.parse(new TextDecoder().decode(projectBytes));
        const validation = validateProject(parsed);
        if (!validation.ok) throw new Error(`Unsupported project schema in ZIP: ${validation.error}`);
        const projectData = validation.project;
        const manifest = JSON.parse(new TextDecoder().decode(manifestBytes)) as {
          format?: string; formatVersion?: number;
          assets?: Array<{ id: string; name: string; filename: string; mimeType?: string; size?: number }>;
        };
        if (manifest.format !== "vnovel-maker-project" || manifest.formatVersion !== 1 || !Array.isArray(manifest.assets)) {
          throw new Error("Unsupported VNovel ZIP bundle format");
        }
        const projectAssetIds = new Set(projectData.assets.map(asset => asset.id));
        if (projectData.assets.length !== projectAssetIds.size) throw new Error("Project contains duplicate asset IDs");
        if (manifest.assets.length !== projectAssetIds.size) throw new Error("ZIP manifest asset count does not match the project");
        const idMap = new Map<string, string>();
        const importedAssets: Array<{ id: string; name: string; blob: Blob }> = [];
        for (const asset of manifest.assets) {
          if (!asset || typeof asset.id !== "string" || typeof asset.filename !== "string" || typeof asset.name !== "string") {
            throw new Error("ZIP asset manifest contains an invalid entry");
          }
          if (!projectAssetIds.has(asset.id) || idMap.has(asset.id)) throw new Error("ZIP manifest contains an unknown or duplicate asset ID");
          const data = entries.get(asset.filename);
          if (!data) throw new Error(`ZIP is missing media file: ${asset.name}`);
          if (asset.size !== undefined && asset.size !== data.length) throw new Error(`Media size mismatch: ${asset.name}`);
          const newId = makeId();
          idMap.set(asset.id, newId);
          importedAssets.push({ id: newId, name: asset.name, blob: new Blob([data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer], { type: asset.mimeType || "application/octet-stream" }) });
        }
        const remap = (id?: string) => id ? (idMap.get(id) || id) : undefined;
        imported = {
          ...projectData,
          projectId: makeId(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          assets: projectData.assets.map(asset => {
            const id = remap(asset.id) || makeId();
            return { ...asset, id, path: `asset://${id}` };
          }),
          characters: projectData.characters.map(character => ({
            ...character,
            portraitAssetId: remap(character.portraitAssetId),
            spriteAssetIds: character.spriteAssetIds?.map(id => remap(id) ?? id),
            expressions: character.expressions?.map(expression => ({ ...expression, spriteAssetId: remap(expression.spriteAssetId) }))
          })),
          scenes: projectData.scenes.map(scene => ({
            ...scene,
            subscenes: scene.subscenes.map(sub => ({
              ...sub,
              backgroundAssetId: remap(sub.backgroundAssetId),
              characterAssetId: remap(sub.characterAssetId),
              cgAssetId: remap(sub.cgAssetId),
              overlayAssetIds: sub.overlayAssetIds?.map(id => remap(id) ?? id),
              voiceoverAssetId: remap(sub.voiceoverAssetId),
              musicAssetId: remap(sub.musicAssetId),
              ambienceAssetId: remap(sub.ambienceAssetId),
              sfxAssetId: remap(sub.sfxAssetId),
              characterStages: sub.characterStages?.map(stage => ({ ...stage, spriteAssetId: remap(stage.spriteAssetId) }))
            }))
          }))
        };
        await saveProjectBundleLocally(imported, importedAssets);
      } else {
        const parsed: unknown = JSON.parse(await file.text());
        const validation = validateProject(parsed);
        if (!validation.ok) throw new Error(`Unsupported project schema: ${validation.error}`);
        imported = {
          ...validation.project,
          projectId: makeId(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        await saveProjectLocally(imported);
      }
      await markProjectOpened(imported.projectId!);
      setProject(imported);
      await refreshProjectLibrary();
      setActiveSceneId(imported.scenes[0]?.id ?? "");
      setActiveSubsceneId(imported.scenes[0]?.subscenes[0]?.id ?? "");
      setProjectPath(file.name);
      setProjectLibraryOpen(false);
      setNotice(file.name.toLowerCase().endsWith(".zip") ? `Project bundle imported with ${imported.assets.length} asset(s)` : "Project JSON imported (media files are not included)");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not open this project file.");
    }
  }
  function importAssets() { assetInputRef.current?.click(); }
  async function handleAssetFiles(files: FileList | null) {
    if (!files?.length) return;
    const added: Asset[] = [];
    for (const file of Array.from(files)) {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      const id = makeId();
      await saveAssetBlob(id, file, project.projectId);
      added.push({
        id,
        name: file.name,
        path: `asset://${id}`,
        extension,
        category: ["png", "jpg", "jpeg", "webp", "gif", "avif"].includes(extension) ? "background" : "audio"
      });
    }
    updateProject(p => ({ ...p, assets: [...p.assets, ...added] }));
    setNotice(`${added.length} asset(s) imported into local project storage`);
  }

  const connectionEdges: Edge[] = project.connections.map(c => ({
    id: c.id, source: c.fromSceneId, target: c.toSceneId,
    label: `${c.fallback ? "Fallback" : c.condition || "Always"} → ${c.toSceneId === "END" ? "End Game" : project.scenes.find(scene => scene.id === c.toSceneId)?.name ?? "Missing scene"} · P${c.priority}${c.enabled === false ? " · disabled" : ""}`,
    animated: false,
    style: { stroke: c.enabled === false ? "#596273" : c.fallback ? "#c69b62" : c.id === selectedConnectionId ? "#b5a5ff" : "#8b9bb4", strokeWidth: c.id === selectedConnectionId ? 3 : 1.5, strokeDasharray: c.enabled === false ? "5 5" : c.fallback ? "4 4" : undefined, opacity: c.enabled === false ? 0.45 : 1 }
  }));
  const choiceEdges: Edge[] = project.scenes.flatMap(scene => scene.subscenes.flatMap(subscene => subscene.type === "choice"
    ? subscene.options.filter(option => Boolean(option.targetSceneId)).map(option => ({
      id: `choice:${option.id}`, source: scene.id, target: option.targetSceneId!,
      label: `Choice: ${option.text || "Option"} → ${project.scenes.find(item => item.id === option.targetSceneId)?.name ?? "Missing scene"}`,
      animated: false, style: { stroke: "#a18de5", strokeWidth: 2, strokeDasharray: "2 3" }
    })) : []));
  const edges: Edge[] = [...connectionEdges, ...choiceEdges];

  const currentPlayback = activeScene?.subscenes[playIndex] ?? activeScene?.subscenes[0];
  const previewChoiceAvailability = currentPlayback?.type === "choice" && runtimeState ? evaluateChoiceAvailability(project, currentPlayback, runtimeState) : undefined;
  const previewChoiceOptions = previewChoiceAvailability?.kind === "ok" && currentPlayback?.type === "choice" ? currentPlayback.options.filter(option => previewChoiceAvailability.available.some(item => item.id === option.id) || selectedChoiceId === option.id) : [];
  const debugStep = debugRun?.step.kind === "scene" ? debugRun.step : undefined;
  const debugScene = debugStep ? project.scenes.find(scene => scene.id === debugStep.sceneId) : undefined;
  const debugSubscene = debugScene?.subscenes[debugStep?.subsceneIndex ?? -1];
  const debugChoiceAvailability = debugSubscene?.type === "choice" && debugStep ? evaluateChoiceAvailability(project, debugSubscene, debugStep.state) : undefined;
  const debugSelectedOptionId = debugSubscene && debugStep ? debugStep.state.selectedChoices[debugSubscene.id] : undefined;

  function startBranchDebug() {
    const initialState = initializeRuntimeState(project);
    for (const variable of project.variables) {
      if (routeTestVariableValues[variable.id] !== undefined) initialState.variables[variable.id] = routeTestVariableValues[variable.id];
    }
    for (const character of project.characters) {
      if (routeTestDispositionValues[character.id] !== undefined) initialState.dispositions[character.id] = routeTestDispositionValues[character.id];
    }
    const step = startRuntime(project, effectiveRouteTestSceneId, initialState);
    const scene = step.kind === "scene" ? project.scenes.find(item => item.id === step.sceneId) : undefined;
    const subscene = step.kind === "scene" ? scene?.subscenes[step.subsceneIndex] : undefined;
    const snapshot = { step, trace: [step.kind === "scene" ? `Start → ${scene?.name ?? step.sceneId} / ${subscene?.title ?? "Opening"}` : step.kind === "end" ? "End Game" : `Stopped: ${step.message}`] };
    setDebugRun({ ...snapshot, history: [snapshot] });
  }

  function chooseDebugOption(optionId: string) {
    if (!debugStep || !debugSubscene || debugSubscene.type !== "choice") return;
    try {
      const nextState = selectRuntimeChoice(project, debugStep.state, debugSubscene.id, optionId);
      const option = debugSubscene.options.find(item => item.id === optionId);
      setDebugRun(current => {
        if (!current || current.step.kind !== "scene") return current;
        const snapshot = { step: { ...current.step, state: nextState }, trace: [...current.trace, `Choice → ${option?.text ?? optionId}`] };
        const history = [...current.history.slice(0, -1), snapshot];
        return { ...snapshot, history };
      });
    } catch (error) {
      setRouteTestMessage(error instanceof Error ? error.message : "Choice selection failed");
    }
  }

  function advanceBranchDebug() {
    if (!debugStep || !debugScene) return;
    const result = advanceRuntime(project, debugStep.sceneId, debugStep.subsceneIndex, debugStep.state);
    const trace = [...(debugRun?.trace ?? [])];
    if (result.kind === "scene") {
      if (result.sceneId !== debugStep.sceneId) {
        const previousChoice = [...debugScene.subscenes].reverse().find(subscene => Object.prototype.hasOwnProperty.call(debugStep.state.selectedChoices, subscene.id));
        const selectedOption = previousChoice?.options.find(option => option.id === debugStep.state.selectedChoices[previousChoice.id]);
        if (selectedOption?.targetSceneId) {
          trace.push(`Route → ${project.scenes.find(scene => scene.id === result.sceneId)?.name ?? result.sceneId} · direct Choice: ${selectedOption.text}`);
        } else {
          const route = resolveSceneRoute(debugScene.id, project.connections, createConditionContext(project, debugStep.state));
          if (route.kind === "route" || route.kind === "end") trace.push(`Route → ${route.kind === "end" ? "End Game" : project.scenes.find(scene => scene.id === result.sceneId)?.name ?? result.sceneId} · ${route.connection.fallback ? "Fallback" : route.connection.condition || "Always"} · Priority ${route.connection.priority}`);
          else trace.push(`Route → ${project.scenes.find(scene => scene.id === result.sceneId)?.name ?? result.sceneId}`);
        }
      }
      const enteredScene = project.scenes.find(scene => scene.id === result.sceneId);
      const enteredSubscene = enteredScene?.subscenes[result.subsceneIndex];
      trace.push(`Enter → ${enteredScene?.name ?? result.sceneId} / ${enteredSubscene?.title ?? "Scene start"}`);
    } else if (result.kind === "end") {
      const connection = project.connections.find(item => item.id === result.connectionId);
      trace.push(`End Game · ${connection?.fallback ? "Fallback" : connection?.condition || "Always"} · Priority ${connection?.priority ?? "?"}`);
    } else trace.push(`Stopped · ${result.message}`);
    const snapshot = { step: result, trace };
    setDebugRun(current => ({ ...snapshot, history: [...(current?.history ?? []), snapshot] }));
  }

  function stepBackBranchDebug() {
    setDebugRun(current => {
      if (!current || current.history.length < 2) return current;
      const history = current.history.slice(0, -1);
      const previous = history[history.length - 1];
      return { ...previous, history };
    });
  }


  return (
    <div className="app-shell">
      <input ref={projectInputRef} type="file" accept=".json,.vnovel.json,.zip,application/json,application/zip" hidden onChange={e => { void handleProjectFile(e.target.files?.[0]); e.currentTarget.value = ""; }} />
      <input ref={assetInputRef} type="file" accept="image/*,audio/*,video/*" multiple hidden onChange={e => { void handleAssetFiles(e.target.files); e.currentTarget.value = ""; }} />
      {projectLibraryOpen && <div className="modal-backdrop project-library-backdrop"><section className="project-library-modal" role="dialog" aria-modal="true" aria-labelledby="project-library-title"><div className="player-top"><div><span className="eyebrow">LOCAL BROWSER STORAGE</span><h2 id="project-library-title">Project Library</h2></div><button className="icon-button" onClick={() => setProjectLibraryOpen(false)}><X/></button></div><div className="project-library-toolbar"><span>{savedProjects.length} saved project(s) on this browser{storageUsage.usage && storageUsage.quota ? ` · ${(storageUsage.usage / 1048576).toFixed(1)} MB used of ${(storageUsage.quota / 1048576).toFixed(0)} MB` : ""}</span><button className="play-button" onClick={() => { void createNewProject(); setProjectLibraryOpen(false); }}><FilePlus2 size={14}/> New Project</button></div><div className="project-library-list">{savedProjects.length ? savedProjects.map(item => <article className="project-library-item" key={item.projectId}><div className="project-library-info"><strong>{item.name}</strong><small>Last saved {new Date(item.updatedAt).toLocaleString()}</small></div><div className="project-library-actions"><button onClick={() => void openSavedProject(item.projectId)}>Open</button><button onClick={() => void renameSavedProject(item.projectId, item.name)}>Rename</button><button onClick={() => void duplicateSavedProject(item.projectId)}>Duplicate</button><button className="danger-text" onClick={() => void removeSavedProject(item.projectId)}>Delete</button></div></article>) : <div className="empty-state">No saved projects yet. Create a new project to get started.</div>}</div><p className="project-library-footnote">Projects are stored in this browser profile. Use Export ZIP for a complete portable backup with media. Save JSON remains available for legacy text-only interchange.</p></section></div>}
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Sparkles size={17}/></div><div><strong>Vengrath's</strong><span>VNovel Maker</span></div></div>
        <input className="project-name-input" aria-label="Project name" title="Edit project name" value={project.name} onChange={event => updateProject(p => ({ ...p, name: event.target.value }))}/>
        <div className="top-actions">
          <button className="top-button" onClick={() => void createNewProject()}><FilePlus2 size={15}/> New</button>
          <button className="top-button" onClick={() => { void refreshProjectLibrary(); setProjectLibraryOpen(true); }}><Boxes size={15}/> Projects</button>
          <button className="top-button" onClick={open}><FolderOpen size={15}/> Open</button>
          <button className="top-button" onClick={save}><Save size={15}/> Save JSON</button>
          <button className="top-button" onClick={() => void exportProjectZip()}><Save size={15}/> Export ZIP</button>
          <button className="top-button" onClick={() => { if (!project.projectId) { setNotice("Save the project locally before launching the player"); return; } window.open(`${window.location.pathname}?player=${encodeURIComponent(project.projectId)}`, "_blank", "noopener"); }} aria-label="Launch standalone player"><CirclePlay size={15}/> Player</button>
          <button className="top-button" onClick={() => window.open(`${window.location.pathname}?player=import`, "_blank", "noopener")} aria-label="Open portable bundle player"><FolderOpen size={15}/> Bundle Player</button>
          <button className="play-button" onClick={startPreview}><CirclePlay size={16}/> Preview</button>
        </div>
      </header>

      <div className="main-layout">
        <aside className="sidebar">
          <div className="side-label">WORKSPACES</div>
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={`nav-item ${workspace === item.id ? "selected" : ""}`} onClick={() => setWorkspace(item.id)}>
              <Icon size={17}/><span>{item.label}</span>
            </button>;
          })}
          <div className="side-divider"/>
          <div className="side-label">GAME SCENES</div>
          <div className="project-tree">
            {project.scenes.map(scene => <button key={scene.id} className={`tree-item ${scene.id === activeSceneId ? "active" : ""}`} onClick={() => { setActiveSceneId(scene.id); setActiveSubsceneId(scene.subscenes[0]?.id ?? ""); setWorkspace("scene"); }}>
              <span className="tree-bullet"/>{scene.name}
            </button>)}
            <button className="tree-add" onClick={addScene}><Plus size={14}/> Add Game Scene</button>
          </div>
          <div className="sidebar-bottom"><Settings2 size={15}/> Settings <span className="version">Prototype 0.1</span></div>
        </aside>

        <main className="workspace">
          <div className="workspace-heading">
            <div><div className="eyebrow">PROJECT / {workspace.toUpperCase()}</div><h1>{nav.find(n => n.id === workspace)?.label}</h1></div>
            <div className="heading-actions"><span className="save-state">{notice}</span></div>
          </div>

          {workspace === "scene" && activeScene && <div className="scene-layout">
            <section className="panel sequence-panel">
              <div className="panel-header"><div className="scene-heading-copy"><input className="scene-title-input" aria-label="Game Scene name" value={activeScene.name} onChange={event => updateProject(p => ({ ...p, scenes: p.scenes.map(scene => scene.id === activeScene.id ? { ...scene, name: event.target.value } : scene) }))}/><p>Ordered narrative sequence</p></div><button className="icon-button" title="Add dialogue" onClick={() => addSubscene("dialogue")}><Plus size={17}/></button></div>
              <div className="sequence-list">
                {activeScene.subscenes.map((sub, i) => <button key={sub.id} className={`sequence-item ${sub.id === activeSubsceneId ? "active" : ""}`} onClick={() => setActiveSubsceneId(sub.id)}>
                  <span className="sequence-number">{String(i + 1).padStart(2, "0")}</span><span className="sequence-type">{sub.type === "dialogue" ? "DIALOGUE" : "CHOICE"}</span><strong>{sub.title || "Untitled Sub-scene"}</strong>
                </button>)}
                {!activeScene.subscenes.length && <div className="empty-state">This Game Scene has no Sub-scenes yet.</div>}
              </div>
              <div className="sequence-footer"><button className="secondary-button" onClick={() => addSubscene("dialogue")}><Plus size={14}/> Dialogue</button><button className="secondary-button" onClick={() => addSubscene("choice")}><Plus size={14}/> Choice</button></div>
            </section>

            <section className="panel editor-panel">
              {activeSubscene ? <>
                <div className="panel-header"><div><h2>Sub-scene Editor</h2><p>Configure narrative content and presentation</p></div><span className="type-pill">{activeSubscene.type}</span></div>
                <div className="form-scroll">
                  <label className="field"><span>Sub-scene name</span><input value={activeSubscene.title} onChange={e => updateSubscene(s => ({ ...s, title: e.target.value }))}/></label>
                  {activeSubscene.type === "dialogue" ? <>
                    <div className="field-row">
                      <label className="field"><span>Speaker label</span><input value={activeSubscene.speaker} onChange={e => updateSubscene(s => ({ ...s, speaker: e.target.value }))}/></label>
                      <label className="field"><span>Background asset</span><select value={activeSubscene.backgroundAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, backgroundAssetId: e.target.value || undefined }))}><option value="">None selected</option>{project.assets.filter(a => ["png","jpg","jpeg","webp","gif","avif"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                    </div>
                    <div className="subsection-title">Character staging</div>
                    {(activeSubscene.characterStages ?? []).map((stage, index) => <div className="staging-row" key={stage.characterId + index}>
                      <label className="field"><span>Character</span><select value={stage.characterId} onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, characterId: e.target.value } : item) }))}>{project.characters.map(character => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label>
                      <label className="field"><span>Sprite</span><select value={stage.spriteAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, spriteAssetId: e.target.value || undefined } : item) }))}><option value="">Character default</option>{project.assets.filter(a => ["png","jpg","jpeg","webp","gif","avif"].includes(a.extension)).map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label>
                      <label className="field"><span>Expression / mood</span><input list={`character-expressions-${stage.characterId}-${index}`} value={stage.expression ?? ""} placeholder="neutral" onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, expression: e.target.value } : item) }))}/><datalist id={`character-expressions-${stage.characterId}-${index}`}>{project.characters.find(character => character.id === stage.characterId)?.expressions?.map(expression => <option key={expression.name} value={expression.name}/>)}</datalist></label>
                      <label className="field"><span>Position</span><select value={stage.position ?? "center"} onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, position: e.target.value as "left" | "center" | "right" } : item) }))}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
                      <label className="field"><span>Entrance</span><select aria-label={`Entrance · ${project.characters.find(character => character.id === stage.characterId)?.name ?? "Character"}`} value={stage.entrance ?? "none"} onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, entrance: e.target.value as "none" | "fade" | "reveal-left" | "reveal-right" | "rise" } : item) }))}><option value="none">None</option><option value="fade">Fade in</option><option value="reveal-left">Reveal from left</option><option value="reveal-right">Reveal from right</option><option value="rise">Rise into view</option></select></label>
                      <label className="field"><span>Layer order</span><input aria-label={`Layer order · ${project.characters.find(character => character.id === stage.characterId)?.name ?? "Character"}`} type="number" min="0" max="99" value={stage.layer ?? index} onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, layer: Math.max(0, Math.min(99, Number(e.target.value) || 0)) } : item) }))}/></label>
                      <label className="field staging-visibility"><span>Visible</span><input aria-label={`Visible · ${project.characters.find(character => character.id === stage.characterId)?.name ?? "Character"}`} type="checkbox" checked={stage.visible !== false} onChange={e => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).map((item, i) => i === index ? { ...item, visible: e.target.checked } : item) }))}/></label>
                      <button className="tiny-icon danger" title="Remove staged character" onClick={() => updateSubscene(s => ({ ...s, characterStages: (s.characterStages ?? []).filter((_, i) => i !== index) }))}><X size={14}/></button>
                    </div>)}
                    <button className="secondary-button" onClick={() => { const character = project.characters[0]; if (character) updateSubscene(s => ({ ...s, characterStages: [...(s.characterStages ?? []), { characterId: character.id, spriteAssetId: character.spriteAssetIds?.[0], expression: character.defaultExpression ?? "neutral", position: "center" }] })); }} disabled={!project.characters.length}><Plus size={14}/> Stage Character</button>
                    <div className="subsection-title">Dialogue and scene presentation</div>
                    <label className="field"><span>Dialogue text</span><textarea rows={7} value={activeSubscene.text} onChange={e => updateSubscene(s => ({ ...s, text: e.target.value }))} placeholder="Write the dialogue here..."/></label>
                    <div className="field-row">
                      <label className="field"><span>Music behavior</span><select value={activeSubscene.musicMode} onChange={e => updateSubscene(s => ({ ...s, musicMode: e.target.value as Subscene["musicMode"] }))}><option value="keep">Keep current music</option><option value="replace">Replace music</option><option value="stop">Stop music</option></select></label>
                      <label className="field"><span>Music asset</span><select value={activeSubscene.musicAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, musicAssetId: e.target.value || undefined }))}><option value="">None selected</option>{project.assets.filter(a => ["mp3","ogg","wav","m4a","flac"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                    </div>
                    <div className="field-row">
                      <label className="field"><span>Ambience behavior</span><select value={activeSubscene.ambienceMode ?? "keep"} onChange={e => updateSubscene(s => ({ ...s, ambienceMode: e.target.value as NonNullable<Subscene["ambienceMode"]> }))}><option value="keep">Keep current ambience</option><option value="replace">Replace ambience</option><option value="stop">Stop ambience</option></select></label>
                      <label className="field"><span>Ambience asset</span><select value={activeSubscene.ambienceAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, ambienceAssetId: e.target.value || undefined }))}><option value="">None selected</option>{project.assets.filter(a => ["mp3","ogg","wav","m4a","flac"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                    </div>
                    <div className="field-row">
                      <label className="field"><span>One-shot sound effect</span><select value={activeSubscene.sfxAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, sfxAssetId: e.target.value || undefined }))}><option value="">None selected</option>{project.assets.filter(a => ["mp3","ogg","wav","m4a","flac"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                      <label className="field"><span>Voiceover</span><select value={activeSubscene.voiceoverAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, voiceoverAssetId: e.target.value || undefined }))}><option value="">None selected</option>{project.assets.filter(a => ["mp3","ogg","wav","m4a","flac"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                    </div>
                    <div className="field-row">
                      <label className="field"><span>CG / event illustration</span><select value={activeSubscene.cgAssetId ?? ""} onChange={e => updateSubscene(s => ({ ...s, cgAssetId: e.target.value || undefined }))}><option value="">None selected</option>{project.assets.filter(a => ["png","jpg","jpeg","webp","gif","avif"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                      <label className="field"><span>Scene transition</span><select value={activeSubscene.transition ?? "cut"} onChange={e => updateSubscene(s => ({ ...s, transition: e.target.value as NonNullable<Subscene["transition"]> }))}><option value="cut">Cut</option><option value="fade">Fade</option><option value="dissolve">Dissolve</option><option value="slide">Slide</option></select></label>
                    </div>
                    <div className="field-row">
                      <label className="field"><span>CG placement</span><select aria-label="CG placement" value={activeSubscene.cgPlacement ?? "foreground"} onChange={e => updateSubscene(s => ({ ...s, cgPlacement: e.target.value as NonNullable<Subscene["cgPlacement"]> }))}><option value="behind">Behind characters</option><option value="foreground">In front of characters</option></select></label>
                      <label className="field"><span>CG fit</span><select aria-label="CG fit" value={activeSubscene.cgFit ?? "contain"} onChange={e => updateSubscene(s => ({ ...s, cgFit: e.target.value as NonNullable<Subscene["cgFit"]> }))}><option value="contain">Contain · show full image</option><option value="cover">Cover · fill display area</option></select></label>
                    </div>
                    <label className="field"><span>Add overlay image</span><select aria-label="Add overlay image" value="" onChange={e => { const assetId = e.target.value; if (assetId) updateSubscene(s => ({ ...s, overlayAssetIds: [...(s.overlayAssetIds ?? []), assetId] })); }}><option value="">Choose an image to add…</option>{project.assets.filter(asset => ["png","jpg","jpeg","webp","gif","avif"].includes(asset.extension) && !(activeSubscene.overlayAssetIds ?? []).includes(asset.id)).map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label>
                    {(activeSubscene.overlayAssetIds ?? []).length > 0 && <div className="overlay-layer-list" aria-label="Overlay layer order">{(activeSubscene.overlayAssetIds ?? []).map((assetId, index) => {
                      const asset = project.assets.find(item => item.id === assetId);
                      const name = asset?.name ?? "Missing overlay asset";
                      return <div className="overlay-layer-row" key={assetId}><span className="overlay-layer-index">{index + 1}</span><strong>{name}</strong><div className="overlay-layer-actions"><button type="button" className="tiny-icon" aria-label={`Move overlay ${name} up`} title="Move up" disabled={index === 0} onClick={() => updateSubscene(s => { const ids = [...(s.overlayAssetIds ?? [])]; [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]]; return { ...s, overlayAssetIds: ids }; })}>↑</button><button type="button" className="tiny-icon" aria-label={`Move overlay ${name} down`} title="Move down" disabled={index === (activeSubscene.overlayAssetIds?.length ?? 0) - 1} onClick={() => updateSubscene(s => { const ids = [...(s.overlayAssetIds ?? [])]; [ids[index], ids[index + 1]] = [ids[index + 1], ids[index]]; return { ...s, overlayAssetIds: ids }; })}>↓</button><button type="button" className="tiny-icon danger" aria-label={`Remove overlay ${name}`} title="Remove overlay" onClick={() => updateSubscene(s => ({ ...s, overlayAssetIds: (s.overlayAssetIds ?? []).filter((_, i) => i !== index) }))}><X size={13}/></button></div></div>;
                    })}</div>}
                    <p className="field-hint">Overlay order is bottom-to-top: later entries render in front. Transparent PNG/WebP files work best for foreground elements and effects.</p>
                  </> : <>
                    <label className="field"><span>Prompt / optional narration</span><textarea rows={3} value={activeSubscene.text} onChange={e => updateSubscene(s => ({ ...s, text: e.target.value }))}/></label>
                    <div className="subsection-title">Choice options</div>
                    {activeSubscene.options.map((option, i) => <div className="option-row" key={option.id}>
                      <span className="option-index">{i + 1}</span><input aria-label={`Choice text · ${i + 1}`} value={option.text} onChange={e => updateSubscene(s => ({ ...s, options: s.options.map(o => o.id === option.id ? { ...o, text: e.target.value } : o) }))}/>
                      <label className="choice-destination"><span>Destination</span><select aria-label={`Choice destination · ${option.text || `Option ${i + 1}`}`} value={option.targetSceneId ?? ""} onChange={e => updateSubscene(s => ({ ...s, options: s.options.map(o => o.id === option.id ? { ...o, targetSceneId: e.target.value || undefined } : o) }))}><option value="">Use Storyboard routes</option>{project.scenes.map(scene => <option key={scene.id} value={scene.id}>{scene.name}</option>)}</select></label>
                      <label className="choice-condition"><span>Available when</span><input aria-label={`Choice condition · ${option.text || `Option ${i + 1}`}`} placeholder="Always available" value={option.condition ?? ""} onChange={e => updateSubscene(s => ({ ...s, options: s.options.map(o => o.id === option.id ? { ...o, condition: e.target.value || undefined } : o) }))}/></label>
                      <button className="tiny-icon" aria-label={`Remove choice ${i + 1}`} onClick={() => updateSubscene(s => ({ ...s, options: s.options.filter(o => o.id !== option.id) }))}><X size={14}/></button>
                    </div>)}
                    <p className="field-hint">Availability conditions use the same expression syntax as Storyboard routes, for example <code>trust &gt;= 5</code> or <code>disposition("anna") &gt; 60</code>. Options with false conditions are hidden during play.</p>
                    <button className="secondary-button" onClick={() => updateSubscene(s => ({ ...s, options: [...s.options, { id: makeId(), text: "New option" }] }))}><Plus size={14}/> Add option</button>
                    {activeSubscene.options.map(option => <div className="choice-effect-block" key={`choice-effects-${option.id}`}>{renderEffectEditor(option.effects ?? [], effects => updateSubscene(s => ({ ...s, options: s.options.map(item => item.id === option.id ? { ...item, effects } : item) })), `Effects · ${option.text || "Choice option"}`)}</div>)}
                  </>}
                  {renderEffectEditor(activeSubscene.effects ?? [], effects => updateSubscene(s => ({ ...s, effects })), "Effects on Sub-scene entry")}
                </div>
              </> : <div className="empty-editor"><Layers3 size={28}/><h3>No Sub-scene selected</h3><p>Add a Dialogue or Choice Sub-scene to begin authoring.</p></div>}
            </section>

            <section className="panel preview-panel">
              <div className="panel-header"><div><h2>Player Preview</h2><p>Approximate runtime presentation</p></div><button className="icon-button" onClick={startPreview}><CirclePlay size={16}/></button></div>
              <div key={activeSubscene?.id ?? "empty"} className={`vn-preview transition-${activeSubscene?.transition ?? "cut"}`} style={previewBackgroundUrl ? { backgroundImage: `linear-gradient(180deg, #10131b55, #10131bdd), url("${previewBackgroundUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
                <div className="preview-scene-label">VISUAL NOVEL PREVIEW</div>
                <div className="preview-character-stage">
                  {previewStageSprites.length ? previewStageSprites.map((stage, index) => <img key={stage.characterId + index} className={`preview-sprite-image position-${stage.position} stage-enter-${stage.entrance}`} style={{ zIndex: stage.layer }} src={stage.url} alt={stage.characterName} title={`${stage.characterName} · ${stage.expression}`}/>) : <div className="character-silhouette">✦</div>}
                </div>
                {previewCgUrl && <img className="preview-cg-image" style={{ zIndex: activeSubscene?.cgPlacement === "behind" ? 1 : 3, objectFit: activeSubscene?.cgFit ?? "contain" }} src={previewCgUrl} alt="CG / event illustration"/>}
                {previewOverlayUrls.map((overlay, index) => <img key={overlay.id} className="preview-overlay-image" style={{ zIndex: 100 + index }} src={overlay.url} alt={`Scene overlay · ${project.assets.find(asset => asset.id === overlay.id)?.name ?? "Missing asset"}`}/> )}
                <div className="dialogue-window"><div className="speaker-name">{activeSubscene?.speaker || "Narrator"}</div><p>{activeSubscene?.text || "Dialogue preview will appear here."}</p><div className="advance-mark">▼</div></div>
              </div>
              <div className="preview-caption"><span className="preview-live-dot"/> Live editor preview</div>
            </section>
          </div>}

          {workspace === "storyboard" && <div className="panel graph-panel">
            <div className="panel-header"><div><h2>Game Scene Connections</h2><p>Directed narrative graph · routing conditions are configured per connection</p></div><button className="secondary-button" onClick={addScene}><Plus size={14}/> Add Scene</button></div>
            <div className="graph-area"><ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onNodeDragStop={(_, node) => updateProject(p => ({ ...p, scenes: p.scenes.map(scene => scene.id === node.id ? { ...scene, storyboardPosition: { x: node.position.x, y: node.position.y } } : scene) }))} fitView onConnect={(connection: Connection) => {
              if (!connection.source || !connection.target || connection.source === "END" || connection.source === connection.target) return;
              const created = { id: makeId(), fromSceneId: connection.source, toSceneId: connection.target, condition: "", priority: project.connections.length + 1, fallback: false, enabled: true };
              updateProject(p => ({ ...p, connections: [...p.connections, created] }));
              setSelectedConnectionId(created.id);
              setNotice("Storyboard connection created");
            }} onEdgeClick={(_, edge) => {
              if (edge.id.startsWith("choice:")) {
                const optionId = edge.id.slice("choice:".length);
                for (const scene of project.scenes) {
                  const subscene = scene.subscenes.find(item => item.type === "choice" && item.options.some(option => option.id === optionId));
                  if (subscene) { setActiveSceneId(scene.id); setActiveSubsceneId(subscene.id); setWorkspace("scene"); return; }
                }
              }
              setSelectedConnectionId(edge.id);
            }}><Background color="#343b49" gap={22}/><MiniMap/><Controls/></ReactFlow></div>
            <div className="graph-note">Routes are evaluated when a Game Scene finishes. Lower numeric priority wins; equal priorities preserve connection creation order. If no regular condition matches, the first enabled fallback route is used. Use blank conditions for an unconditional route. A selected Choice option with a direct destination takes precedence over these connections for that playthrough. Purple dotted edges represent direct Choice destinations; select one to open its Choice editor.</div>
            <div className="route-editor">
              <div className="route-editor-heading"><strong>Connection properties</strong><button className="secondary-button" onClick={() => {
                const created = { id: makeId(), fromSceneId: activeSceneId, toSceneId: "END" as const, condition: "", priority: project.connections.length + 1, fallback: false, enabled: true };
                updateProject(p => ({ ...p, connections: [...p.connections, created] }));
                setSelectedConnectionId(created.id);
              }} disabled={!activeSceneId}><Plus size={13}/> Add End Game route</button></div>
              {selectedConnection ? <>
                <div className="route-fields">
                  <label className="field"><span>From Game Scene</span><select value={selectedConnection.fromSceneId} onChange={e => updateProject(p => ({ ...p, connections: p.connections.map(c => c.id === selectedConnection.id ? { ...c, fromSceneId: e.target.value } : c) }))}>{project.scenes.map(scene => <option key={scene.id} value={scene.id}>{scene.name}</option>)}</select></label>
                  <label className="field"><span>Destination</span><select value={selectedConnection.toSceneId} onChange={e => updateProject(p => ({ ...p, connections: p.connections.map(c => c.id === selectedConnection.id ? { ...c, toSceneId: e.target.value } : c) }))}><option value="END">End Game</option>{project.scenes.filter(scene => scene.id !== selectedConnection.fromSceneId).map(scene => <option key={scene.id} value={scene.id}>{scene.name}</option>)}</select></label>
                  <label className="field"><span>Condition expression</span><input value={selectedConnection.condition} placeholder='e.g. trust >= 3 && disposition("character-id") > 50' onChange={e => updateProject(p => ({ ...p, connections: p.connections.map(c => c.id === selectedConnection.id ? { ...c, condition: e.target.value } : c) }))}/></label>
                  <label className="field"><span>Priority (lower runs first)</span><input type="number" value={selectedConnection.priority} onChange={e => updateProject(p => ({ ...p, connections: p.connections.map(c => c.id === selectedConnection.id ? { ...c, priority: Number(e.target.value) } : c) }))}/></label>
                </div>
                <p className="route-help">Syntax: variable names, numbers, quoted text, true/false, parentheses, comparisons (==, !=, &gt;, &gt;=, &lt;, &lt;=), NOT (!), AND (&amp;&amp;), OR (||). Character disposition: disposition("character-id") &gt;= 60. Boolean variables act as flags. A fallback route must have a blank condition.</p>
                <div className="route-flags">
                  <label><input type="checkbox" checked={Boolean(selectedConnection.fallback)} onChange={e => updateProject(p => ({ ...p, connections: p.connections.map(c => c.id === selectedConnection.id ? { ...c, fallback: e.target.checked, condition: e.target.checked ? "" : c.condition } : c) }))}/> Fallback route</label>
                  <label><input type="checkbox" checked={selectedConnection.enabled !== false} onChange={e => updateProject(p => ({ ...p, connections: p.connections.map(c => c.id === selectedConnection.id ? { ...c, enabled: e.target.checked } : c) }))}/> Enabled</label>
                  <button className="secondary-button danger" onClick={() => { updateProject(p => ({ ...p, connections: p.connections.filter(c => c.id !== selectedConnection.id) })); setSelectedConnectionId(""); }}>Delete connection</button>
                </div>
              </> : <p className="empty-state">Select a graph connection or add an End Game route to edit its routing properties.</p>}
            </div>
            <div className="route-inspector">
              <div className="route-editor-heading"><strong>Route evaluator</strong><span>Scenario test state</span></div>
              <div className="route-test-controls">
                <label className="field"><span>Game Scene to finish</span><select value={effectiveRouteTestSceneId} onChange={e => { setRouteTestSceneId(e.target.value); setRouteTestMessage(""); }}>{project.scenes.map(scene => <option key={scene.id} value={scene.id}>{scene.name}</option>)}</select></label>
                <button className="secondary-button" onClick={() => {
                  const result = resolveSceneRoute(effectiveRouteTestSceneId, project.connections, routeTestContext);
                  if (result.kind === "route") setRouteTestMessage(`Next: ${project.scenes.find(scene => scene.id === result.destinationSceneId)?.name ?? result.destinationSceneId} · ${result.connection.fallback ? "Fallback" : result.connection.condition || "Always"} · Priority ${result.connection.priority}`);
                  else if (result.kind === "end") setRouteTestMessage(`End Game · ${result.connection.fallback ? "Fallback" : result.connection.condition || "Always"} · Priority ${result.connection.priority}`);
                  else if (result.kind === "none") setRouteTestMessage("No enabled route matched; this scene has no fallback.");
                  else setRouteTestMessage(`Route error: ${result.error}`);
                }}>Evaluate route</button>
              </div>
              <div className="route-test-state">
                <div className="route-editor-heading"><strong>Test state overrides</strong><button className="secondary-button" onClick={() => { setRouteTestVariableValues({}); setRouteTestDispositionValues({}); setRouteTestMessage(""); }}>Reset to project defaults</button></div>
                <p className="field-hint">Change these temporary values to test different branches. They do not modify the project or affect a playthrough.</p>
                <div className="route-test-value-grid">
                  {project.variables.map(variable => <label className="field" key={variable.id}><span>{variable.name}</span>
                    {variable.type === "boolean" ? <select aria-label={`Test variable · ${variable.name}`} value={String(routeTestVariableValues[variable.id] ?? variable.initialValue)} onChange={e => setRouteTestVariableValues(values => ({ ...values, [variable.id]: e.target.value === "true" }))}><option value="true">True</option><option value="false">False</option></select>
                      : <input aria-label={`Test variable · ${variable.name}`} type={variable.type === "number" ? "number" : "text"} value={String(routeTestVariableValues[variable.id] ?? variable.initialValue)} onChange={e => setRouteTestVariableValues(values => ({ ...values, [variable.id]: variable.type === "number" ? Number(e.target.value) : e.target.value }))}/>}
                  </label>)}
                  {project.characters.map(character => <label className="field" key={character.id}><span>{character.name} · disposition</span><input aria-label={`Test disposition · ${character.name}`} type="number" min="0" max="100" value={routeTestDispositionValues[character.id] ?? character.disposition} onChange={e => setRouteTestDispositionValues(values => ({ ...values, [character.id]: Number(e.target.value) }))}/></label>)}
                </div>
              </div>
              {routeTestMessage && <p className="route-test-result" role="status">{routeTestMessage}</p>}

              <section className="branch-debugger" aria-label="Branch debugger">
                <div className="route-editor-heading"><strong>Branch debugger</strong><button className="secondary-button" onClick={startBranchDebug}>Start simulation</button></div>
                <p className="field-hint">Run the selected Game Scene with the temporary test-state overrides above. Advance dialogue, choose available options, inspect state changes and routes, and step backward to replay an earlier decision. This simulation never changes project defaults or a real save slot.</p>
                {debugStep && debugScene && debugSubscene ? <>
                  <div className="debug-current"><strong>{debugScene.name}</strong><span>{debugSubscene.title} · {debugStep.subsceneIndex + 1}/{debugScene.subscenes.length}</span><p>{debugSubscene.text || (debugSubscene.type === "choice" ? "Choose an available branch." : "No dialogue text.")}</p></div>
                  {debugSubscene.type === "choice" && <div className="debug-choice-list">
                    {debugChoiceAvailability?.kind === "error" ? <p className="diagnostic-error">Choice condition error: {debugChoiceAvailability.error}</p> : debugSubscene.options.map(option => {
                      const available = debugChoiceAvailability?.kind === "ok" && debugChoiceAvailability.available.some(item => item.id === option.id);
                      return <button key={option.id} className="secondary-button" disabled={!available || Boolean(debugSelectedOptionId)} onClick={() => chooseDebugOption(option.id)}>{debugSelectedOptionId === option.id ? "Selected: " : available ? "Choose: " : "Unavailable: "}{option.text}</button>;
                    })}
                    {debugChoiceAvailability?.kind === "ok" && !debugChoiceAvailability.available.length && <p className="field-hint">No options are available. Advance to follow this Game Scene's Storyboard route.</p>}
                  </div>}
                  <div className="debug-state-grid">
                    <div><strong>Variables</strong>{project.variables.map(variable => <span key={variable.id}>{variable.name}: {String(debugStep.state.variables[variable.id] ?? variable.initialValue)}</span>)}</div>
                    <div><strong>Dispositions</strong>{project.characters.map(character => <span key={character.id}>{character.name}: {debugStep.state.dispositions[character.id] ?? character.disposition}</span>)}</div>
                  </div>
                  <div className="route-editor-heading">
                    <button className="secondary-button" disabled={!debugRun || debugRun.history.length < 2} onClick={stepBackBranchDebug}>Step back</button>
                    <span className="field-hint">Checkpoint {debugRun?.history.length ?? 1}</span>
                  </div>
                  <button className="play-button debug-advance" disabled={debugSubscene.type === "choice" && (debugChoiceAvailability?.kind === "error" || Boolean(debugChoiceAvailability?.kind === "ok" && debugChoiceAvailability.available.length && !debugSelectedOptionId))} onClick={advanceBranchDebug}>Advance simulation</button>
                </> : debugRun && <p className="route-test-result">{debugRun.step.kind === "end" ? "Simulation reached End Game." : debugRun.step.kind === "stopped" ? debugRun.step.message : "Simulation stopped."}</p>}
                {debugRun && <div className="debug-trace" aria-label="Branch trace"><strong>Execution trace</strong>{debugRun.trace.map((item, index) => <div key={index}><span>{index + 1}</span>{item}</div>)}</div>}
              </section>
              <div className="route-diagnostics">
                <strong>Project routing diagnostics · {routingDiagnostics.length}</strong>
                {routingDiagnostics.length ? routingDiagnostics.slice(0, 8).map((item, index) => <p key={`${item.connectionId ?? item.sceneId ?? "diagnostic"}-${index}`} className={`diagnostic-${item.severity}`}>{item.severity.toUpperCase()}: {item.message}</p>) : <p className="diagnostic-ok">No routing issues detected for the current project state.</p>}
              </div>
            </div>
          </div>}

          {workspace === "characters" && <div className="panel data-panel">
            <div className="panel-header"><div><h2>Character Manager</h2><p>{project.characters.length} character{project.characters.length === 1 ? "" : "s"} · profiles, expressions, and persistent disposition</p></div><button className="secondary-button" onClick={() => updateProject(p => ({ ...p, characters: [...p.characters, { id: makeId(), name: "New Character", disposition: 50, notes: "", description: "", defaultExpression: "neutral", spriteAssetIds: [] }] }))}><Plus size={14}/> Add Character</button></div>
            {project.characters.map(c => <div className="character-profile" key={c.id}>
              <div className="data-row"><label className="field"><span>Character name</span><input value={c.name} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, name: e.target.value } : x) }))}/></label><label className="field disposition-field"><span>Persistent disposition · {c.disposition}</span><input type="range" min="0" max="100" value={c.disposition} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, disposition: Number(e.target.value) } : x) }))}/></label><label className="field"><span>Default expression</span><input value={c.defaultExpression ?? ""} placeholder="neutral" onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, defaultExpression: e.target.value } : x) }))}/></label><button className="secondary-button character-duplicate" aria-label={"Duplicate character " + c.name} onClick={() => duplicateCharacter(c.id)}><Copy size={13}/> Duplicate</button><button className="tiny-icon danger" title="Delete character" aria-label={"Delete character " + c.name} onClick={() => deleteCharacter(c.id)}><Trash2 size={15}/></button></div>
              <div className="character-detail-grid">
                <label className="field"><span>Description / role</span><textarea rows={2} value={c.description ?? ""} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, description: e.target.value } : x) }))} placeholder="Character bio, role, personality..."/></label>
                <label className="field"><span>Character notes</span><textarea rows={2} value={c.notes} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, notes: e.target.value } : x) }))}/></label>
                <label className="field"><span>Portrait asset</span><select value={c.portraitAssetId ?? ""} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, portraitAssetId: e.target.value || undefined } : x) }))}><option value="">No portrait</option>{project.assets.filter(a => ["png","jpg","jpeg","webp","gif","avif"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                <label className="field"><span>Reusable sprite assets (Ctrl/Shift-select)</span><select multiple size={3} value={c.spriteAssetIds ?? []} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, spriteAssetIds: Array.from(e.target.selectedOptions).map(option => option.value) } : x) }))}>{project.assets.filter(a => ["png","jpg","jpeg","webp","gif","avif"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
              <div className="character-expression-library"><div className="route-editor-heading"><strong>Expression & mood library</strong><button className="secondary-button" onClick={() => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, expressions: [...(x.expressions ?? []), { name: `expression ${(x.expressions?.length ?? 0) + 1}` }] } : x) }))}><Plus size={12}/> Add Expression</button></div>{(c.expressions ?? []).map((expression, expressionIndex) => <div className="character-expression-row" key={`${c.id}-${expressionIndex}`}><label className="field"><span>Expression name</span><input aria-label={`Expression name · ${c.name}`} value={expression.name} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, expressions: (x.expressions ?? []).map((item, i) => i === expressionIndex ? { ...item, name: e.target.value } : item) } : x) }))}/></label><label className="field"><span>Expression sprite</span><select aria-label={`Expression sprite · ${c.name}`} value={expression.spriteAssetId ?? ""} onChange={e => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, expressions: (x.expressions ?? []).map((item, i) => i === expressionIndex ? { ...item, spriteAssetId: e.target.value || undefined } : item) } : x) }))}><option value="">Use character default sprite</option>{project.assets.filter(a => ["png","jpg","jpeg","webp","gif","avif"].includes(a.extension)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><button className="tiny-icon danger" title="Remove expression" onClick={() => updateProject(p => ({ ...p, characters: p.characters.map(x => x.id === c.id ? { ...x, expressions: (x.expressions ?? []).filter((_, i) => i !== expressionIndex) } : x) }))}><X size={13}/></button></div>)}</div>
              </div>
            </div>)}
          </div>}

          {workspace === "variables" && <div className="panel data-panel">
            <div className="panel-header"><div><h2>Global Variables & Flags</h2><p>Project-wide state values used by narrative conditions</p></div><button className="secondary-button" onClick={() => updateProject(p => ({ ...p, variables: [...p.variables, { id: makeId(), name: "new_variable", type: "number", initialValue: 0 }] }))}><Plus size={14}/> Add Variable</button></div>
            {project.variables.map(v => <div className="data-row variable-row" key={v.id}><label className="field"><span>Variable name</span><input value={v.name} onChange={e => updateProject(p => ({ ...p, variables: p.variables.map(x => x.id === v.id ? { ...x, name: e.target.value } : x) }))}/></label><label className="field"><span>Type</span><select value={v.type} onChange={e => updateProject(p => ({ ...p, variables: p.variables.map(x => x.id === v.id ? { ...x, type: e.target.value as typeof v.type, initialValue: e.target.value === "number" ? 0 : e.target.value === "boolean" ? false : "" } : x) }))}><option value="number">Number</option><option value="boolean">Boolean</option><option value="text">Text</option><option value="enum">Enumeration</option></select></label><label className="field"><span>Initial value</span><input value={String(v.initialValue)} onChange={e => updateProject(p => ({ ...p, variables: p.variables.map(x => x.id === v.id ? { ...x, initialValue: v.type === "number" ? Number(e.target.value) : v.type === "boolean" ? e.target.value === "true" : e.target.value } : x) }))}/></label><button className="tiny-icon danger" onClick={() => updateProject(p => ({ ...p, variables: p.variables.filter(x => x.id !== v.id) }))}><Trash2 size={15}/></button></div>)}
          </div>}

          {workspace === "assets" && <div className="panel data-panel">
            <div className="panel-header"><div><h2>Asset Library</h2><p>Files stored inside this browser project</p></div><button className="secondary-button" onClick={importAssets}><Plus size={14}/> Import Assets</button></div>
            {project.assets.length ? <div className="asset-grid">{project.assets.map(a => <div className="asset-card" key={a.id}><div className="asset-icon">{["mp3","ogg","wav"].includes(a.extension) ? <Volume2/> : <Image/>}</div><strong>{a.name}</strong><small>{a.extension.toUpperCase()} · {a.category}</small><code>{a.path.startsWith("asset://") ? "Stored in browser database" : a.path}</code></div>)}</div> : <div className="empty-state large"><Boxes size={30}/><h3>No assets imported</h3><p>Import image and audio files to reference them in your Sub-scenes.</p><button className="secondary-button" onClick={importAssets}><Plus size={14}/> Import Assets</button></div>}
          </div>}
        </main>
      </div>

      <footer className="statusbar"><span><span className="status-dot"/> {notice}</span><span>{projectPath || "Unsaved project"} · Schema v{project.schemaVersion}</span></footer>

      {playing && <div className="modal-backdrop">
        <div className="player-modal">
          <div className="player-top"><div><span className="eyebrow">RUNTIME PREVIEW</span><h2>{project.name}</h2></div><div className="player-save-controls"><select aria-label="Runtime save slot" value={runtimeSaveSlot} onChange={event => setRuntimeSaveSlot(event.target.value)}>{[1, 2, 3].map(slot => <option key={slot} value={`slot-${slot}`}>Slot {slot}{runtimeSaveSlots.some(item => item.slotId === `slot-${slot}`) ? " · saved" : ""}</option>)}</select><button className="secondary-button" onClick={() => void savePreviewSlot()}>Save Slot</button><button className="secondary-button" onClick={() => void loadPreviewSlot()}>Load Slot</button><button className="icon-button" onClick={() => setPlaying(false)} aria-label="Close preview"><X/></button></div></div>
          <AudioPreview projectId={project.projectId} subscene={currentPlayback} playing={playing} onError={setNotice}/>
          <div key={currentPlayback?.id ?? "empty"} className={`player-stage transition-${currentPlayback?.transition ?? "cut"}`}>
            <div className="player-art" style={previewBackgroundUrl ? { backgroundImage: `linear-gradient(180deg, #10131b22, #10131b66), url("${previewBackgroundUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
              {previewStageSprites.length ? <div className="preview-character-stage">{previewStageSprites.map((stage, index) => <img key={stage.characterId + index} className={`preview-sprite-image position-${stage.position} stage-enter-${stage.entrance}`} style={{ zIndex: stage.layer }} src={stage.url} alt={stage.characterName} title={`${stage.characterName} · ${stage.expression}`}/>)}</div> : <div className="player-star">✦</div>}
              {previewCgUrl && <img className="preview-cg-image" style={{ zIndex: currentPlayback?.cgPlacement === "behind" ? 1 : 3, objectFit: currentPlayback?.cgFit ?? "contain" }} src={previewCgUrl} alt="CG / event illustration"/>}
              {previewOverlayUrls.map((overlay, index) => <img key={overlay.id} className="preview-overlay-image" style={{ zIndex: 100 + index }} src={overlay.url} alt={`Scene overlay · ${project.assets.find(asset => asset.id === overlay.id)?.name ?? "Missing asset"}`}/> )}
            </div>
            <div className="player-dialogue"><strong>{currentPlayback?.speaker || "Narrator"}</strong><p>{currentPlayback?.text || "This Sub-scene has no dialogue text."}</p>
              {currentPlayback?.type === "choice" && <div className="player-choices">{previewChoiceAvailability?.kind === "error" ? <p className="choice-availability-error" role="alert">{previewChoiceAvailability.error}</p> : previewChoiceOptions.length ? previewChoiceOptions.map(o => <button key={o.id} disabled={Boolean(selectedChoiceId)} className={selectedChoiceId === o.id ? "selected-choice" : ""} onClick={() => {
                try { setRuntimeState(current => selectRuntimeChoice(project, current ?? initializeRuntimeState(project), currentPlayback.id, o.id)); setSelectedChoiceId(o.id); setNotice(`Selected: ${o.text} · state effects applied`); }
                catch (error) { setNotice(error instanceof Error ? error.message : "Choice selection failed"); }
              }}>{o.text}</button>) : <p className="choice-unavailable-message">No choices are available under the current story state. Continue to proceed.</p>}</div>}
            </div>
          </div>
          <div className="player-runtime-state">
            <strong>Live runtime state</strong>
            {project.variables.map(variable => <span key={variable.id}>{variable.name}: {String(runtimeState?.variables[variable.id] ?? variable.initialValue)}</span>)}
            {project.characters.map(character => <span key={character.id}>{character.name} disposition: {runtimeState?.dispositions[character.id] ?? character.disposition}</span>)}
          </div>
          <div className="player-controls"><span>Sub-scene {Math.min(playIndex + 1, activeScene?.subscenes.length ?? 1)} / {activeScene?.subscenes.length ?? 0}</span><button className="play-button" onClick={() => {
            const currentState = runtimeState ?? initializeRuntimeState(project);
            const result = activeScene ? advanceRuntime(project, activeScene.id, playIndex, currentState) : { kind: "stopped" as const, state: currentState, reason: "missing-scene" as const, message: "Current Game Scene no longer exists" };
            if (result.kind === "scene") {
              setRuntimeState(result.state); setSelectedChoiceId("");
              setActiveSceneId(result.sceneId); setActiveSubsceneId(result.subsceneId ?? ""); setPlayIndex(result.subsceneIndex);
              const nextScene = project.scenes.find(scene => scene.id === result.sceneId);
              if (nextScene && nextScene.id !== activeScene?.id) setNotice(`Preview routed to ${nextScene.name}`);
            } else {
              setRuntimeState(result.state);
              setNotice(result.kind === "end" ? "End Game route reached" : result.message);
              setPlaying(false);
            }
          }} disabled={currentPlayback?.type === "choice" && (previewChoiceAvailability?.kind === "error" || Boolean(previewChoiceOptions.length && !selectedChoiceId))}>{playIndex + 1 >= (activeScene?.subscenes.length ?? 0) ? "Finish Game Scene" : "Continue"} <ChevronDown size={14}/></button></div>
        </div>
      </div>}
    </div>
  );
}
