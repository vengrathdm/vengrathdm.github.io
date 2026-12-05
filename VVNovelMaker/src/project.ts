import type { VNovelProject, GameScene, Subscene } from "./types";
import { evaluateCondition } from "./condition-engine";

export const makeId = () => crypto.randomUUID();

export function createStarterProject(name = "Untitled Visual Novel"): VNovelProject {
  const sceneId = makeId();
  const firstSubscene: Subscene = {
    id: makeId(),
    type: "dialogue",
    title: "Opening dialogue",
    speaker: "Narrator",
    text: "Your story begins here. Select this Sub-scene to edit its dialogue.",
    musicMode: "keep",
    options: []
  };
  const scene: GameScene = { id: sceneId, name: "Opening Scene", subscenes: [firstSubscene] };
  const now = new Date().toISOString();
  return {
    projectId: makeId(),
    createdAt: now,
    updatedAt: now,
    schemaVersion: 1,
    name,
    scenes: [scene],
    characters: [{ id: makeId(), name: "Anna", disposition: 50, notes: "" }],
    variables: [{ id: makeId(), name: "trust", type: "number", initialValue: 0 }],
    assets: [],
    connections: []
  };
}

export type ProjectValidation = { ok: true; project: VNovelProject } | { ok: false; error: string };

type UnknownRecord = Record<string, unknown>;
function record(value: unknown): value is UnknownRecord { return typeof value === "object" && value !== null && !Array.isArray(value); }
function requiredString(value: unknown): boolean { return typeof value === "string" && value.trim().length > 0; }
function optionalString(value: unknown): boolean { return value === undefined || typeof value === "string"; }
function stringArray(value: unknown): boolean { return Array.isArray(value) && value.every(item => typeof item === "string"); }
function finiteNumber(value: unknown): boolean { return typeof value === "number" && Number.isFinite(value); }
function optionalEnum(value: unknown, values: readonly string[]): boolean { return value === undefined || (typeof value === "string" && values.includes(value)); }
function validateEffect(value: unknown, path: string): string | undefined {
  if (!record(value)) return `${path} must be an object`;
  if (!requiredString(value.id)) return `${path}.id must be a non-empty string`;
  if (value.targetType !== "variable" && value.targetType !== "disposition") return `${path}.targetType is invalid`;
  if (!requiredString(value.targetId)) return `${path}.targetId must be a non-empty string`;
  if (!["set", "add", "subtract"].includes(String(value.operation))) return `${path}.operation is invalid`;
  if (!(typeof value.value === "string" || typeof value.value === "boolean" || finiteNumber(value.value))) return `${path}.value must be a finite number, Boolean, or string`;
  return undefined;
}
function validateStage(value: unknown, path: string): string | undefined {
  if (!record(value)) return `${path} must be an object`;
  if (!requiredString(value.characterId)) return `${path}.characterId must be a non-empty string`;
  if (!optionalString(value.spriteAssetId) || !optionalString(value.expression)) return `${path} has an invalid sprite or expression reference`;
  if (!optionalEnum(value.position, ["left", "center", "right"])) return `${path}.position is invalid`;
  if (value.layer !== undefined && !finiteNumber(value.layer)) return `${path}.layer must be a finite number`;
  if (value.visible !== undefined && typeof value.visible !== "boolean") return `${path}.visible must be a Boolean`;
  if (!optionalEnum(value.entrance, ["none", "fade", "reveal-left", "reveal-right", "rise"])) return `${path}.entrance is invalid`;
  return undefined;
}
function validateOption(value: unknown, path: string): string | undefined {
  if (!record(value)) return `${path} must be an object`;
  if (!requiredString(value.id) || typeof value.text !== "string" || !optionalString(value.targetSceneId) || !optionalString(value.condition)) return `${path} has invalid identity, text, target, or availability condition`;
  if (value.effects !== undefined) {
    if (!Array.isArray(value.effects)) return `${path}.effects must be an array`;
    for (let i = 0; i < value.effects.length; i++) { const issue = validateEffect(value.effects[i], `${path}.effects[${i}]`); if (issue) return issue; }
  }
  return undefined;
}
function validateSubscene(value: unknown, path: string): string | undefined {
  if (!record(value)) return `${path} must be an object`;
  if (!requiredString(value.id) || (value.type !== "dialogue" && value.type !== "choice")) return `${path} has invalid identity or type`;
  for (const key of ["title", "speaker", "text"]) if (typeof value[key] !== "string") return `${path}.${key} must be a string`;
  if (!["keep", "replace", "stop"].includes(String(value.musicMode))) return `${path}.musicMode is invalid`;
  if (!optionalEnum(value.ambienceMode, ["keep", "replace", "stop"])) return `${path}.ambienceMode is invalid`;
  if (!optionalEnum(value.transition, ["cut", "fade", "dissolve", "slide"])) return `${path}.transition is invalid`;
  if (!optionalEnum(value.cgPlacement, ["behind", "foreground"])) return `${path}.cgPlacement is invalid`;
  if (!optionalEnum(value.cgFit, ["contain", "cover"])) return `${path}.cgFit is invalid`;
  for (const key of ["backgroundAssetId", "characterAssetId", "cgAssetId", "voiceoverAssetId", "musicAssetId", "ambienceAssetId", "sfxAssetId"]) if (!optionalString(value[key])) return `${path}.${key} must be a string when present`;
  if (value.characterStages !== undefined) {
    if (!Array.isArray(value.characterStages)) return `${path}.characterStages must be an array`;
    for (let i = 0; i < value.characterStages.length; i++) { const issue = validateStage(value.characterStages[i], `${path}.characterStages[${i}]`); if (issue) return issue; }
  }
  if (value.overlayAssetIds !== undefined && !stringArray(value.overlayAssetIds)) return `${path}.overlayAssetIds must be an array of strings`;
  if (value.effects !== undefined) {
    if (!Array.isArray(value.effects)) return `${path}.effects must be an array`;
    for (let i = 0; i < value.effects.length; i++) { const issue = validateEffect(value.effects[i], `${path}.effects[${i}]`); if (issue) return issue; }
  }
  if (!Array.isArray(value.options)) return `${path}.options must be an array`;
  for (let i = 0; i < value.options.length; i++) { const issue = validateOption(value.options[i], `${path}.options[${i}]`); if (issue) return issue; }
  return undefined;
}
function validateProjectShape(value: unknown): string | undefined {
  if (!record(value)) return "Project must be an object";
  if (value.schemaVersion !== 1) return "Unsupported project schema version";
  if (!requiredString(value.name)) return "Project name must be a non-empty string";
  for (const key of ["projectId", "createdAt", "updatedAt"]) if (!optionalString(value[key])) return `Project ${key} must be a string when present`;
  for (const key of ["scenes", "characters", "variables", "assets", "connections"]) if (!Array.isArray(value[key])) return `Project ${key} must be an array`;
  const scenes = value.scenes as unknown[], characters = value.characters as unknown[], variables = value.variables as unknown[], assets = value.assets as unknown[], connections = value.connections as unknown[];
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i], path = `scenes[${i}]`;
    if (!record(scene)) return `${path} must be an object`;
    if (!requiredString(scene.id) || !requiredString(scene.name) || !Array.isArray(scene.subscenes)) return `${path} has invalid identity or Sub-scenes`;
    if (scene.storyboardPosition !== undefined && (!record(scene.storyboardPosition) || !finiteNumber(scene.storyboardPosition.x) || !finiteNumber(scene.storyboardPosition.y))) return `${path}.storyboardPosition must contain finite x and y coordinates`;
    for (let j = 0; j < scene.subscenes.length; j++) { const issue = validateSubscene(scene.subscenes[j], `${path}.subscenes[${j}]`); if (issue) return issue; }
  }
  const knownSceneIds = new Set(scenes.map(scene => (scene as Record<string, unknown>).id as string));
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i] as Record<string, unknown>;
    const subscenes = scene.subscenes as unknown[];
    for (let j = 0; j < subscenes.length; j++) {
      const subscene = subscenes[j] as Record<string, unknown>;
      const options = subscene.options as unknown[];
      for (let k = 0; k < options.length; k++) {
        const option = options[k] as Record<string, unknown>;
        if (typeof option.targetSceneId === "string" && option.targetSceneId && !knownSceneIds.has(option.targetSceneId)) return "scenes[" + i + "].subscenes[" + j + "].options[" + k + "].targetSceneId references a missing Game Scene";
      }
    }
  }
  for (let i = 0; i < characters.length; i++) {
    const character = characters[i], path = `characters[${i}]`;
    if (!record(character) || !requiredString(character.id) || !requiredString(character.name) || !finiteNumber(character.disposition) || typeof character.notes !== "string") return `${path} has invalid identity, disposition, or notes`;
    for (const key of ["description", "portraitAssetId", "defaultExpression"]) if (!optionalString(character[key])) return `${path}.${key} must be a string when present`;
    if (character.spriteAssetIds !== undefined && !stringArray(character.spriteAssetIds)) return `${path}.spriteAssetIds must be an array of strings`;
    if (character.expressions !== undefined) {
      if (!Array.isArray(character.expressions)) return `${path}.expressions must be an array`;
      for (let j = 0; j < character.expressions.length; j++) {
        const expression = character.expressions[j];
        if (!record(expression) || !requiredString(expression.name) || !optionalString(expression.spriteAssetId)) return `${path}.expressions[${j}] is invalid`;
      }
    }
  }
  for (let i = 0; i < variables.length; i++) {
    const variable = variables[i], path = `variables[${i}]`;
    if (!record(variable) || !requiredString(variable.id) || !requiredString(variable.name)) return `${path} has invalid identity`;
    const valid = variable.type === "number" ? finiteNumber(variable.initialValue)
      : variable.type === "boolean" ? typeof variable.initialValue === "boolean"
      : (variable.type === "text" || variable.type === "enum") ? typeof variable.initialValue === "string" : false;
    if (!valid) return `${path} has an invalid type or initialValue`;
  }
  const conditionContext = {
    variables: Object.fromEntries(variables.map(item => { const variable = item as Record<string, unknown>; return [variable.name as string, variable.initialValue as number | boolean | string]; })),
    dispositions: Object.fromEntries(characters.map(item => { const character = item as Record<string, unknown>; return [character.id as string, character.disposition as number]; }))
  };
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i] as Record<string, unknown>;
    for (let j = 0; j < (scene.subscenes as unknown[]).length; j++) {
      const subscene = (scene.subscenes as unknown[])[j] as Record<string, unknown>;
      if (subscene.type !== "choice") continue;
      for (let k = 0; k < (subscene.options as unknown[]).length; k++) {
        const option = (subscene.options as unknown[])[k] as Record<string, unknown>;
        if (typeof option.condition !== "string" || !option.condition.trim()) continue;
        const result = evaluateCondition(option.condition, conditionContext);
        if (!result.ok) return `scenes[${i}].subscenes[${j}].options[${k}].condition is invalid: ${result.error}`;
        if (typeof result.value !== "boolean") return `scenes[${i}].subscenes[${j}].options[${k}].condition must evaluate to a Boolean`;
      }
    }
  }
  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i], path = `assets[${i}]`;
    if (!record(asset) || !requiredString(asset.id) || typeof asset.name !== "string" || typeof asset.path !== "string" || typeof asset.extension !== "string" || !["background", "sprite", "audio", "cg", "ui", "other"].includes(String(asset.category))) return `${path} is invalid`;
  }
  for (let i = 0; i < connections.length; i++) {
    const connection = connections[i], path = `connections[${i}]`;
    if (!record(connection) || !requiredString(connection.id) || !requiredString(connection.fromSceneId) || !(requiredString(connection.toSceneId) || connection.toSceneId === "END") || typeof connection.condition !== "string" || !finiteNumber(connection.priority)) return `${path} is invalid`;
    if (connection.fallback !== undefined && typeof connection.fallback !== "boolean") return `${path}.fallback must be a Boolean`;
    if (connection.enabled !== undefined && typeof connection.enabled !== "boolean") return `${path}.enabled must be a Boolean`;
  }
  return undefined;
}

export function validateProject(value: unknown): ProjectValidation {
  const error = validateProjectShape(value);
  return error ? { ok: false, error } : { ok: true, project: value as VNovelProject };
}

export function isProject(value: unknown): value is VNovelProject {
  return validateProject(value).ok;
}
