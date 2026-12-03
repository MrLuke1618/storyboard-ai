import React, { useState, useEffect } from 'react';
import { View } from '../types';
import { FilmIcon, ListBulletIcon, UserGroupIcon, GenerateIcon } from './icons';

interface DashboardProps {
  onSetView: (view: View) => void;
  activeShotsCount?: number;
}

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode }> = ({
  label,
  value,
  icon,
}) => (
  <div className="bg-[#111827] border border-[#263248] p-5 rounded-xl flex items-center gap-4">
    <div className="bg-amber-500/15 border border-amber-500/40 p-3 rounded-xl">{icon}</div>
    <div>
      <p className="text-slate-400 text-xs uppercase tracking-wider font-semibold">{label}</p>
      <p className="text-2xl font-bold text-slate-50">{value}</p>
    </div>
  </div>
);

const ActionCard: React.FC<{
  title: string;
  description: string;
  badge: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ title, description, badge, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="bg-[#111827] p-6 rounded-xl text-left w-full h-full hover:bg-[#1A2333] border border-[#263248] hover:border-amber-400/70 transition-all duration-200 flex flex-col justify-between gap-4"
  >
    <div>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="text-amber-400">{icon}</div>
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-400/40">
          {badge}
        </span>
      </div>
      <h3 className="text-lg font-bold text-slate-50 mb-1.5">{title}</h3>
      <p className="text-sm text-slate-300 leading-relaxed">{description}</p>
    </div>
    <span className="text-xs font-semibold text-amber-400">Open Module →</span>
  </button>
);

export const Dashboard: React.FC<DashboardProps> = ({ onSetView, activeShotsCount = 0 }) => {
  const [characterCount, setCharacterCount] = useState(0);
  const [generationCount, setGenerationCount] = useState(0);

  useEffect(() => {
    try {
      const storedCharacters = localStorage.getItem('storyboard-ai-characters');
      if (storedCharacters) {
        setCharacterCount(JSON.parse(storedCharacters).length);
      }
      const storedGenerations = localStorage.getItem('storyboard-ai-generations');
      if (storedGenerations) {
        setGenerationCount(parseInt(storedGenerations, 10) || 0);
      }
    } catch {
      // Ignore storage parsing errors
    }
  }, []);

  return (
    <div className="space-y-8">
      <div className="bg-[#111827] border border-[#263248] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Pipeline A · Step 3 of 5
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 mt-1">
            Director&apos;s Lightbox &amp; Shot Rail
          </h2>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Convert video concepts into framed 16:9 shot cards, character continuity sheets, and a
            production shot list ready for AI Audio Studio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSetView('storyboard')}
          className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#090D16] font-bold text-sm transition-colors"
        >
          Open Lightbox Studio →
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <ActionCard
          title="Storyboard Lightbox"
          badge="PRIMARY"
          description="Break down scripts into cinematic shot frames, edit framing cues, and drag shots across scenes."
          icon={<FilmIcon className="w-7 h-7" />}
          onClick={() => onSetView('storyboard')}
        />
        <ActionCard
          title="Cast & Continuity"
          badge="CASTING"
          description="Track character visual references, vocal delivery notes, arcs, and continuity tasks."
          icon={<UserGroupIcon className="w-7 h-7" />}
          onClick={() => onSetView('characterDatabase')}
        />
        <ActionCard
          title="Production Shot List"
          badge="CSV / TABLE"
          description="Inline-edit shot types, durations, and action beats, then export to CSV or hand off to audio."
          icon={<ListBulletIcon className="w-7 h-7" />}
          onClick={() => onSetView('shotList')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Active Shots in Rail"
          value={activeShotsCount}
          icon={<FilmIcon className="w-6 h-6 text-amber-400" />}
        />
        <StatCard
          label="Characters Saved"
          value={characterCount}
          icon={<UserGroupIcon className="w-6 h-6 text-cyan-400" />}
        />
        <StatCard
          label="Storyboards Generated"
          value={generationCount}
          icon={<GenerateIcon className="w-6 h-6 text-amber-400" />}
        />
      </div>
    </div>
  );
};
