// Eight original estuary species. `phase` is the tide when each one feeds;
// `lane` is its preferred depth (0 shallow, 1 mid, 2 deep).
export const SPECIES = [
  { id: "mullet",  name: "Dawn Mullet",     phase: "flood", lane: 0, size: 46, speed: 42, coins: 12, body: "#7fb6c9", belly: "#e8f4f2", fin: "#3d7d94", stripe: "#dff3ee", shape: "round" },
  { id: "anchovy", name: "Glass Anchovy",   phase: "flood", lane: 0, size: 30, speed: 74, coins: 8,  body: "#bfe6ef", belly: "#ffffff", fin: "#7fc4d8", stripe: "#ffffff", shape: "slim" },
  { id: "bream",   name: "Copper Bream",    phase: "flood", lane: 1, size: 54, speed: 34, coins: 20, body: "#d08a4e", belly: "#f6d9ae", fin: "#9c5a2c", stripe: "#7a421e", shape: "deep" },
  { id: "eel",     name: "Slackwater Eel",  phase: "slack", lane: 2, size: 78, speed: 26, coins: 26, body: "#4e7d5a", belly: "#b9d6a4", fin: "#2f5138", stripe: "#d7ecc2", shape: "eel" },
  { id: "carp",    name: "Moon Tide Carp",  phase: "slack", lane: 1, size: 62, speed: 28, coins: 30, body: "#c9b458", belly: "#f3e7b8", fin: "#8f7a2e", stripe: "#fff6d8", shape: "deep" },
  { id: "runner",  name: "Ebb Runner",      phase: "ebb",   lane: 0, size: 50, speed: 88, coins: 22, body: "#5a8fd6", belly: "#dcebff", fin: "#2f5da3", stripe: "#ffffff", shape: "slim" },
  { id: "shadowfin", name: "Shadowfin",     phase: "ebb",   lane: 1, size: 68, speed: 46, coins: 40, body: "#3c4a7d", belly: "#93a7dd", fin: "#232c52", stripe: "#ffd166", shape: "round" },
  { id: "king",    name: "Old Current King", phase: "ebb",  lane: 2, size: 92, speed: 30, coins: 75, body: "#8d4e7d", belly: "#e3b8d4", fin: "#5c2c50", stripe: "#ffd166", shape: "deep" },
];

export const UPGRADES = [
  { id: "shadow", name: "Longer Shadow lure", desc: "Bigger shadow = easier alignment", prices: [30, 60, 110] },
  { id: "line",   name: "Stronger Line",      desc: "Tension builds slower, snaps later", prices: [35, 70, 120] },
  { id: "lens",   name: "Tide Lens",          desc: "Draws the alignment guide lane", prices: [45, 90, 150] },
];
