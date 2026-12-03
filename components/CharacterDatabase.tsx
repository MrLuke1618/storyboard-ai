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

  const handleUpdateCharacter = (updatedCharacter: CharacterProfile) => {
    setCharacters((prev) =>
      prev.map((char) => (char.id === updatedCharacter.id ? updatedCharacter : char))
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <form
          onSubmit={handleAddCharacter}
          className="bg-[#111827] border border-[#263248] p-5 rounded-xl shadow-xl space-y-4 lg:sticky lg:top-20"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Continuity Registry
            </span>
            <h2 className="text-xl font-bold text-slate-50">Add Character</h2>
          </div>

          <div className="space-y-3">
            <label
              htmlFor="char-image-upload"
              className="w-full text-center px-3 py-2.5 bg-[#1A2333] border border-[#263248] text-slate-200 text-xs font-semibold rounded-lg hover:border-cyan-400/60 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <UploadIcon className="w-4 h-4 text-cyan-400" />
              <span>{newImage ? 'Change Reference Portrait' : 'Upload Reference Image'}</span>
            </label>
            <input
              id="char-image-upload"
              type="file"
              className="hidden"
              accept="image/*"
              onChange={handleImageUpload}
            />
            {newImage && (
              <img
                src={newImage}
                alt="Preview"
                className="rounded-lg w-full object-cover aspect-video border border-[#263248]"
              />
            )}

            <input
              type="text"
              placeholder="Character Name*"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full p-2.5 bg-[#090D16] border border-[#263248] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              required
            />

            <textarea
              placeholder="Visual & Wardrobe Continuity Notes*"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="w-full h-20 p-2.5 bg-[#090D16] border border-[#263248] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              required
            />

            <textarea
              placeholder="Character Arc / Goal (Optional)"
              value={newArc}
              onChange={(e) => setNewArc(e.target.value)}
              className="w-full h-16 p-2.5 bg-[#090D16] border border-[#263248] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />

            <textarea
              placeholder="Key Relationships (Optional)"
              value={newRelationships}
              onChange={(e) => setNewRelationships(e.target.value)}
              className="w-full h-16 p-2.5 bg-[#090D16] border border-[#263248] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />

            <textarea
              placeholder="Voice / Cadence Notes (Optional)"
              value={newVoice}
              onChange={(e) => setNewVoice(e.target.value)}
              className="w-full h-16 p-2.5 bg-[#090D16] border border-[#263248] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-[#090D16] font-bold text-sm rounded-lg transition-colors"
          >
            Save Character to Cast
          </button>
        </form>
      </div>

      <div className="lg:col-span-2">
        <div className="bg-[#111827] border border-[#263248] p-6 rounded-xl shadow-xl min-h-[65vh]">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-slate-50">Cast Continuity Library</h2>
            <span className="text-xs font-semibold text-cyan-300">
              {characters.length} Profiles
            </span>
          </div>
          {characters.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {characters.map((char) => (
                <CharacterCard
                  key={char.id}
                  character={char}
                  onDelete={handleDeleteCharacter}
                  onUpdate={handleUpdateCharacter}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center border border-dashed border-[#263248] rounded-xl p-8 text-center min-h-[45vh]">
              <UserGroupIcon className="w-16 h-16 text-slate-500 mb-4" />
              <h3 className="text-xl font-bold text-slate-50 mb-1">Cast Library Empty</h3>
              <p className="text-sm text-slate-400 max-w-md">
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
