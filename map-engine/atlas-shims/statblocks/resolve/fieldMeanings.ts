// Nuestro CreatureIndex solo expone los campos que leen el movimiento y la visión.
export type FieldMeanings = Readonly<Partial<Record<'speed' | 'senses', string>>>;
export const NO_MEANINGS: FieldMeanings = Object.freeze({});
