import type { VNovelProject, StateEffect } from "./types";
import type { ConditionContext } from "./condition-engine";
export interface RuntimeState {
  variables: Record<string, number | boolean | string>;
  dispositions: Record<string, number>;
  selectedChoices: Record<string, string>;
}
export function initializeRuntimeState(project: VNovelProject): RuntimeState {
  return {
    variables: Object.fromEntries(project.variables.map(variable => [variable.id, variable.initialValue])),
    dispositions: Object.fromEntries(project.characters.map(character => [character.id, character.disposition])),
    selectedChoices: {}
  };
}
function applyNumeric(current: number, effect: StateEffect): number {
  if (typeof effect.value !== "number" || !Number.isFinite(effect.value)) throw new Error("Numeric state effects require a finite numeric value");
  if (effect.operation === "set") return effect.value;
  return effect.operation === "add" ? current + effect.value : current - effect.value;
}
export function applyStateEffects(state: RuntimeState, effects: StateEffect[] | undefined, project: VNovelProject): RuntimeState {
  const next: RuntimeState = { variables: { ...state.variables }, dispositions: { ...state.dispositions }, selectedChoices: { ...state.selectedChoices } };
  for (const effect of effects ?? []) {
    if (effect.targetType === "disposition") {
      if (!project.characters.some(character => character.id === effect.targetId)) throw new Error(`State effect references missing character "${effect.targetId}"`);
      const current = next.dispositions[effect.targetId];
      const updated = applyNumeric(current, effect);
      next.dispositions[effect.targetId] = Math.max(0, Math.min(100, updated));
      continue;
    }
    const variable = project.variables.find(item => item.id === effect.targetId);
    if (!variable) throw new Error(`State effect references missing variable "${effect.targetId}"`);
    const current = next.variables[variable.id] ?? variable.initialValue;
    if (variable.type === "number") {
      if (typeof current !== "number") throw new Error(`Runtime value for "${variable.name}" is not numeric`);
      next.variables[variable.id] = applyNumeric(current, effect);
      continue;
    }
    if (effect.operation !== "set") throw new Error(`Only Set is valid for ${variable.type} variable "${variable.name}"`);
    if (variable.type === "boolean" && typeof effect.value !== "boolean") throw new Error(`Boolean variable "${variable.name}" requires true or false`);
    if ((variable.type === "text" || variable.type === "enum") && typeof effect.value !== "string") throw new Error(`Text variable "${variable.name}" requires a text value`);
    next.variables[variable.id] = effect.value;
  }
  return next;
}
export function recordChoice(state: RuntimeState, subsceneId: string, optionId: string): RuntimeState {
  return { ...state, selectedChoices: { ...state.selectedChoices, [subsceneId]: optionId } };
}
export function createConditionContext(project: VNovelProject, state: RuntimeState): ConditionContext {
  return {
    variables: Object.fromEntries(project.variables.map(variable => [variable.name, state.variables[variable.id] ?? variable.initialValue])),
    dispositions: { ...state.dispositions }
  };
}
