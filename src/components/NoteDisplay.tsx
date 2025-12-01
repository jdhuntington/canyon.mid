import { useRef, useEffect, useCallback } from "react";
import type { Midi } from "@tonejs/midi";
import { getNoteColor, getNoteName } from "../utils/noteColors";

interface DisplayNote {
  time: number;
  duration: number;
  midi: number;
  name: string;
  color: string;
}

interface NoteDisplayProps {
  midi: Midi;
  selectedTrackIndices: Set<number>;
  currentTime: number;
  isPlaying: boolean;
  transposeSemitones: number;
}

const LOOK_AHEAD_SECONDS = 3; // How far ahead to show notes
const HIT_ZONE_Y = 0.85; // Hit zone position (85% down the screen)
const NOTE_HEIGHT = 40;
const MIN_NOTE_WIDTH = 60;

export function NoteDisplay({
  midi,
  selectedTrackIndices,
  currentTime,
  isPlaying,
  transposeSemitones,
}: NoteDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const notesRef = useRef<DisplayNote[]>([]);

  // Extract notes from selected tracks (store original MIDI values)
  useEffect(() => {
    const notes: DisplayNote[] = [];

    midi.tracks.forEach((track, trackIndex) => {
      if (!selectedTrackIndices.has(trackIndex)) return;

      track.notes.forEach((note) => {
        notes.push({
          time: note.time,
          duration: note.duration,
          midi: note.midi,
          name: note.name,
          color: "", // Will be computed with transposition
        });
      });
    });

    // Sort by time
    notes.sort((a, b) => a.time - b.time);
    notesRef.current = notes;
  }, [midi, selectedTrackIndices]);

  // Get unique pitches for lane calculation (with transposition applied)
  const getLanes = useCallback(() => {
    const pitches = new Set<number>();
    notesRef.current.forEach((note) =>
      pitches.add(note.midi + transposeSemitones)
    );
    return Array.from(pitches).sort((a, b) => a - b);
  }, [transposeSemitones]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;

    const render = () => {
      const { width, height } = canvas;
      const lanes = getLanes();
      const laneCount = lanes.length || 1;
      const laneWidth = Math.max(MIN_NOTE_WIDTH, width / laneCount);
      const totalLanesWidth = laneWidth * laneCount;
      const offsetX = (width - totalLanesWidth) / 2;

      // Clear canvas
      ctx.fillStyle = "#1a1a2e";
      ctx.fillRect(0, 0, width, height);

      // Draw lane lines
      ctx.strokeStyle = "#2a2a4e";
      ctx.lineWidth = 1;
      for (let i = 0; i <= laneCount; i++) {
        const x = offsetX + i * laneWidth;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Draw hit zone
      const hitZoneY = height * HIT_ZONE_Y;
      ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
      ctx.fillRect(0, hitZoneY - 5, width, 10);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, hitZoneY);
      ctx.lineTo(width, hitZoneY);
      ctx.stroke();

      // Draw "NOW" label
      ctx.fillStyle = "#ffffff";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("NOW", 10, hitZoneY - 15);

      // Draw lane labels at bottom
      ctx.font = "12px monospace";
      ctx.textAlign = "center";
      lanes.forEach((pitch, i) => {
        const x = offsetX + i * laneWidth + laneWidth / 2;
        ctx.fillStyle = getNoteColor(pitch);
        ctx.fillText(getNoteName(pitch), x, height - 10);
      });

      // Draw notes
      const pixelsPerSecond = hitZoneY / LOOK_AHEAD_SECONDS;

      notesRef.current.forEach((note) => {
        const timeUntilNote = note.time - currentTime;

        // Only draw notes that are visible (within look-ahead window or just passed)
        if (timeUntilNote < -0.5 || timeUntilNote > LOOK_AHEAD_SECONDS) return;

        const transposedMidi = note.midi + transposeSemitones;
        const laneIndex = lanes.indexOf(transposedMidi);
        if (laneIndex === -1) return;

        const x = offsetX + laneIndex * laneWidth + 4;
        const y = hitZoneY - timeUntilNote * pixelsPerSecond;
        const noteWidth = laneWidth - 8;
        const noteHeight = Math.max(
          NOTE_HEIGHT,
          note.duration * pixelsPerSecond
        );

        // Note body - color based on transposed pitch
        const noteColor = getNoteColor(transposedMidi);
        ctx.fillStyle = noteColor;
        ctx.beginPath();
        ctx.roundRect(x, y - noteHeight, noteWidth, noteHeight, 8);
        ctx.fill();

        // Note border
        ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Highlight notes at hit zone
        if (Math.abs(timeUntilNote) < 0.1) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
          ctx.beginPath();
          ctx.roundRect(x, y - noteHeight, noteWidth, noteHeight, 8);
          ctx.fill();
        }
      });

      // Draw current time
      ctx.fillStyle = "#888";
      ctx.font = "14px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${currentTime.toFixed(2)}s`, width - 10, 25);

      if (isPlaying) {
        animationId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [currentTime, isPlaying, getLanes, transposeSemitones]);

  // Handle resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        canvas.width = width;
        canvas.height = height;
      }
    });

    resizeObserver.observe(canvas.parentElement!);
    return () => resizeObserver.disconnect();
  }, []);

  if (selectedTrackIndices.size === 0) {
    return (
      <div className="w-full h-96 bg-gray-800 rounded-lg flex items-center justify-center">
        <p className="text-gray-400">Select melody tracks to display cues</p>
      </div>
    );
  }

  return (
    <div className="w-full h-96 bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: "block" }}
      />
    </div>
  );
}
