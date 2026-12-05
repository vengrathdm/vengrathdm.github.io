export type SubsceneType = "dialogue" | "choice";
export type VariableType = "number" | "boolean" | "text" | "enum";

export interface Asset {
  id: string;
  name: string;
  path: string;
  extension: string;
  category: "background" | "sprite" | "audio" | "cg" | "ui" | "other";
}

export interface StateEffect {
  id: string;
  targetType: "variable" | "disposition";
  targetId: string;
  operation: "set" | "add" | "subtract";
  value: number | boolean | string;
}

export interface ChoiceOption {
  id: string;
  text: string;
  /** Optional direct destination after the containing Game Scene completes. */
  targetSceneId?: string;
  /** Optional condition controlling whether this option is offered; empty means always available. */
  condition?: string;
  effects?: StateEffect[];
}

export interface CharacterStage {
  characterId: string;
  spriteAssetId?: string;
  expression?: string;
  position?: "left" | "center" | "right";
  /** Higher values render in front of lower values. */
  layer?: number;
  /** Entrance animation played when this Sub-scene is entered. */
  entrance?: "none" | "fade" | "reveal-left" | "reveal-right" | "rise";
  /** Hidden stages retain their authored settings but are omitted from preview. */
  visible?: boolean;
}

export interface Subscene {
  id: string;
  type: SubsceneType;
  title: string;
  speaker: string;
  text: string;
  backgroundAssetId?: string;
  characterAssetId?: string;
  characterStages?: CharacterStage[];
  cgAssetId?: string;
  /** CG position relative to staged characters. */
  cgPlacement?: "behind" | "foreground";
  /** How the CG artwork fills its display area. */
  cgFit?: "contain" | "cover";
  /** Additional visual layers rendered above character sprites and below the dialogue UI. */
  overlayAssetIds?: string[];
  voiceoverAssetId?: string;
  transition?: "cut" | "fade" | "dissolve" | "slide";
  musicMode: "keep" | "replace" | "stop";
  musicAssetId?: string;
  ambienceMode?: "keep" | "replace" | "stop";
  ambienceAssetId?: string;
  sfxAssetId?: string;
  /** Applied once when this Sub-scene is entered. */
  effects?: StateEffect[];
  options: ChoiceOption[];
}

export interface GameScene {
  id: string;
  name: string;
  subscenes: Subscene[];
  /** Optional persisted Storyboard canvas coordinates in flow-space pixels. */
  storyboardPosition?: { x: number; y: number };
}

export interface GameVariable {
  id: string;
  name: string;
  type: VariableType;
  initialValue: number | boolean | string;
}

export interface CharacterExpression {
  /** Author-defined expression/mood label used by the staging selector. */
  name: string;
  /** Optional sprite override used when this expression is selected. */
  spriteAssetId?: string;
}

export interface Character {
  id: string;
  name: string;
  disposition: number;
  notes: string;
  description?: string;
  portraitAssetId?: string;
  spriteAssetIds?: string[];
  defaultExpression?: string;
  /** Reusable named expressions with optional expression-specific sprite artwork. */
  expressions?: CharacterExpression[];
}

export interface SceneConnection {
  id: string;
  fromSceneId: string;
  toSceneId: string | "END";
  condition: string;
  priority: number;
  fallback?: boolean;
  enabled?: boolean;
}

export interface VNovelProject {
  /** Stable local library identity; absent in legacy 0.2 JSON files. */
  projectId?: string;
  createdAt?: string;
  updatedAt?: string;
  schemaVersion: 1;
  name: string;
  scenes: GameScene[];
  characters: Character[];
  variables: GameVariable[];
  assets: Asset[];
  connections: SceneConnection[];
}
