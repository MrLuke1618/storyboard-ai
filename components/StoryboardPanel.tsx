import React, { useState, useEffect } from 'react';
import { StoryboardPanelData } from '../types';
import { CheckIcon, PencilIcon, XMarkIcon } from './icons';
import { sanitizeSpokenText } from '../services/geminiService';

interface StoryboardPanelProps {
  panel: StoryboardPanelData;
  onUpdate: (updatedPanel: StoryboardPanelData) => void;
}

export const StoryboardPanel: React.FC<StoryboardPanelProps> = ({ panel, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState<StoryboardPanelData>(panel);

  useEffect(() => {
    setEditedData(panel);
  }, [panel]);

  const handleSave = () => {
    onUpdate({
      ...editedData,
      shotType: editedData.shotType.toUpperCase() || 'MEDIUM SHOT',
      dialogue: sanitizeSpokenText(editedData.dialogue),
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedData(panel);
    setIsEditing(false);
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('panelId', panel.id);
  };

  const renderViewMode = () => (
    <div className="p-4 space-y-2.5">
      <div className="flex justify-between items-start gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold tracking-wider uppercase text-amber-400">
              Scene {panel.scene} · Shot {panel.shot}
            </span>
            <span className="bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 text-[11px] font-bold px-2 py-0.5 rounded-md">
              {panel.shotType.toUpperCase()}
            </span>
            {panel.duration ? (
              <span className="text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md text-[11px] font-mono">
                {panel.duration}s
              </span>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="p-1.5 text-slate-300 hover:text-amber-300 bg-[#1A2333] border border-[#263248] hover:border-amber-400/50 rounded-lg transition-colors flex-shrink-0"
          title="Edit shot metadata"
          aria-label={`Edit Scene ${panel.scene} Shot ${panel.shot}`}
        >
          <PencilIcon className="w-4 h-4" />
        </button>
      </div>

      <p className="text-slate-200 text-sm leading-relaxed min-h-[38px]">{panel.description}</p>

      {panel.dialogue ? (
        <div className="border-t border-[#263248] pt-2.5 bg-[#090D16]/60 rounded-lg p-2.5">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-cyan-400 mb-1">
            VO / Dialogue Cue
          </span>
          <p className="text-slate-100 text-sm italic">&ldquo;{panel.dialogue}&rdquo;</p>
        </div>
      ) : null}
    </div>
  );

  const renderEditMode = () => (
    <div className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">
          Editing Scene {panel.scene} · Shot {panel.shot}
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="p-1.5 text-emerald-300 bg-emerald-500/20 border border-emerald-400/40 hover:bg-emerald-500/30 rounded-lg"
            aria-label="Save shot edits"
          >
            <CheckIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="p-1.5 text-rose-300 bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 rounded-lg"
            aria-label="Cancel shot edits"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={editedData.shotType}
            onChange={(e) => setEditedData({ ...editedData, shotType: e.target.value })}
            className="w-full p-2 bg-[#090D16] border border-[#263248] rounded-md text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            placeholder="Shot Type"
          />
          <input
            type="number"
            min={1}
            value={editedData.duration || ''}
            onChange={(e) =>
              setEditedData({ ...editedData, duration: parseInt(e.target.value, 10) || 1 })
            }
            className="w-full p-2 bg-[#090D16] border border-[#263248] rounded-md text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            placeholder="Duration (s)"
          />
        </div>
        <textarea
          value={editedData.description}
          onChange={(e) => setEditedData({ ...editedData, description: e.target.value })}
          className="w-full p-2 bg-[#090D16] border border-[#263248] rounded-md text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400"
          rows={2}
          placeholder="Visual Action Description"
        />
        <textarea
          value={editedData.dialogue}
          onChange={(e) => setEditedData({ ...editedData, dialogue: e.target.value })}
          className="w-full p-2 bg-[#090D16] border border-[#263248] rounded-md text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400"
          rows={2}
          placeholder="Spoken dialogue or VO line"
        />
      </div>
    </div>
  );

  return (
    <div
      id={panel.id}
      className="bg-[#1A2333] rounded-xl shadow-lg overflow-hidden border border-[#263248] transition-all duration-200 hover:border-amber-400/70 cursor-grab active:cursor-grabbing"
      draggable
      onDragStart={handleDragStart}
    >
      <div className="aspect-video bg-[#090D16] flex items-center justify-center relative overflow-hidden border-b border-[#263248]">
        <img
          src={panel.imageUrl}
          alt={panel.description}
          className="w-full h-full object-cover"
        />
      </div>
      {isEditing ? renderEditMode() : renderViewMode()}
    </div>
  );
};
