import { Midi } from "@tonejs/midi";
import type { ParsedMidi, TrackInfo } from "../types/midi";

export async function parseMidiFile(file: File): Promise<ParsedMidi> {
  const arrayBuffer = await file.arrayBuffer();
  const midi = new Midi(arrayBuffer);

  const tracks: TrackInfo[] = midi.tracks
    .map((track, index) => ({
      index,
      name: track.name || `Track ${index + 1}`,
      instrument: track.instrument.name || "Unknown",
      channel: track.channel,
      noteCount: track.notes.length,
    }))
    .filter((track) => track.noteCount > 0);

  return {
    midi,
    tracks,
    duration: midi.duration,
    name: midi.name || file.name,
  };
}
