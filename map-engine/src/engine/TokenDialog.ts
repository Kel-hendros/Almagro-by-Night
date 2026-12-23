import { portraitLayout, readFrames, type PortraitFrames } from './portraitFrames';
import { DEFAULT_BODY, eyes } from './heights';
import { ARM } from './animatedPortrait';
import { computeTokenPixelSize, computeTokenStrokeWidth } from '../atlas/pixi/token-renderer/tokenSizing';
import { getTokenRingOuterDiameter } from '../atlas/pixi/token-renderer/tokenRingMetrics';
import { chosenSpeed } from '../atlas/creatures/statblockSpeeds';
import { unitLabelFor } from '../atlas/grid/measurementFormat';
import { t } from '../atlas/i18n';
import { defaultLightPreset, emissionOf } from '../atlas/lighting/lightPresetChoice';
import type { LightEmission, TokenVision } from '../atlas/types/lightingTypes';
import type { SenseDefinition } from '../atlas/types/senseTypes';
import { numberText, parseNumberText, positiveNumber } from '../atlas/utils/numberInput';
import { coneAngle } from '../atlas/vision/visionCone';
import type { AtlasStore } from './atlasStore';
import { emissionFields, type LightPanelField } from './LightPanel';
import { speedTokenOf } from './Movement';
import { visionOf, type MapToken, type SceneStore, type TokenChanges } from './sceneStore';
import { CHOSEN_SENSES, listedSenses, TOUCH } from './v20Senses';

/** Un número que se escribe; vacío es lo que dice `placeholder` ("Ilimitado"). */
export interface TokenDialogNumber {
  id: string;
  label: string;
  text: string;
  placeholder: string;
  /** Lo que dice el botón que lo vacía. */
  resetLabel: string;
  hint?: string;
  min: number;
  max?: number;
  typed(text: string): void;
}

/** Un renglón del diálogo "Editar token". `id` es el mismo mientras el renglón sea el mismo. */
export type TokenDialogRow =
  | { type: 'name'; id: string; label: string; value: string; placeholder: string; typed(text: string): void }
  | { type: 'switch'; id: string; label: string; hint?: string; value: boolean; set(value: boolean): void }
  /** Números de a dos por renglón. */
  | { type: 'numbers'; id: string; fields: TokenDialogNumber[] }
  /** La luz que lleva, con los renglones del panel de una luz. */
  | { type: 'light'; id: string; fields: LightPanelField[] };

export interface TokenDialogSection {
  id: string;
  title: string;
  rows: TokenDialogRow[];
}

/**
 * El diálogo "Editar token" (`EditTokenModal` de Atlas): dos columnas de secciones, lo del token
 * a la izquierda (nombre, visión) y la luz que lleva a la derecha. Nada cambia en el mapa hasta
 * Guardar.
 */
export interface TokenDialog {
  tokenId: string;
  title: string;
  columns: TokenDialogSection[][];
  portrait?: {
    url: string; name: string; color: number; height: number; eye: number; diameter: number;
    layout: typeof portraitLayout;
    frames: PortraitFrames;
    set(frames: PortraitFrames): void;
  };
  closeLabel: string;
  cancelLabel: string;
  saveLabel: string;
  save(): void;
  close(): void;
}

interface Values {
  frames: PortraitFrames;
  name: string;
  showNameplate: boolean;
  /** Su velocidad propia, en metros, como se escribe; vacío sigue la de su ficha, y si no la del mapa. */
  speed: string;
  elevation: string;
  bodyHeight: string;
  eyeHeight: string;
  /** Como se escriben: en metros y en grados; vacío es sin límite, y todo alrededor. */
  /** `senses`: por id, si la ficha lo tiene y su alcance como se escribe (vacío es el del sentido). El tacto lo tiene siempre. */
  vision: { enabled: boolean; range: string; angle: string; senses: Record<string, { on: boolean; range: string }> };
  /** La luz se guarda aunque esté apagada, así volver a prenderla no pierde nada (`LightForm` de Atlas). */
  light: { on: boolean; emission: LightEmission };
}

export interface TokenDialogDeps {
  atlas: AtlasStore;
  store: SceneStore;
  /** El diálogo a mostrar, o que ya no hay. */
  show(dialog: TokenDialog | null): void;
  /** Guarda lo que cambió en el token. */
  change(id: string, changes: TokenChanges): void;
}

/**
 * El diálogo de un token, para que lo dibuje quien usa el motor. Hace lo que `EditTokenModal`,
 * `EditTokenSections` y `TokenLightingFields` de Atlas, que son de React y no se pueden traer: qué
 * renglones hay, qué dice cada uno y qué se guarda, con las mismas funciones de Atlas. De lo que
 * tiene el de Atlas faltan los que este mapa todavía no usa: los recursos y la
 * lista de sentidos.
 */
export class TokenDialogHost {
  private open: { tokenId: string; initial: Values; values: Values } | null = null;

  constructor(private readonly deps: TokenDialogDeps) {}

  destroy(): void {
    this.close();
  }

  /** Abre el diálogo del token; con otro abierto, lo reemplaza. */
  edit(tokenId: string): void {
    const token = this.deps.store.getState().tokens[tokenId];
    if (!token) return;
    const vision = visionOf(token);
    const initial: Values = {
      frames: token.portraitFrames ?? {},
      name: token.name,
      showNameplate: token.showNameplate ?? false,
      speed: numberText(token.speed),
      elevation: numberText(token.elevation),
      bodyHeight: numberText(token.bodyHeight),
      eyeHeight: numberText(token.eyeHeight),
      vision: { enabled: vision.enabled, range: numberText(vision.range), angle: numberText(vision.angle), senses: senseValues(vision) },
      light: { on: token.light !== undefined, emission: token.light ?? emissionOf(defaultLightPreset(this.deps.atlas.lightPresets())) },
    };
    this.open = { tokenId, initial, values: initial };
    this.deps.show(this.dialog());
  }

  close(): void {
    if (!this.open) return;
    this.open = null;
    this.deps.show(null);
  }

  private set(changes: Partial<Values>): void {
    if (!this.open) return;
    this.open.values = { ...this.open.values, ...changes };
    this.deps.show(this.dialog());
  }

  /**
   * Guarda solo lo que el diálogo cambió, sobre el token como está ahora (`handleSave` de Atlas):
   * el mapa sigue mientras el diálogo está abierto, y un campo que no se tocó no vuelve atrás.
   */
  private save(): void {
    if (!this.open) return;
    const { tokenId, initial, values } = this.open;
    const current = this.deps.store.getState().tokens[tokenId];
    const changed = <Key extends keyof Values>(key: Key): boolean => JSON.stringify(values[key]) !== JSON.stringify(initial[key]);
    const changes: TokenChanges = {
      ...(changed('frames') && { portraitFrames: readFrames(values.frames) }),
      ...(changed('name') && { name: values.name.trim() || current?.name }),
      ...(changed('showNameplate') && { showNameplate: values.showNameplate || undefined }),
      ...(changed('elevation') && { elevation: Number.isFinite(Number(values.elevation)) ? Number(values.elevation) || undefined : undefined }),
      ...(changed('bodyHeight') && { bodyHeight: positiveNumber(parseNumberText(values.bodyHeight)) }),
      ...(changed('eyeHeight') && { eyeHeight: positiveNumber(parseNumberText(values.eyeHeight)) }),
      ...(changed('speed') && { speed: positiveNumber(parseNumberText(values.speed)) }),
      ...(changed('vision') && current && { vision: visionFromValues(values.vision, current) }),
      ...(changed('light') && { light: values.light.on ? values.light.emission : undefined }),
    };
    if (current && Object.keys(changes).length > 0) this.deps.change(tokenId, changes);
    this.close();
  }

  private dialog(): TokenDialog {
    const { tokenId, values } = this.open!;
    const { vision, light } = values;
    const settings = this.deps.atlas.measurement();
    const unit = unitLabelFor(settings.unitType, settings.unitName);
    // Lo que dice el campo mientras el token no tiene velocidad propia: con cuál se mueve y de dónde sale (`inherited` de Atlas).
    const { movement } = this.deps.atlas;
    const drawn = this.deps.store.getState().tokens[tokenId];
    const height = positiveNumber(parseNumberText(values.bodyHeight)) ?? DEFAULT_BODY;
    const eyeHeight = positiveNumber(parseNumberText(values.eyeHeight));
    const grid = this.deps.store.getState().grid;
    const diameter = getTokenRingOuterDiameter(computeTokenPixelSize(grid.size, drawn?.size ?? 1),
      computeTokenStrokeWidth(grid.size)) * grid.metersPerCell / grid.size;
    const sheetSpeed = drawn ? chosenSpeed(movement.choicesOf(speedTokenOf(drawn)), drawn.speedKind)?.speed : undefined;
    const defaultSpeed = movement.rules().speed;
    const inherited = sheetSpeed !== undefined
      ? `Según su ficha: ${sheetSpeed}`
      : defaultSpeed === undefined ? t('editToken.none') : t('editToken.speedDefault', { value: String(defaultSpeed) });
    const token: TokenDialogSection = {
      id: 'token',
      title: t('editToken.token'),
      rows: [
        { type: 'name', id: 'name', label: t('editToken.name'), value: values.name, placeholder: t('editToken.namePlaceholder'), typed: (name) => this.set({ name }) },
        { type: 'switch', id: 'nameplate', label: t('editToken.showNameplate'), value: values.showNameplate, set: (showNameplate) => this.set({ showNameplate }) },
        {
          type: 'numbers',
          id: 'movement',
          // El de `TokenSpeedField` de Atlas.
          fields: [{
            id: 'speed', label: unit ? t('vision.withUnit', { label: t('editToken.speed'), unit }) : t('editToken.speed'), text: values.speed,
            placeholder: inherited, resetLabel: sheetSpeed !== undefined ? 'Volver a la de su ficha' : 'Volver a la del mapa', min: 0,
            typed: (speed: string) => this.set({ speed }),
          }, {
            id: 'elevation', label: 'Elevación de los pies (m)', text: values.elevation,
            placeholder: '0', resetLabel: 'Volver al suelo', min: -100000,
            typed: (elevation) => this.set({ elevation }),
          }],
        },
        {
          type: 'numbers', id: 'heights',
          fields: [{
            id: 'bodyHeight', label: 'Estatura (m)', text: values.bodyHeight,
            placeholder: '1,80', resetLabel: 'Usar estatura inicial', min: 0,
            typed: (bodyHeight) => this.set({ bodyHeight }),
          }, {
            id: 'eyeHeight', label: 'Ojos desde los pies (m)', text: values.eyeHeight,
            placeholder: '93 % de la estatura', resetLabel: 'Calcular según estatura', min: 0,
            hint: 'La mirada y la luz de la ficha usan esta altura, hasta el máximo de su estatura.',
            typed: (eyeHeight) => this.set({ eyeHeight }),
          }],
        },
      ],
    };
    const setSense = (id: string, change: Partial<{ on: boolean; range: string }>): void =>
      this.set({ vision: { ...vision, senses: { ...vision.senses, [id]: { on: true, range: '', ...vision.senses[id], ...change } } } });
    /** El alcance de un sentido; vacío dice el que trae el sentido. */
    const distance = (sense: SenseDefinition, hint?: string): TokenDialogNumber => ({
      id: `${sense.id}-distance`, label: unit ? t('vision.withUnit', { label: sense.name, unit }) : sense.name, text: vision.senses[sense.id]?.range ?? '',
      placeholder: `Lo normal: ${numberText(sense.defaultRange).replace('.', ',')}`, resetLabel: 'Volver a lo normal', ...(hint && { hint }), min: 0,
      typed: (range: string) => setSense(sense.id, { range }),
    });
    const sight: TokenDialogSection = {
      id: 'vision',
      title: 'Sentidos',
      rows: [
        {
          type: 'switch', id: 'sees', label: t('vision.partyMember'), hint: t('vision.partyMemberHint'), value: vision.enabled,
          set: (enabled) => this.set({ vision: { ...vision, enabled } }),
        },
        ...(vision.enabled ? [{
          type: 'numbers' as const,
          id: 'sight',
          // Los de `VISION_FIELDS` de Atlas.
          fields: [
            {
              id: 'range', label: unit ? t('vision.withUnit', { label: t('vision.range'), unit }) : t('vision.range'), text: vision.range,
              placeholder: t('vision.unlimited'), resetLabel: t('vision.unlimitedSight'), min: 0,
              typed: (range: string) => this.set({ vision: { ...vision, range } }),
            },
            {
              id: 'angle', label: t('vision.angle'), text: vision.angle, placeholder: '360', resetLabel: t('vision.allAround'), hint: t('vision.angleHint'), min: 1, max: 360,
              typed: (angle: string) => this.set({ vision: { ...vision, angle } }),
            },
          ],
        }, {
          type: 'numbers' as const,
          id: 'touch',
          fields: [distance(TOUCH, 'Lo que percibe pegado a la ficha aunque no haya luz, desde su borde.')],
        }, ...CHOSEN_SENSES.flatMap((sense): TokenDialogRow[] => [
          {
            type: 'switch', id: sense.id, label: sense.name, hint: sense.description, value: !!vision.senses[sense.id]?.on,
            set: (on) => setSense(sense.id, { on }),
          },
          ...(vision.senses[sense.id]?.on && sense.range !== 'unlimited' ? [{ type: 'numbers' as const, id: `${sense.id}-range`, fields: [distance(sense)] }] : []),
        ])] : []),
      ],
    };
    const carried: TokenDialogSection = {
      id: 'light',
      title: t('vision.carriedLight'),
      rows: [
        {
          type: 'switch', id: 'carries', label: t('vision.carriesLight'), hint: t('vision.carriesLightHint'), value: light.on,
          set: (on) => this.set({ light: { ...light, on } }),
        },
        ...(light.on ? [{
          type: 'light' as const,
          id: 'emission',
          fields: emissionFields({ atlas: this.deps.atlas, emission: light.emission, update: (emission) => this.set({ light: { ...light, emission } }) }),
        }] : []),
      ],
    };
    return {
      tokenId,
      title: t('editToken.title'),
      columns: [[token, sight], [carried]],
      ...(drawn && drawn.imageUrl !== ARM && drawn.resource?.kind !== 'decor' && {
        portrait: {
          url: drawn.imageUrl ?? '', name: values.name, color: drawn.color, height, diameter,
          eye: eyes({bodyHeight: height, ...(eyeHeight && {eyeHeight})}), layout: portraitLayout,
          frames: values.frames, set: (frames: PortraitFrames) => this.set({frames: readFrames(frames) ?? {}}),
        },
      }),
      closeLabel: t('common.close'),
      cancelLabel: t('common.cancel'),
      saveLabel: t('common.save'),
      save: () => this.save(),
      close: () => this.close(),
    };
  }
}

/** Los sentidos de V20 de una ficha, como los muestra el formulario. */
function senseValues(vision: TokenVision): Values['vision']['senses'] {
  return Object.fromEntries(listedSenses(vision).map((sense) => [sense.id, { on: true, range: numberText(sense.range) }]));
}

/** La visión a guardar (`visionFromForm` de Atlas); los otros sentidos que el token ya tenga quedan como están. */
function visionFromValues(form: Values['vision'], token: MapToken): TokenVision {
  const { enabled: _enabled, range: _range, angle: _angle, senses: listed, ...rest } = token.vision ?? { enabled: false };
  // Los de V20 salen del formulario; uno que la ficha traiga de otro lado queda como está.
  const ours = new Set([TOUCH.id, ...CHOSEN_SENSES.map((sense) => sense.id)]);
  const list = [
    ...listedSenses({ senses: listed }).filter((sense) => !ours.has(sense.id)),
    ...[TOUCH, ...CHOSEN_SENSES].flatMap((sense) => {
      const value = form.senses[sense.id];
      const distance = positiveNumber(parseNumberText(value?.range ?? ''));
      // El tacto se guarda solo si tiene alcance propio: sin eso es el de todas.
      if (sense === TOUCH ? distance === undefined : !value?.on) return [];
      return [{ id: sense.id, ...(distance !== undefined && sense.range !== 'unlimited' && { range: distance }) }];
    }),
  ];
  const senses = { ...rest, ...(list.length > 0 && { senses: list }) };
  const range = positiveNumber(parseNumberText(form.range));
  const angle = coneAngle(parseNumberText(form.angle));
  return { ...senses, enabled: form.enabled, ...(range !== undefined && { range }), ...(angle !== undefined && { angle }) };
}
