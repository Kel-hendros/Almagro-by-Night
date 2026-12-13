import type { PIN_TONES, PinPlaceGroup } from '../atlas/types/pinIcons';

// Siluetas originales de la crónica. Un solo path de 512 × 512 para el selector,
// las texturas de Pixi y los sellos. Los huecos usan el sentido inverso (nonzero).
export const POI_PATHS = {
  'street-sign':
    'M232 24H280V61H472V196H280V225H424V360H280V488H232V360H40V225H232V196H88V61H232Z ' +
    'M132 111V146H351V174L429 128L351 82V111Z M380 275H161V246L83 292L161 338V309H380Z',
  'route-sign':
    'M30 48H482V332H30Z M70 88V292H442V88Z M100 118H412V262H100Z ' +
    'M130 168V211H269L237 243H300L354 190L300 137H237L269 168Z M84 358H132V488H84Z M380 358H428V488H380Z',
  'traffic-light':
    'M176 20H336Q370 20 370 54V458Q370 492 336 492H176Q142 492 142 458V54Q142 20 176 20Z ' +
    'M256 62a54 54 0 1 0 0 108a54 54 0 1 0 0 -108Z M256 202a54 54 0 1 0 0 108a54 54 0 1 0 0 -108Z ' +
    'M256 342a54 54 0 1 0 0 108a54 54 0 1 0 0 -108Z ' +
    'M38 70H116V165Z M38 210H116V305Z M38 350H116V445Z M474 70H396V165Z M474 210H396V305Z M474 350H396V445Z',
  'security-camera':
    'M100 32L492 190L468 248L427 232L376 322L38 185Z M413 315L438 269L474 284L451 330Z ' +
    'M22 300H78V367H158L204 282L259 304L195 426H78V474H22Z',
  'dome-camera':
    'M92 54H420L474 147V185H38V147Z M63 213H449A193 193 0 0 1 63 213Z ' +
    'M256 242a72 72 0 1 0 0 144a72 72 0 1 0 0 -144Z M256 277a37 37 0 1 1 0 74a37 37 0 1 1 0 -74Z ' +
    'M49 351Q14 406 160 434L151 399L237 455L139 494L151 470Q-10 438 49 351Z ' +
    'M463 351Q498 406 352 434L361 399L275 455L373 494L361 470Q522 438 463 351Z',
  'alarm-panel':
    'M104 24H408Q450 24 450 66V446Q450 488 408 488H104Q62 488 62 446V66Q62 24 104 24Z ' +
    'M112 78V161H400V78Z M113 210V262H176V210Z M225 210V262H287V210Z M336 210V262H399V210Z ' +
    'M113 300V352H176V300Z M225 300V352H287V300Z M336 300V352H399V300Z ' +
    'M113 390V442H176V390Z M225 390V442H287V390Z M336 390V442H399V390Z',
  safe:
    'M30 48H482V452H439V487H356V452H156V487H73V452H30Z M76 93V407H436V93Z ' +
    'M110 127H402V373H110Z M214 163a87 87 0 1 0 0 174a87 87 0 1 0 0 -174Z ' +
    'M214 205a45 45 0 1 1 0 90a45 45 0 1 1 0 -90Z M330 175V325H370V175Z',
  police:
    'M256 18Q338 78 456 84V212Q456 390 256 494Q56 390 56 212V84Q174 78 256 18Z ' +
    'M256 108L218 193L124 201L195 264L173 356L256 307L339 356L317 264L388 201L294 193Z',
  ambulance:
    'M20 90H302V158H408L492 278V380H456A82 82 0 0 0 292 380H220A82 82 0 0 0 56 380H20Z ' +
    'M341 200V274H439L389 200Z M132 132V185H79V239H132V292H188V239H241V185H188V132Z ' +
    'M138 325a55 55 0 1 1 0 110a55 55 0 1 1 0 -110Z M374 325a55 55 0 1 1 0 110a55 55 0 1 1 0 -110Z M335 129V79H394V129Z',
  'fire-department':
    'M198 18Q363 95 344 244Q395 215 394 150C533 343 398 488 256 488C90 488 13 316 109 194Q111 253 147 267C128 163 241 150 198 18Z ' +
    'M256 445C356 435 358 348 314 296Q312 336 287 345Q287 274 242 239C254 307 184 308 184 376Q184 432 256 445Z',
  military:
    'M256 14L292 94L379 102L313 160L332 246L256 201L180 246L199 160L133 102L220 94Z ' +
    'M55 310L256 235L457 310V380L256 305L55 380Z M55 416L256 341L457 416V486L256 411L55 486Z',
  'guard-booth':
    'M26 65H271V126H26Z M52 151H245V430H271V474H26V430H52Z M94 191V288H203V191Z ' +
    'M350 304H419V474H350Z M275 225H490V280H275Z M305 225L280 280H318L343 225Z M383 225L358 280H396L421 225Z M461 225L436 280H474L490 245V225Z',
} as const;

// Los ids guardados también los usan los sellos del lápiz.
export function poiPlaces(atlas: PinPlaceGroup[], tones: typeof PIN_TONES): PinPlaceGroup[] {
  const interior = atlas.find((group) => group.places.some(({ id }) => id === 'door'));
  if (!interior) throw new Error('Falta el grupo Interior de Atlas');
  return [
    {
      name: 'Urbano',
      places: [
        { id: 'signpost', name: 'Cartel', tone: tones.earth },
        { id: 'street-sign', name: 'Señal de calle', tone: tones.azure },
        { id: 'route-sign', name: 'Señal de ruta', tone: tones.vert },
        { id: 'traffic-light', name: 'Semáforo', tone: tones.amber },
        { id: 'security-camera', name: 'Cámara de seguridad direccional', tone: tones.stone },
        { id: 'dome-camera', name: 'Cámara de seguridad 360°', tone: tones.sea },
        { id: 'alarm-panel', name: 'Panel de alarma', tone: tones.gules },
        { id: 'safe', name: 'Caja de seguridad', tone: tones.or },
      ],
    },
    {
      name: 'Gobierno',
      places: [
        { id: 'police', name: 'Policía', tone: tones.azure },
        { id: 'ambulance', name: 'Ambulancia', tone: tones.gules },
        { id: 'fire-department', name: 'Bomberos', tone: tones.tenne },
        { id: 'military', name: 'Militar', tone: tones.vert },
        { id: 'guard-booth', name: 'Caseta de seguridad', tone: tones.stone },
      ],
    },
    interior,
  ];
}
