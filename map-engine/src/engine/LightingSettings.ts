import { t } from '../atlas/i18n';
import {
  DARK_SIGHT_LOOKS, DEFAULT_EXPLORED_COLOR, DEFAULT_UNEXPLORED_COLOR, darkSightLookOf, darkSightTintOf, exploredMemoryOn, litThresholdOf, sightOnDropOn, tokenVisionOn,
} from '../atlas/lighting/sceneLightingOptions';
import type { LightPanelField } from './LightPanel';
import type { SceneLight, SceneStore } from './sceneStore';

/**
 * La pantalla "Ajustes de iluminación" (`LightingSettingsPanel` de Atlas): cómo trata la
 * iluminación de la escena la visión y la memoria, y cómo se ve lo que los jugadores recuerdan y
 * lo que ven en la oscuridad. Dos columnas de renglones; cada uno escribe enseguida, y ninguno es
 * un paso de deshacer. Con la iluminación dinámica apagada, todo menos su interruptor queda apagado.
 */
export interface LightingSettings {
  title: string;
  closeLabel: string;
  columns: LightPanelField[][];
  close(): void;
}

export interface LightingSettingsDeps {
  store: SceneStore;
  /** Olvida todo lo explorado. */
  forgetExplored(): void;
  /** La pantalla a mostrar, o que ya no hay. */
  show(settings: LightingSettings | null): void;
}

export class LightingSettingsHost {
  private unsubscribe: (() => void) | null = null;
  /** El umbral mientras se arrastra: llega a la escena al soltar, como en Atlas, porque cada paso armaría la visión de nuevo y dejaría explorado todo lo que se ve. */
  private dragged: number | null = null;

  constructor(private readonly deps: LightingSettingsDeps) {}

  get isOpen(): boolean {
    return this.unsubscribe !== null;
  }

  open(): void {
    if (this.unsubscribe) return;
    this.unsubscribe = this.deps.store.subscribe((state, previous) => {
      if (state.lighting !== previous.lighting) this.draw();
    });
    this.draw();
  }

  close(): void {
    if (!this.unsubscribe) return;
    this.unsubscribe();
    this.unsubscribe = null;
    this.dragged = null;
    this.deps.show(null);
  }

  destroy(): void {
    this.close();
  }

  private draw(): void {
    const { store } = this.deps;
    const lighting = store.getState().lighting;
    const set = (changes: Partial<{ [Field in keyof SceneLight]: SceneLight[Field] | undefined }>): void => {
      const next: Record<string, unknown> = { ...store.getState().lighting };
      // Lo que vuelve a su valor por defecto no se guarda, como en Atlas.
      for (const [field, value] of Object.entries(changes)) {
        if (value === undefined) delete next[field];
        else next[field] = value;
      }
      store.getState().setLighting(next as unknown as SceneLight);
    };
    const off = !lighting.enabled;
    const threshold = this.dragged ?? Math.round(litThresholdOf(lighting) * 100);
    const tint = darkSightTintOf(lighting);
    const vision = tokenVisionOn(lighting);
    const memory = exploredMemoryOn(lighting);
    const onDrop = sightOnDropOn(lighting);
    this.deps.show({
      title: t('sceneLight.settings'),
      closeLabel: t('common.close'),
      columns: [
        [
          { id: 'dynamic', section: 0, type: 'setting', label: t('sceneLight.dynamic'), value: lighting.enabled, disabled: false, set: (enabled) => set({ enabled }) },
          {
            id: 'tokenVision', section: 0, type: 'setting', label: t('sceneLight.tokenVision'), hint: vision ? t('sceneLight.tokenVisionOn') : t('sceneLight.tokenVisionOff'),
            value: vision, disabled: off, set: (tokenVision) => set({ tokenVision }),
          },
          {
            id: 'memory', section: 0, type: 'setting', label: t('sceneLight.memory'), hint: memory ? t('sceneLight.memoryOn') : t('sceneLight.memoryOff'),
            value: memory, disabled: off, set: (exploredMemory) => set({ exploredMemory }),
          },
          {
            id: 'sightOnDrop', section: 0, type: 'setting', label: t('sceneLight.sightOnDrop'), hint: onDrop ? t('sceneLight.sightOnDropOn') : t('sceneLight.sightOnDropOff'),
            // Apagado es lo de siempre, y se guarda como nada elegido.
            value: onDrop, disabled: off, set: (on) => set({ sightOnDrop: on ? true : undefined }),
          },
          {
            id: 'litFrom', section: 0, type: 'slider', label: t('sceneLight.litFrom'), display: `${threshold} %`, disabled: off, value: threshold, min: 0, max: 100, step: 1,
            set: (percent) => {
              this.dragged = percent;
              this.draw();
            },
            settled: () => {
              const percent = this.dragged;
              this.dragged = null;
              if (percent !== null) set({ litThreshold: percent / 100 });
              this.draw();
            },
          },
        ],
        [
          { id: 'exploredColour', section: 0, type: 'picker', label: t('sceneLight.exploredColour'), value: lighting.exploredColor ?? DEFAULT_EXPLORED_COLOR, disabled: off, set: (exploredColor) => set({ exploredColor }) },
          { id: 'unexploredColour', section: 0, type: 'picker', label: t('sceneLight.unexploredColour'), value: lighting.unexploredColor ?? DEFAULT_UNEXPLORED_COLOR, disabled: off, set: (unexploredColor) => set({ unexploredColor }) },
          {
            id: 'darkSightLook', section: 0, type: 'segmented', label: t('sceneLight.darkSightLook'), shown: true, disabled: off, value: darkSightLookOf(lighting),
            options: DARK_SIGHT_LOOKS.map((look) => ({ value: look, label: t(`sceneLight.look.${look}`) })),
            // El del sistema se guarda como nada elegido.
            set: (look) => set({ darkSightLook: look === 'system' ? undefined : DARK_SIGHT_LOOKS.find((known) => known === look) }),
          },
          {
            id: 'darkSightTint', section: 0, type: 'picker', label: t('sceneLight.darkSightTint'), value: tint ?? '#ffffff', disabled: off, set: (darkSightTint) => set({ darkSightTint }),
            clear: { label: t('sceneLight.noTint'), disabled: off || tint === null, run: () => set({ darkSightTint: undefined }) },
          },
          { id: 'forget', section: 0, type: 'button', label: t('sceneLight.forgetExplored'), icon: 'rotate-ccw', disabled: off, run: () => this.deps.forgetExplored() },
        ],
      ],
      close: () => this.close(),
    });
  }
}
