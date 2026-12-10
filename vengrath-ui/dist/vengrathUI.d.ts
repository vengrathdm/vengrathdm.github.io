export type Mode = 'card' | 'stage' | 'bare';
export interface ThemeInfo { id: string; name: string; bar: string; text: string; accent: string; onAccent: string; fonts: string[]; title: string; description: string }
export interface ComponentInfo { id: string; name: string; group: string; groupLabel: string; how: string; why: string }
export interface GroupInfo { id: string; label: string; description: string; components: string[] }
export interface MountOptions { theme?: string; mode?: Mode; height?: number | string; page?: boolean; className?: string; style?: string }
export interface Config { themeBase: string; defaultTheme: string; fonts: boolean; hashLinks: 'block' | 'allow'; defaultMode: Mode }

export interface VengrathElement extends HTMLElement {
  theme: string | null; component: string | null; mode: Mode;
  /** Resolves when the specimen is rendered and initialised. */
  ready: Promise<this>;
  /** The specimen's interactive stage (`.s`). */ readonly stage: HTMLElement | null;
  readonly card: HTMLElement | null;
}
export interface VengrathGalleryElement extends HTMLElement { theme: string | null; tab: string | null; query: string; ready: Promise<this> }

export interface VengrathUIStatic {
  readonly name: 'Vengrath Interface Kit'; readonly shortName: 'Vengrath UI'; readonly packageName: 'vengrath-ui'; readonly version: string;
  readonly themes: ThemeInfo[]; readonly groups: GroupInfo[]; readonly components: ComponentInfo[];
  config(opts?: Partial<Config>): Config;
  setTheme(id: string): string; getTheme(): string;
  load(id: string): Promise<string>; preloadAll(): Promise<unknown>;
  find(nameOrId: string): ComponentInfo;
  create(component: string, opts?: MountOptions): VengrathElement;
  mount(target: string | Element, component: string, opts?: MountOptions): VengrathElement;
  mountAll(target: string | Element, opts?: MountOptions & { group?: string }): VengrathElement[];
  gallery(target: string | Element, opts?: { theme?: string; tab?: string; query?: string; chrome?: boolean | 'none' }): VengrathGalleryElement;
  themePicker(target: string | Element, opts?: { value?: string }): HTMLElement;
  archive(target: string | Element, opts?: { theme?: string }): HTMLElement;
  define(): void; slug(s: string): string;
}
declare const VengrathUI: VengrathUIStatic;
export default VengrathUI;
export { VengrathUI };
