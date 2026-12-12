// En Atlas este archivo reúne todo lo que su partida en línea se dice entre el narrador y los
// jugadores, y arrastra esa aplicación entera. Acá va solo lo que nombran las piezas del puntero
// láser que se traen (`online/marks/PointerTap.ts`, `RemoteLasers.ts`), dicho igual que en
// `online/protocol/marks.ts` de Atlas.

/** Un punto del mapa: x, y. */
export type MarkPoint = readonly [number, number];

/** El mayor tiempo que un aviso del láser dice que pasó, en milisegundos. */
export const MAX_LASER_SPAN_MS = 1000;

/**
 * El láser de alguien como lo cuenta un aviso: su color y tamaño, dónde está el puntero (null si no
 * se muestra), los puntos del trazo nuevos desde el aviso anterior (x, y seguidos, del más viejo al
 * más nuevo), si está dibujando, y el tiempo que cubren esos puntos.
 */
export interface LaserState {
  readonly color: string;
  readonly size: number;
  readonly at: MarkPoint | null;
  readonly pts: readonly number[];
  readonly on: boolean;
  readonly span?: number;
}
