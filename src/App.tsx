import { useState, useCallback, useEffect } from "react";
import { MidiFilePicker } from "./components/MidiFilePicker";
import { TrackSelector } from "./components/TrackSelector";
import { NoteDisplay } from "./components/NoteDisplay";
import { parseMidiFile } from "./utils/midiParser";
import { midiPlayer } from "./utils/midiPlayer";
import type { ParsedMidi } from "./types/midi";

function App() {
  const [parsedMidi, setParsedMidi] = useState<ParsedMidi | null>(null);
  const [selectedTracks, setSelectedTracks] = useState<Set<number>>(new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [transposeSemitones, setTransposeSemitones] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Set up time update callback
  useEffect(() => {
    midiPlayer.setOnTimeUpdate(setCurrentTime);
    return () => midiPlayer.setOnTimeUpdate(null);
  }, []);

  const handleFileSelect = useCallback(async (file: File) => {
    try {
      setError(null);
      const parsed = await parseMidiFile(file);
      setParsedMidi(parsed);
      setSelectedTracks(new Set());
      setIsPlaying(false);
      setCurrentTime(0);
      setTransposeSemitones(0);
      midiPlayer.stop();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to parse MIDI file"
      );
    }
  }, []);

  const handleToggleTrack = useCallback((trackIndex: number) => {
    setSelectedTracks((prev) => {
      const next = new Set(prev);
      if (next.has(trackIndex)) {
        next.delete(trackIndex);
      } else {
        next.add(trackIndex);
      }
      return next;
    });
  }, []);

  const handlePlay = useCallback(async () => {
    if (!parsedMidi) return;

    if (isPlaying) {
      midiPlayer.stop();
      setIsPlaying(false);
    } else {
      await midiPlayer.play(parsedMidi.midi, selectedTracks, transposeSemitones);
      setIsPlaying(true);
    }
  }, [parsedMidi, selectedTracks, isPlaying, transposeSemitones]);

  const handleStop = useCallback(() => {
    midiPlayer.stop();
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const handleTransposeUp = useCallback(() => {
    setTransposeSemitones((prev) => prev + 1);
  }, []);

  const handleTransposeDown = useCallback(() => {
    setTransposeSemitones((prev) => prev - 1);
  }, []);

  const handleTransposeReset = useCallback(() => {
    setTransposeSemitones(0);
  }, []);

  // Format transposition for display
  const formatTransposition = (semitones: number) => {
    if (semitones === 0) return "0";
    return semitones > 0 ? `+${semitones}` : `${semitones}`;
  };

  return (
    <div className="max-w-4xl mx-auto p-8 min-h-screen bg-gray-50">
      <h1 className="text-4xl font-bold text-center mb-8 text-gray-800">
        Handbell Cue
      </h1>

      <MidiFilePicker onFileSelect={handleFileSelect} />

      {error && (
        <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-4">
          {error}
        </div>
      )}

      {parsedMidi && (
        <>
          <div className="bg-white p-4 rounded-lg shadow mb-6">
            <h2 className="text-xl font-semibold text-gray-800">
              {parsedMidi.name}
            </h2>
            <p className="text-gray-600">
              Duration: {parsedMidi.duration.toFixed(2)}s
            </p>
          </div>

          <TrackSelector
            tracks={parsedMidi.tracks}
            selectedTracks={selectedTracks}
            onToggleTrack={handleToggleTrack}
          />

          <div className="mb-6">
            <NoteDisplay
              midi={parsedMidi.midi}
              selectedTrackIndices={selectedTracks}
              currentTime={currentTime}
              isPlaying={isPlaying}
              transposeSemitones={transposeSemitones}
            />
          </div>

          <div className="flex flex-wrap gap-4 justify-center items-center mb-6">
            <button
              onClick={handlePlay}
              className="px-8 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg transition-colors"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              onClick={handleStop}
              className="px-8 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
            >
              Stop
            </button>

            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow">
              <span className="text-gray-600 font-medium">Transpose:</span>
              <button
                onClick={handleTransposeDown}
                className="w-10 h-10 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-lg transition-colors"
              >
                -
              </button>
              <span
                className="w-12 text-center font-mono text-lg cursor-pointer hover:text-blue-600"
                onClick={handleTransposeReset}
                title="Click to reset"
              >
                {formatTransposition(transposeSemitones)}
              </span>
              <button
                onClick={handleTransposeUp}
                className="w-10 h-10 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-lg transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {isPlaying && transposeSemitones !== 0 && (
            <div className="bg-yellow-100 p-3 rounded-lg text-center mb-4">
              <p className="text-yellow-800 text-sm">
                Note: Transposition changes will apply when you restart
                playback.
              </p>
            </div>
          )}

          {selectedTracks.size > 0 && (
            <div className="bg-blue-100 p-4 rounded-lg text-center">
              <p className="text-blue-800">
                {selectedTracks.size} track(s) selected as melody - notes shown
                above, muted from playback.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
