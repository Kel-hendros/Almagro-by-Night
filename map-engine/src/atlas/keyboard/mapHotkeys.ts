// De los atajos de Atlas solo FogStroke usa Deshacer. La barra y sus teclas son de map-scene.
// Conservamos la normalización de teclado de Atlas (AGPL-3.0).
export const DEFAULT_MAP_HOTKEYS = { undo: 'Mod+z' };

function hotkeyFromEvent(event: KeyboardEvent): string | null {
  if (event.isComposing || ['Control', 'Meta', 'Alt', 'Shift', 'Dead', 'Unidentified'].includes(event.key)) return null;
  let key = event.key === ' ' ? 'Space' : event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const physicalLetter = /^Key([A-Z])$/.exec(event.code)?.[1];
  if (physicalLetter && /^\p{L}$/u.test(key) && !/^[a-z]$/.test(key)) key = physicalLetter.toLowerCase();
  const shiftedDigit = event.shiftKey && /^Digit\d$/.test(event.code);
  if (shiftedDigit) key = event.code.slice(-1);
  const shift = event.shiftKey && (shiftedDigit || key.length !== 1 || /[a-z]/i.test(key));
  return `${event.ctrlKey || event.metaKey ? 'Mod+' : ''}${event.altKey ? 'Alt+' : ''}${shift ? 'Shift+' : ''}${key}`;
}
export function matchesHotkey(event: KeyboardEvent, binding: string, allowRepeat = false): boolean {
  return !!binding && (allowRepeat || !event.repeat) && !event.isComposing && hotkeyFromEvent(event) === binding;
}
