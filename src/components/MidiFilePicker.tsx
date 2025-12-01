import { useCallback } from "react";

interface MidiFilePickerProps {
  onFileSelect: (file: File) => void;
}

export function MidiFilePicker({ onFileSelect }: MidiFilePickerProps) {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  return (
    <div className="mb-8 text-center">
      <label
        htmlFor="midi-file"
        className="block mb-2 font-medium text-gray-700"
      >
        Choose a MIDI file
      </label>
      <input
        type="file"
        id="midi-file"
        accept=".mid,.midi"
        onChange={handleChange}
        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
      />
    </div>
  );
}
