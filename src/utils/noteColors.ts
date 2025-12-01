// Standard handbell color coding (Malmark/Schulmerich system)
// Maps pitch class (0-11) to colors
const HANDBELL_COLORS: Record<number, string> = {
  0: "#e53935", // C - Red
  1: "#e53935", // C# - Red (same as C)
  2: "#ff9800", // D - Orange
  3: "#ff9800", // D# - Orange
  4: "#ffeb3b", // E - Yellow
  5: "#4caf50", // F - Green
  6: "#4caf50", // F# - Green
  7: "#2196f3", // G - Blue
  8: "#2196f3", // G# - Blue
  9: "#9c27b0", // A - Purple
  10: "#9c27b0", // A# - Purple
  11: "#f48fb1", // B - Pink
};

export function getNoteColor(midiNote: number): string {
  const pitchClass = midiNote % 12;
  return HANDBELL_COLORS[pitchClass] || "#888888";
}

// Get a readable note name from MIDI number
export function getNoteName(midiNote: number): string {
  const noteNames = [
    "C",
    "C#",
    "D",
    "D#",
    "E",
    "F",
    "F#",
    "G",
    "G#",
    "A",
    "A#",
    "B",
  ];
  const octave = Math.floor(midiNote / 12) - 1;
  const noteName = noteNames[midiNote % 12];
  return `${noteName}${octave}`;
}
