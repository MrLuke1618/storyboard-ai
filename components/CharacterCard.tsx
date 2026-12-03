import React, { useState } from 'react';
import { CharacterProfile, CharacterTask } from '../types';
import { TrashIcon, PlusIcon } from './icons';

interface CharacterCardProps {
  character: CharacterProfile;
  onDelete: (id: string) => void;
  onUpdate: (character: CharacterProfile) => void;
}

const DetailSection: React.FC<{ title: string; content?: string }> = ({ title, content }) => {
  if (!content) return null;
  return (
    <div className="border-t border-[#263248] pt-2 mt-2">
      <h4 className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">{title}</h4>
      <p className="text-slate-300 text-xs leading-relaxed whitespace-pre-wrap mt-0.5">{content}</p>
    </div>
  );
};

export const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  onDelete,
  onUpdate,
}) => {
  const [newTaskText, setNewTaskText] = useState('');
  const initials = character.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const newTask: CharacterTask = {
      id: Date.now().toString(),
      text: newTaskText.trim(),
      completed: false,
    };
    onUpdate({
      ...character,
      tasks: [...(character.tasks || []), newTask],
    });
    setNewTaskText('');
  };

  const handleToggleTask = (taskId: string) => {
    const updatedTasks = (character.tasks || []).map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    onUpdate({ ...character, tasks: updatedTasks });
  };

  const handleDeleteTask = (taskId: string) => {
    const updatedTasks = (character.tasks || []).filter((task) => task.id !== taskId);
    onUpdate({ ...character, tasks: updatedTasks });
  };

  return (
    <div className="bg-[#1A2333] rounded-xl shadow-lg overflow-hidden border border-[#263248] flex flex-col hover:border-amber-400/70 transition-colors">
      <div className="w-full h-44 bg-[#090D16] flex items-center justify-center border-b border-[#263248] relative">
        {character.imageUrl ? (
          <img src={character.imageUrl} alt={character.name} className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-16 h-16 rounded-2xl bg-[#111827] border border-amber-400/50 flex items-center justify-center text-xl font-bold text-amber-300 font-orbitron">
              {initials || 'CAST'}
            </div>
            <span className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">
              Cast Continuity Card
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-grow">
        <div className="flex justify-between items-start gap-2">
          <h3 className="text-lg font-bold text-slate-50 mb-1">{character.name}</h3>
          <button
            type="button"
            onClick={() => onDelete(character.id)}
            className="text-slate-400 hover:text-rose-400 transition-colors p-1 rounded-lg flex-shrink-0"
            aria-label={`Delete ${character.name}`}
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
        <p className="text-slate-300 text-xs leading-relaxed flex-grow">{character.description}</p>
        <div className="space-y-1.5 mt-2">
          <DetailSection title="Character Arc" content={character.arc} />
          <DetailSection title="Relationships" content={character.relationships} />
          <DetailSection title="Voice & Delivery" content={character.voice} />
        </div>
        <div className="border-t border-[#263248] pt-3 mt-3">
          <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-2">
            Continuity Checklist
          </h4>
          <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
            {(character.tasks || []).map((task) => (
              <div key={task.id} className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggleTask(task.id)}
                    className="rounded bg-[#090D16] border-[#263248] text-amber-500 focus:ring-cyan-400"
                  />
                  <span className={task.completed ? 'line-through text-slate-500' : 'text-slate-200'}>
                    {task.text}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDeleteTask(task.id)}
                  className="text-slate-500 hover:text-rose-400"
                  aria-label="Delete task"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddTask} className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add continuity note..."
              className="flex-grow bg-[#090D16] border border-[#263248] rounded-md px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
            <button
              type="submit"
              className="p-1.5 bg-amber-500 text-[#090D16] rounded-md hover:bg-amber-400 disabled:opacity-40"
              disabled={!newTaskText.trim()}
              aria-label="Add continuity task"
            >
              <PlusIcon className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
