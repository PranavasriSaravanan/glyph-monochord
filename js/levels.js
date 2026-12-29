// Harmonic ratios and hand-crafted levels for G1406: Glyph Monochord
window.HARMONIC_RATIOS = [
  { id: "1:1", label: "1:1", name: "Root", mult: 1.0, bridgeT: 0.0, color: "#e0b86c" },
  { id: "5:4", label: "5:4", name: "Third", mult: 1.25, bridgeT: 0.2, color: "#6ec1e4" },
  { id: "4:3", label: "4:3", name: "Fourth", mult: 1.333, bridgeT: 0.25, color: "#8c9eff" },
  { id: "3:2", label: "3:2", name: "Fifth", mult: 1.5, bridgeT: 0.333, color: "#52d1b2" },
  { id: "2:1", label: "2:1", name: "Octave", mult: 2.0, bridgeT: 0.5, color: "#f28c6c" },
];

window.LEVELS = [
  {
    name: "First Resonance",
    hint: "Level 1: Keep the bridge at 1:1 (Root) and pluck the string (Space or pull down) to ring the glyph above. Calm desert — no wind.",
    initialBridge: 0.0,
    windStrength: 0.0,
    targets: [
      { x: 480, y: 175, ratioId: "1:1", radius: 34 },
    ],
    mirrors: [],
    walls: [],
  },
  {
    name: "Desert Finale: The Fifth",
    hint: "Level 2 Finale: Tune to 4:3, 3:2, and 2:1 while desert winds drift your pulses and sentries patrol the central walkway.",
    initialBridge: 0.0,
    windStrength: 1.0,
    targets: [
      { x: 250, y: 155, ratioId: "4:3", radius: 28 },
      { x: 480, y: 125, ratioId: "3:2", radius: 28 },
      { x: 740, y: 175, ratioId: "2:1", radius: 28 },
    ],
    mirrors: [
      { x: 560, y: 225, angle: -0.45, length: 120 },
    ],
    walls: [
      { x1: 380, y1: 110, x2: 380, y2: 185 },
    ],
  },
  {
    name: "Angled Echo",
    hint: "Tune to 4:3 (Fourth), then drag the bronze mirror to deflect the pulse into the glyph.",
    initialBridge: 0.0,
    targets: [
      { x: 760, y: 185, ratioId: "4:3", radius: 30 },
    ],
    mirrors: [
      { x: 480, y: 185, angle: 0.15, length: 130 },
    ],
    walls: [
      { x1: 600, y1: 60, x2: 600, y2: 120 },
    ],
  },
  {
    name: "Dual Harmonic",
    hint: "Two glyphs await: strike the 1:1 Root above, then tune to 2:1 Octave and bounce it right.",
    initialBridge: 0.0,
    targets: [
      { x: 310, y: 170, ratioId: "1:1", radius: 28 },
      { x: 740, y: 190, ratioId: "2:1", radius: 28 },
    ],
    mirrors: [
      { x: 520, y: 190, angle: -0.55, length: 125 },
    ],
    walls: [],
  },
  {
    name: "Grand Monochord",
    hint: "Master the chamber: awaken 5:4, 3:2, and 2:1 glyphs using both acoustic mirrors.",
    initialBridge: 0.2,
    targets: [
      { x: 200, y: 165, ratioId: "5:4", radius: 26 },
      { x: 480, y: 115, ratioId: "3:2", radius: 26 },
      { x: 760, y: 175, ratioId: "2:1", radius: 26 },
    ],
    mirrors: [
      { x: 340, y: 265, angle: 0.48, length: 115 },
      { x: 640, y: 265, angle: -0.48, length: 115 },
    ],
    walls: [],
  },
];
