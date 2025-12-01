import type { TrackInfo } from "../types/midi";

interface TrackSelectorProps {
  tracks: TrackInfo[];
  selectedTracks: Set<number>;
  onToggleTrack: (trackIndex: number) => void;
}

export function TrackSelector({
  tracks,
  selectedTracks,
  onToggleTrack,
}: TrackSelectorProps) {
  return (
    <div className="mb-6">
      <h3 className="text-lg font-medium text-gray-800 mb-4">
        Select melody tracks (will be shown on screen, not played):
      </h3>
      <div className="flex flex-col gap-2">
        {tracks.map((track) => (
          <label
            key={track.index}
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
              selectedTracks.has(track.index)
                ? "bg-blue-50 border-blue-300"
                : "bg-white border-gray-200 hover:bg-gray-50"
            }`}
          >
            <input
              type="checkbox"
              checked={selectedTracks.has(track.index)}
              onChange={() => onToggleTrack(track.index)}
              className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
            <span className="flex flex-col">
              <strong className="text-gray-800">{track.name}</strong>
              <span className="text-sm text-gray-500">
                {track.instrument} | Channel {track.channel} | {track.noteCount}{" "}
                notes
              </span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
