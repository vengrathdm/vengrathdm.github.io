import type { VNovelProject, GameScene, Subscene } from "./types";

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

export function isProject(value: unknown): value is VNovelProject {
  if (!value || typeof value !== "object") return false;
  const p = value as Partial<VNovelProject>;
  return p.schemaVersion === 1 && typeof p.name === "string" &&
    Array.isArray(p.scenes) && Array.isArray(p.characters) &&
    Array.isArray(p.variables) && Array.isArray(p.assets) &&
    Array.isArray(p.connections);
}
