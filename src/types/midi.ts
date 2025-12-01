import { Midi } from "@tonejs/midi";

export interface TrackInfo {
  index: number;
  name: string;
  instrument: string;
  channel: number;
  noteCount: number;
}

export interface ParsedMidi {
  midi: Midi;
  tracks: TrackInfo[];
  duration: number;
  name: string;
}
