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
  <div className="bg-[#090D16] border border-[#1E293B] p-3.5 sm:p-4 rounded-xl flex items-center gap-3.5">
    <div className="bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 p-2.5 rounded-xl shrink-0">{icon}</div>
    <div className="min-w-0">
      <p className="text-[#94A3B8] text-[11px] uppercase tracking-wider font-mono font-bold truncate">{label}</p>
      <p className="text-xl sm:text-2xl font-extrabold text-white">{value}</p>
    </div>
  </div>
);

const ActionCard: React.FC<{
  title: string;
  description: string;
  badge: string;
  guide: string;
  icon: React.ReactNode;
  preview: React.ReactNode;
  onClick: () => void;
}> = ({ title, description, badge, guide, icon, preview, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    data-guide={guide}
    className="group bg-[#090D16] p-4 sm:p-5 rounded-xl text-left w-full h-full hover:bg-[#131B2E] border border-[#1E293B] hover:border-[#2DD4BF]/80 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#2DD4BF]/10 transition-all duration-200 flex flex-col justify-between gap-3"
  >
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[#2DD4BF] group-hover:scale-110 transition-transform duration-200">{icon}</div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse" />
          {badge}
        </span>
      </div>
      <div className="rounded-lg bg-[#05070B] border border-[#1E293B] group-hover:border-[#2DD4BF]/40 p-2.5 transition-colors">
        {preview}
      </div>
      <div>
        <h3 className="text-base sm:text-lg font-bold text-white mb-1">{title}</h3>
        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">{description}</p>
      </div>
    </div>
    <span className="text-xs font-bold text-[#2DD4BF] group-hover:translate-x-1 transition-transform inline-block">
      Open Module →
    </span>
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
    <div className="h-full min-h-0 flex flex-col justify-between gap-3 overflow-hidden">
      <div className="bg-[#090D16] border border-[#1E293B] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
            Pipeline A · Step 3 of 5
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
            Director&apos;s Lightbox &amp; Shot Rail
          </h2>
          <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
            Convert video concepts into framed 16:9 shot cards, character continuity sheets, and a
            production shot list ready for AI Audio Studio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSetView('storyboard')}
          data-guide="Launch the Lightbox Studio to write a script, pick a visual look, and generate storyboard shots."
          className="px-4 py-2.5 rounded-lg bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#05070B] font-extrabold text-sm transition-colors shrink-0"
        >
          Open Lightbox Studio →
        </button>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-3 gap-3">
        <ActionCard
          title="Storyboard Lightbox"
          badge="PRIMARY"
          guide="Open the Lightbox workspace to draft scenes, select lens styling, and render 16:9 shot panels."
          description="Break down scripts into cinematic shot frames, edit framing cues, and drag shots across scenes."
          icon={<FilmIcon className="w-6 h-6" />}
          preview={
            <div className="grid grid-cols-3 gap-1.5">
              <div className="aspect-video rounded bg-[#131B2E] border border-[#2DD4BF]/50 flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-ping" />
              </div>
              <div className="aspect-video rounded bg-[#131B2E] border border-[#1E293B] group-hover:border-[#2DD4BF]/40 transition-colors flex items-end p-1">
                <span className="h-1 w-2/3 rounded bg-[#2DD4BF]/60 animate-pulse" />
              </div>
              <div className="aspect-video rounded bg-[#131B2E] border border-[#1E293B] flex items-end p-1">
                <span className="h-1 w-1/2 rounded bg-[#64748B]/60" />
              </div>
            </div>
          }
          onClick={() => onSetView('storyboard')}
        />
        <ActionCard
          title="Cast & Continuity"
          badge="CASTING"
          guide="Open the Cast Registry to store character portraits, wardrobe rules, and vocal cadence notes."
          description="Track character visual references, vocal delivery notes, arcs, and continuity tasks."
          icon={<UserGroupIcon className="w-6 h-6" />}
          preview={
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-full bg-[#2DD4BF]/25 border border-[#2DD4BF] animate-pulse" />
                <span className="w-6 h-6 rounded-full bg-[#131B2E] border border-[#334155]" />
                <span className="w-6 h-6 rounded-full bg-[#131B2E] border border-[#334155]" />
              </div>
              <span className="font-mono text-[10px] text-[#2DD4BF] animate-pulse">VOICE LOCKED</span>
            </div>
          }
          onClick={() => onSetView('characterDatabase')}
        />
        <ActionCard
          title="Production Shot List"
          badge="CSV / TABLE"
          guide="Open the Shot List table to edit shot types and durations inline or export a CSV sheet."
          description="Inline-edit shot types, durations, and action beats, then export to CSV or hand off to audio."
          icon={<ListBulletIcon className="w-6 h-6" />}
          preview={
            <div className="space-y-1.5">
              <div className="h-2 rounded bg-[#2DD4BF]/35 w-full animate-pulse" />
              <div className="h-2 rounded bg-[#1E293B] w-5/6 group-hover:bg-[#2DD4BF]/25 transition-colors" />
              <div className="h-2 rounded bg-[#1E293B] w-4/6" />
            </div>
          }
          onClick={() => onSetView('shotList')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
        <StatCard
          label="Active Shots in Rail"
          value={activeShotsCount}
          icon={<FilmIcon className="w-5 h-5 text-[#2DD4BF]" />}
        />
        <StatCard
          label="Characters Saved"
          value={characterCount}
          icon={<UserGroupIcon className="w-5 h-5 text-[#2DD4BF]" />}
        />
        <StatCard
          label="Storyboards Generated"
          value={generationCount}
          icon={<GenerateIcon className="w-5 h-5 text-[#2DD4BF]" />}
        />
      </div>
    </div>
  );
};
