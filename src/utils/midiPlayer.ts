import * as Tone from "tone";
import type { Midi } from "@tonejs/midi";

export class MidiPlayer {
  private synths: Tone.PolySynth[] = [];
  private isPlaying = false;
  private scheduledEvents: number[] = [];
  private startTime = 0;
  private onTimeUpdate: ((time: number) => void) | null = null;
  private timeUpdateInterval: number | null = null;

  setOnTimeUpdate(callback: ((time: number) => void) | null): void {
    this.onTimeUpdate = callback;
  }

  async play(
    midi: Midi,
    mutedTrackIndices: Set<number>,
    transposeSemitones: number = 0
  ): Promise<void> {
    await Tone.start();
    this.stop();

    const now = Tone.now();
    this.startTime = now;

    midi.tracks.forEach((track, trackIndex) => {
      if (mutedTrackIndices.has(trackIndex)) {
        return;
      }

      if (track.notes.length === 0) {
        return;
      }

      const synth = new Tone.PolySynth(Tone.Synth, {
        envelope: {
          attack: 0.02,
          decay: 0.1,
          sustain: 0.3,
          release: 0.8,
        },
      }).toDestination();

      synth.volume.value = -6;
      this.synths.push(synth);

      track.notes.forEach((note) => {
        const transposedMidi = note.midi + transposeSemitones;
        const transposedFreq = Tone.Frequency(transposedMidi, "midi").toFrequency();

        const eventId = Tone.getTransport().schedule(() => {
          synth.triggerAttackRelease(
            transposedFreq,
            note.duration,
            undefined,
            note.velocity
          );
        }, now + note.time);
        this.scheduledEvents.push(eventId);
      });
    });

    this.isPlaying = true;
    Tone.getTransport().start();

    // Start time update loop
    if (this.onTimeUpdate) {
      this.timeUpdateInterval = window.setInterval(() => {
        if (this.isPlaying && this.onTimeUpdate) {
          const currentTime = Tone.now() - this.startTime;
          this.onTimeUpdate(currentTime);
        }
      }, 16); // ~60fps
    }
  }

  stop(): void {
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
      this.timeUpdateInterval = null;
    }

    this.scheduledEvents.forEach((id) => {
      Tone.getTransport().clear(id);
    });
    this.scheduledEvents = [];

    this.synths.forEach((synth) => {
      synth.releaseAll();
      synth.dispose();
    });
    this.synths = [];

    Tone.getTransport().stop();
    Tone.getTransport().position = 0;
    this.isPlaying = false;
    this.startTime = 0;

    if (this.onTimeUpdate) {
      this.onTimeUpdate(0);
    }
  }

  getCurrentTime(): number {
    if (!this.isPlaying) return 0;
    return Tone.now() - this.startTime;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const midiPlayer = new MidiPlayer();
