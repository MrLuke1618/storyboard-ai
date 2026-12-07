import React, { useState, useEffect } from 'react';
import { CharacterProfile } from '../types';
import { CharacterCard } from './CharacterCard';
import { UploadIcon, UserGroupIcon } from './icons';

const STORAGE_KEY = 'storyboard-ai-characters';

export const CharacterDatabase: React.FC = () => {
  const [characters, setCharacters] = useState<CharacterProfile[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [newArc, setNewArc] = useState('');
  const [newRelationships, setNewRelationships] = useState('');
  const [newVoice, setNewVoice] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
    } catch {
      // Ignore storage quota errors
    }
  }, [characters]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setNewName('');
    setNewDescription('');
    setNewImage(null);
    setNewArc('');
    setNewRelationships('');
    setNewVoice('');
    const fileInput = document.getElementById('char-image-upload') as HTMLInputElement | null;
    if (fileInput) fileInput.value = '';
  };

  const handleAddCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDescription.trim()) return;
    const newCharacter: CharacterProfile = {
      id: Date.now().toString(),
      name: newName.trim(),
      description: newDescription.trim(),
      tasks: [],
      ...(newImage && { imageUrl: newImage }),
      ...(newArc.trim() && { arc: newArc.trim() }),
      ...(newRelationships.trim() && { relationships: newRelationships.trim() }),
      ...(newVoice.trim() && { voice: newVoice.trim() }),
    };
    setCharacters((prev) => [newCharacter, ...prev]);
    resetForm();
  };

  const handleDeleteCharacter = (id: string) => {
    setCharacters((prev) => prev.filter((char) => char.id !== id));
  };

  const [castPage, setCastPage] = useState(0);
  const CAST_PER_PAGE = 2;
  const totalCastPages = Math.max(1, Math.ceil(characters.length / CAST_PER_PAGE));
  const safeCastPage = Math.min(castPage, totalCastPages - 1);
  const visibleCharacters = characters.slice(
    safeCastPage * CAST_PER_PAGE,
    safeCastPage * CAST_PER_PAGE + CAST_PER_PAGE
  );

  const handleUpdateCharacter = (updatedCharacter: CharacterProfile) => {
    setCharacters((prev) =>
      prev.map((char) => (char.id === updatedCharacter.id ? updatedCharacter : char))
    );
  };

  return (
    <div className="h-full min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-hidden">
      <div className="lg:col-span-1 h-full min-h-0 overflow-hidden">
        <form
          onSubmit={handleAddCharacter}
          className="h-full min-h-0 bg-[#090D16] border border-[#1E293B] p-4 rounded-xl flex flex-col justify-between gap-2.5 overflow-hidden"
        >
          <div className="shrink-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
              Continuity Registry
            </span>
            <h2 className="text-lg font-bold text-white">Add Character</h2>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
            <label
              htmlFor="char-image-upload"
              data-guide="Upload a reference portrait image to lock this character's appearance across scenes."
              className="w-full text-center px-3 py-2 bg-[#131B2E] border border-[#1E293B] text-[#CBD5E1] text-xs font-semibold rounded-lg hover:border-[#2DD4BF]/60 transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0"
            >
              <UploadIcon className="w-4 h-4 text-[#2DD4BF]" />
              <span>{newImage ? 'Change Reference Portrait' : 'Upload Reference Image'}</span>
            </label>
            <input
              id="char-image-upload"
              type="file"
              className="hidden"
              accept="image/*"
              onChange={handleImageUpload}
            />

            <input
              type="text"
              placeholder="Character Name*"
              data-guide="Enter the character or presenter name used in your script."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 bg-[#05070B] border border-[#1E293B] rounded-lg text-xs sm:text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#2DD4BF]"
              required
            />

            <textarea
              placeholder="Visual & Wardrobe Continuity Notes*"
              data-guide="Describe signature clothing, hair, props, and visual details to preserve across shots."
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="flex-1 min-h-[56px] w-full p-2.5 bg-[#05070B] border border-[#1E293B] rounded-lg text-xs sm:text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#2DD4BF] resize-none"
              required
            />

            <input
              type="text"
              placeholder="Character Arc / Goal (Optional)"
              data-guide="Optional: summarize this character's narrative goal or emotional arc."
              value={newArc}
              onChange={(e) => setNewArc(e.target.value)}
              className="w-full px-3 py-2 bg-[#05070B] border border-[#1E293B] rounded-lg text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#2DD4BF]"
            />

            <input
              type="text"
              placeholder="Voice / Cadence Notes (Optional)"
              data-guide="Optional: record vocal tone, pacing, or accent notes for voice-over consistency."
              value={newVoice}
              onChange={(e) => setNewVoice(e.target.value)}
              className="w-full px-3 py-2 bg-[#05070B] border border-[#1E293B] rounded-lg text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#2DD4BF]"
            />
          </div>

          <button
            type="submit"
            data-guide="Save this character profile into your local Cast Continuity Library."
            className="shrink-0 w-full py-2.5 bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#05070B] font-extrabold text-sm rounded-lg transition-colors"
          >
            Save Character to Cast
          </button>
        </form>
      </div>

      <div className="lg:col-span-2 h-full min-h-0 overflow-hidden">
        <div className="h-full min-h-0 bg-[#090D16] border border-[#1E293B] p-4 rounded-xl flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="text-lg font-bold text-white">Cast Continuity Library</h2>
              <span className="text-xs font-mono font-semibold text-[#2DD4BF]">
                {characters.length} Profiles
              </span>
            </div>
            {totalCastPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeCastPage <= 0}
                  onClick={() => setCastPage((p) => Math.max(0, p - 1))}
                  data-guide="Show the previous page of saved character profiles."
                  className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
                >
                  &lt; Prev
                </button>
                <span className="text-xs font-mono text-[#94A3B8]">
                  {safeCastPage + 1} / {totalCastPages}
                </span>
                <button
                  type="button"
                  disabled={safeCastPage >= totalCastPages - 1}
                  onClick={() => setCastPage((p) => Math.min(totalCastPages - 1, p + 1))}
                  data-guide="Show the next page of saved character profiles."
                  className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
                >
                  Next &gt;
                </button>
              </div>
            )}
          </div>
          {characters.length > 0 ? (
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3 overflow-hidden">
              {visibleCharacters.map((char) => (
                <CharacterCard
                  key={char.id}
                  character={char}
                  onDelete={handleDeleteCharacter}
                  onUpdate={handleUpdateCharacter}
                />
              ))}
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center border border-dashed border-[#1E293B] rounded-xl p-6 text-center">
              <UserGroupIcon className="w-12 h-12 text-[#64748B] mb-3" />
              <h3 className="text-lg font-bold text-white mb-1">Cast Library Empty</h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md">
                Add recurring hosts, presenters, or characters to lock visual and vocal continuity
                across scenes.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
