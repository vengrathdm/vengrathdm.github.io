import type { GameScene, VNovelProject } from "./types";
import { evaluateCondition, resolveSceneRoute } from "./condition-engine";
import { applyStateEffects, createConditionContext, initializeRuntimeState, recordChoice, type RuntimeState } from "./state-engine";
import type { ChoiceOption, Subscene } from "./types";

export type RuntimeStep =
  | { kind: "scene"; sceneId: string; subsceneId?: string; subsceneIndex: number; state: RuntimeState }
  | { kind: "end"; state: RuntimeState; connectionId: string }
  | { kind: "stopped"; state: RuntimeState; reason: "missing-scene" | "missing-destination" | "no-route" | "route-error" | "choice-required" | "choice-condition-error"; message: string };


export type ChoiceAvailability =
  | { kind: "ok"; available: ChoiceOption[]; unavailable: ChoiceOption[] }
  | { kind: "error"; optionId: string; error: string };

/** Evaluates each Choice option against the current story state without changing it. */
export function evaluateChoiceAvailability(project: VNovelProject, subscene: Subscene, state: RuntimeState): ChoiceAvailability {
  if (subscene.type !== "choice") return { kind: "ok", available: [], unavailable: [] };
  const context = createConditionContext(project, state);
  const available: ChoiceOption[] = [], unavailable: ChoiceOption[] = [];
  for (const option of subscene.options) {
    const result = evaluateCondition(option.condition ?? "", context);
    if (!result.ok) return { kind: "error", optionId: option.id, error: result.error };
    (result.value ? available : unavailable).push(option);
  }
  return { kind: "ok", available, unavailable };
}

function enterScene(project: VNovelProject, scene: GameScene, state: RuntimeState): RuntimeStep {
  const first = scene.subscenes[0];
  return {
    kind: "scene",
    sceneId: scene.id,
    subsceneId: first?.id,
    subsceneIndex: 0,
    state: first ? applyStateEffects(state, first.effects, project) : state
  };
}

/** Starts a story at a Game Scene and applies its first Sub-scene effects exactly once. */
export function startRuntime(project: VNovelProject, sceneId: string, initialState: RuntimeState = initializeRuntimeState(project)): RuntimeStep {
  const scene = project.scenes.find(item => item.id === sceneId);
  if (!scene) {
    return { kind: "stopped", state: initialState, reason: "missing-scene", message: "Starting Game Scene does not exist" };
  }
  return enterScene(project, scene, initialState);
}

/** Applies a selected Choice's effects and records it for future conditions and saves. */
export function selectRuntimeChoice(project: VNovelProject, state: RuntimeState, subsceneId: string, optionId: string): RuntimeState {
  const subscene = project.scenes.flatMap(scene => scene.subscenes).find(item => item.id === subsceneId);
  if (!subscene || subscene.type !== "choice") throw new Error("The selected Sub-scene is not a Choice");
  if (Object.prototype.hasOwnProperty.call(state.selectedChoices, subsceneId)) throw new Error("A Choice has already been selected for this Sub-scene");
  const option = subscene.options.find(item => item.id === optionId);
  if (!option) throw new Error("The selected Choice option does not exist");
  const availability = evaluateChoiceAvailability(project, subscene, state);
  if (availability.kind === "error") throw new Error(`Choice condition is invalid: ${availability.error}`);
  if (!availability.available.some(item => item.id === optionId)) throw new Error("The selected Choice option is unavailable under the current story state");
  return recordChoice(applyStateEffects(state, option.effects, project), subsceneId, optionId);
}

/** Advances one Sub-scene, or resolves the completed Game Scene's outgoing route. */
export function advanceRuntime(project: VNovelProject, sceneId: string, subsceneIndex: number, state: RuntimeState): RuntimeStep {
  const scene = project.scenes.find(item => item.id === sceneId);
  if (!scene) return { kind: "stopped", state, reason: "missing-scene", message: "Current Game Scene no longer exists" };
  if (!Number.isInteger(subsceneIndex) || subsceneIndex < 0 || (scene.subscenes.length > 0 && subsceneIndex >= scene.subscenes.length)) {
    return { kind: "stopped", state, reason: "missing-scene", message: "Current Sub-scene position is invalid" };
  }
  const currentSubscene = scene.subscenes[subsceneIndex];
  if (currentSubscene?.type === "choice" && !Object.prototype.hasOwnProperty.call(state.selectedChoices, currentSubscene.id)) {
    const availability = evaluateChoiceAvailability(project, currentSubscene, state);
    if (availability.kind === "error") return { kind: "stopped", state, reason: "choice-condition-error", message: `Choice condition is invalid: ${availability.error}` };
    if (availability.available.length) return { kind: "stopped", state, reason: "choice-required", message: "Select an available Choice option before continuing" };
  }
  const nextIndex = subsceneIndex + 1;
  if (nextIndex < scene.subscenes.length) {
    const next = scene.subscenes[nextIndex];
    return { kind: "scene", sceneId: scene.id, subsceneId: next.id, subsceneIndex: nextIndex, state: applyStateEffects(state, next.effects, project) };
  }

  const latestSelectedChoice = [...scene.subscenes].reverse().find(subscene => Object.prototype.hasOwnProperty.call(state.selectedChoices, subscene.id));
  const selectedOption = latestSelectedChoice?.options.find(option => option.id === state.selectedChoices[latestSelectedChoice.id]);
  const directChoiceDestination = selectedOption?.targetSceneId;
  if (directChoiceDestination) {
    const destination = project.scenes.find(item => item.id === directChoiceDestination);
    if (!destination) return { kind: "stopped", state, reason: "missing-destination", message: "Selected Choice destination is missing" };
    return enterScene(project, destination, state);
  }

  const route = resolveSceneRoute(scene.id, project.connections, createConditionContext(project, state));
  if (route.kind === "end") return { kind: "end", state, connectionId: route.connection.id };
  if (route.kind === "error") return { kind: "stopped", state, reason: "route-error", message: route.error };
  if (route.kind === "none") return { kind: "stopped", state, reason: "no-route", message: "No matching route; preview ended" };
  const destination = project.scenes.find(item => item.id === route.destinationSceneId);
  if (!destination) return { kind: "stopped", state, reason: "missing-destination", message: "Route destination is missing" };
  return enterScene(project, destination, state);
}
