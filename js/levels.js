// Stage definitions for G0782: GLYPH SPECTROSCOPE
// All coordinates are in virtual court space: 1200 x 700.

const VIRTUAL_W = 1200;
const VIRTUAL_H = 700;

const LEVELS = [
  {
    id: 0,
    name: 'STAGE 1: COURT OF THE DAWN PRISM',
    shortTitle: 'Court of the Dawn Prism',
    difficulty: 'INITIATE',
    subtitle: 'Slide the prism to split the solar beam, then guide the amber band with the mirror.',
    hint: 'Slide the Prism near the middle of the horizontal rail, and move the Mirror down to catch the Amber beam.',
    windCycleSec: 14,
    windStrength: 0.15,
    source: {
      x: 140,
      y: 350,
      angleDeg: 0,
      color: 'white'
    },
    rails: [
      { id: 'r1', x1: 260, y1: 350, x2: 560, y2: 350 },
      { id: 'r2', x1: 720, y1: 140, x2: 720, y2: 560 }
    ],
    nodes: [
      {
        id: 'n1',
        type: 'prism',
        railId: 'r1',
        t: 0.18,
        angleDeg: 0,
        label: 'PRISM'
      },
      {
        id: 'n2',
        type: 'mirror',
        railId: 'r2',
        t: 0.30,
        angleDeg: 14,
        label: 'MIRROR'
      }
    ],
    obstacles: [],
    locks: [
      { id: 'l1', x: 820, y: 132, color: 'red', glyph: '☉', name: 'IGNIS', charge: 0, locked: false },
      { id: 'l2', x: 960, y: 350, color: 'cyan', glyph: '◈', name: 'AETHER', charge: 0, locked: false },
      { id: 'l3', x: 960, y: 515, color: 'amber', glyph: '☥', name: 'TERRA', charge: 0, locked: false }
    ]
  },
  {
    id: 1,
    name: 'STAGE 2: HALL OF TWIN REFLECTIONS',
    shortTitle: 'Hall of Twin Reflections',
    difficulty: 'APPRENTICE',
    subtitle: 'Position both mirrors on the shared vertical rail without colliding, and click mirrors to rotate.',
    hint: 'Place the Prism near the center of its rail. Move the top Mirror up (angle -15°) and the bottom Mirror down (angle +15°).',
    windCycleSec: 12,
    windStrength: 0.25,
    source: {
      x: 120,
      y: 350,
      angleDeg: 0,
      color: 'white'
    },
    rails: [
      { id: 'r1', x1: 220, y1: 350, x2: 520, y2: 350 },
      { id: 'r2', x1: 680, y1: 110, x2: 680, y2: 590 }
    ],
    nodes: [
      {
        id: 'n1',
        type: 'prism',
        railId: 'r1',
        t: 0.20,
        angleDeg: 0,
        label: 'PRISM'
      },
      {
        id: 'n2',
        type: 'mirror',
        railId: 'r2',
        t: 0.32,
        angleDeg: 0,
        label: 'MIRROR'
      },
      {
        id: 'n3',
        type: 'mirror',
        railId: 'r2',
        t: 0.65,
        angleDeg: 0,
        label: 'MIRROR'
      }
    ],
    obstacles: [],
    locks: [
      { id: 'l1', x: 1020, y: 185, color: 'red', glyph: '☉', name: 'IGNIS', charge: 0, locked: false },
      { id: 'l2', x: 1020, y: 350, color: 'cyan', glyph: '◈', name: 'AETHER', charge: 0, locked: false },
      { id: 'l3', x: 1020, y: 515, color: 'amber', glyph: '☥', name: 'TERRA', charge: 0, locked: false }
    ]
  },
  {
    id: 2,
    name: 'STAGE 3: SANCTUM OF THE CROSSWINDS',
    shortTitle: 'Sanctum of the Crosswinds',
    difficulty: 'ADEPT',
    subtitle: 'Redirect the cyan and red bands across separate rails while desert winds sweep the court.',
    hint: 'Center the Prism on its rail so Amber hits Terra directly. Set the middle Mirror to -15° for Red, and the lower-right Mirror to -30° for Cyan.',
    windCycleSec: 9,
    windStrength: 0.55,
    source: {
      x: 120,
      y: 450,
      angleDeg: 0,
      color: 'white'
    },
    rails: [
      { id: 'r1', x1: 220, y1: 450, x2: 500, y2: 450 },
      { id: 'r2', x1: 580, y1: 140, x2: 580, y2: 410 },
      { id: 'r3', x1: 660, y1: 260, x2: 660, y2: 520 }
    ],
    nodes: [
      {
        id: 'n1',
        type: 'prism',
        railId: 'r1',
        t: 0.25,
        angleDeg: 0,
        label: 'PRISM'
      },
      {
        id: 'n2',
        type: 'mirror',
        railId: 'r2',
        t: 0.40,
        angleDeg: 0,
        label: 'MIRROR'
      },
      {
        id: 'n3',
        type: 'mirror',
        railId: 'r3',
        t: 0.35,
        angleDeg: -15,
        label: 'MIRROR'
      }
    ],
    obstacles: [],
    locks: [
      { id: 'l1', x: 1020, y: 318, color: 'red', glyph: '☉', name: 'IGNIS', charge: 0, locked: false },
      { id: 'l2', x: 840, y: 138, color: 'cyan', glyph: '◈', name: 'AETHER', charge: 0, locked: false },
      { id: 'l3', x: 660, y: 610, color: 'amber', glyph: '☥', name: 'TERRA', charge: 0, locked: false }
    ]
  },
  {
    id: 3,
    name: 'STAGE 4: VAULT OF THE SOLAR ZENITH',
    shortTitle: 'Vault of the Solar Zenith',
    difficulty: 'MASTER',
    subtitle: 'A stone obelisk blocks the center. Bank the cyan beam over the obelisk to unlock Aether.',
    hint: 'Slide the Prism to the middle of its rail. Rotate the left Mirror to -15° to bounce Cyan over the Obelisk, then catch it with the upper-right Mirror at +30°.',
    windCycleSec: 10,
    windStrength: 0.45,
    source: {
      x: 110,
      y: 350,
      angleDeg: 0,
      color: 'white'
    },
    rails: [
      { id: 'r1', x1: 200, y1: 350, x2: 440, y2: 350 },
      { id: 'r2', x1: 500, y1: 140, x2: 500, y2: 560 },
      { id: 'r3', x1: 860, y1: 100, x2: 860, y2: 260 }
    ],
    nodes: [
      {
        id: 'n1',
        type: 'prism',
        railId: 'r1',
        t: 0.25,
        angleDeg: 0,
        label: 'PRISM'
      },
      {
        id: 'n2',
        type: 'mirror',
        railId: 'r2',
        t: 0.25,
        angleDeg: 0,
        label: 'MIRROR'
      },
      {
        id: 'n3',
        type: 'mirror',
        railId: 'r3',
        t: 0.65,
        angleDeg: 0,
        label: 'MIRROR'
      }
    ],
    obstacles: [
      { x: 660, y: 350, r: 46, label: 'OBELISK' }
    ],
    locks: [
      { id: 'l1', x: 700, y: 148, color: 'red', glyph: '☉', name: 'IGNIS', charge: 0, locked: false },
      { id: 'l2', x: 860, y: 350, color: 'cyan', glyph: '◈', name: 'AETHER', charge: 0, locked: false },
      { id: 'l3', x: 700, y: 552, color: 'amber', glyph: '☥', name: 'TERRA', charge: 0, locked: false }
    ]
  }
];
