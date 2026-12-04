import type { VNovelProject } from "./types";
import type { RuntimeState } from "./state-engine";

export interface RuntimeSnapshot {
  format: "vnovel-runtime-save";
  version: 1;
  projectSchemaVersion: 1;
  projectId?: string;
  savedAt: string;
  sceneId: string;
  subsceneId?: string;
  subsceneIndex: number;
  state: RuntimeState;
}
export interface RestoredRuntimeSnapshot {
  savedAt: string;
  sceneId: string;
  subsceneId?: string;
  subsceneIndex: number;
  state: RuntimeState;
}
type RecordValue = Record<string, unknown>;
function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function exactKeys(record: RecordValue, ids: string[]): boolean {
  const keys = Object.keys(record);
  return keys.length === ids.length && ids.every(id => Object.prototype.hasOwnProperty.call(record, id));
}
function validateState(project: VNovelProject, value: unknown): RuntimeState {
  if (!isRecord(value) || !isRecord(value.variables) || !isRecord(value.dispositions) || !isRecord(value.selectedChoices)) {
    throw new Error("Runtime save contains an invalid state object");
  }
  const variableIds = project.variables.map(item => item.id);
  if (!exactKeys(value.variables, variableIds)) throw new Error("Runtime save variables do not match the project");
  for (const variable of project.variables) {
    const current = value.variables[variable.id];
    const valid = variable.type === "number" ? typeof current === "number" && Number.isFinite(current)
      : variable.type === "boolean" ? typeof current === "boolean"
      : typeof current === "string";
    if (!valid) throw new Error(`Runtime save value for variable "${variable.name}" has the wrong type`);
  }
  const characterIds = project.characters.map(item => item.id);
  if (!exactKeys(value.dispositions, characterIds)) throw new Error("Runtime save dispositions do not match the project");
  for (const character of project.characters) {
    const current = value.dispositions[character.id];
    if (typeof current !== "number" || !Number.isFinite(current)) throw new Error(`Runtime save disposition for "${character.name}" is invalid`);
  }
  for (const [subsceneId, optionId] of Object.entries(value.selectedChoices)) {
    if (typeof optionId !== "string") throw new Error("Runtime save contains an invalid selected Choice");
    const subscene = project.scenes.flatMap(scene => scene.subscenes).find(item => item.id === subsceneId);
    if (!subscene || subscene.type !== "choice" || !subscene.options.some(option => option.id === optionId)) {
      throw new Error(`Runtime save references an unknown Choice selection "${subsceneId}"`);
    }
  }
  return {
    variables: { ...value.variables } as RuntimeState["variables"],
    dispositions: { ...value.dispositions } as RuntimeState["dispositions"],
    selectedChoices: { ...value.selectedChoices } as RuntimeState["selectedChoices"]
  };
}
function validatePosition(project: VNovelProject, sceneId: string, subsceneIndex: number, subsceneId?: string): void {
  const scene = project.scenes.find(item => item.id === sceneId);
  if (!scene) throw new Error("Runtime save references a Game Scene that does not exist");
  if (!Number.isInteger(subsceneIndex) || subsceneIndex < 0) throw new Error("Runtime save has an invalid Sub-scene index");
  if (scene.subscenes.length === 0) {
    if (subsceneIndex !== 0 || subsceneId !== undefined) throw new Error("Runtime save position does not match the empty Game Scene");
    return;
  }
  const current = scene.subscenes[subsceneIndex];
  if (!current || current.id !== subsceneId) throw new Error("Runtime save Sub-scene position no longer matches the project");
}
export function createRuntimeSnapshot(
  project: VNovelProject,
  sceneId: string,
  subsceneIndex: number,
  state: RuntimeState,
  savedAt = new Date().toISOString()
): RuntimeSnapshot {
  const scene = project.scenes.find(item => item.id === sceneId);
  const subscene = scene?.subscenes[subsceneIndex];
  validatePosition(project, sceneId, subsceneIndex, subscene?.id);
  if (!Number.isFinite(Date.parse(savedAt))) throw new Error("Runtime save timestamp is invalid");
  const checkedState = validateState(project, state);
  return {
    format: "vnovel-runtime-save",
    version: 1,
    projectSchemaVersion: 1,
    projectId: project.projectId,
    savedAt,
    sceneId,
    subsceneId: subscene?.id,
    subsceneIndex,
    state: checkedState
  };
}
/** Validates an untrusted save payload and restores the editor/player-independent runtime position and state. */
export function restoreRuntimeSnapshot(project: VNovelProject, value: unknown): RestoredRuntimeSnapshot {
  if (!isRecord(value) || value.format !== "vnovel-runtime-save" || value.version !== 1 || value.projectSchemaVersion !== project.schemaVersion) {
    throw new Error("Unsupported or malformed runtime save format");
  }
  if (value.projectId !== project.projectId) throw new Error("Runtime save belongs to a different project");
  if (typeof value.savedAt !== "string" || !Number.isFinite(Date.parse(value.savedAt))) throw new Error("Runtime save timestamp is invalid");
  if (typeof value.sceneId !== "string" || typeof value.subsceneIndex !== "number" || !Number.isInteger(value.subsceneIndex)) {
    throw new Error("Runtime save position is invalid");
  }
  if (value.subsceneId !== undefined && typeof value.subsceneId !== "string") throw new Error("Runtime save Sub-scene ID is invalid");
  validatePosition(project, value.sceneId, value.subsceneIndex, value.subsceneId as string | undefined);
  return {
    savedAt: value.savedAt,
    sceneId: value.sceneId,
    subsceneId: value.subsceneId as string | undefined,
    subsceneIndex: value.subsceneIndex,
    state: validateState(project, value.state)
  };
}
