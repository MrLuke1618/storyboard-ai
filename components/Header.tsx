import React from 'react';
import {
  FilmIcon,
  DownloadIcon,
  UserGroupIcon,
  HomeIcon,
  ListBulletIcon,
  QuestionMarkCircleIcon,
} from './icons';
import { View } from '../types';

interface HeaderProps {
  onExportPDF: () => void;
  canExport: boolean;
  isExporting: boolean;
  currentView: View;
  onSetView: (view: View) => void;
  onShowHelp: () => void;
  shotCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  onExportPDF,
  canExport,
  isExporting,
  currentView,
  onSetView,
  onShowHelp,
  shotCount = 0,
}) => {
  const NavButton: React.FC<{ view: View; label: string; icon: React.ReactNode }> = ({
    view,
    label,
    icon,
  }) => {
    const isActive = currentView === view;
    return (
      <button
        type="button"
        onClick={() => onSetView(view)}
        className={`flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
          isActive
            ? 'bg-amber-500 text-[#090D16] shadow-md shadow-amber-500/20'
            : 'bg-[#1A2333] text-slate-200 border border-[#263248] hover:border-cyan-400/60 hover:text-white'
        }`}
      >
        {icon}
        <span className="whitespace-nowrap">{label}</span>
      </button>
    );
  };

  return (
    <header className="bg-[#111827]/95 backdrop-blur border-b border-[#263248] sticky top-0 z-30">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#1A2333] border border-amber-500/50 flex items-center justify-center flex-shrink-0">
            <FilmIcon className="w-5 h-5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold font-orbitron text-slate-50 tracking-wide truncate">
              Storyboard <span className="text-amber-400">AI</span>
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Director&apos;s Lightbox &amp; Shot Rail · {shotCount} Active Shots
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          <NavButton view="dashboard" label="Dashboard" icon={<HomeIcon className="w-4 h-4" />} />
          <NavButton view="storyboard" label="Lightbox" icon={<FilmIcon className="w-4 h-4" />} />
          <NavButton view="shotList" label="Shot List" icon={<ListBulletIcon className="w-4 h-4" />} />
          <NavButton
            view="characterDatabase"
            label="Cast"
            icon={<UserGroupIcon className="w-4 h-4" />}
          />

          <div className="hidden sm:block h-6 border-l border-[#263248] mx-1" />

          <button
            type="button"
            onClick={onExportPDF}
            disabled={!canExport || isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm bg-cyan-500/15 text-cyan-300 border border-cyan-400/50 font-semibold rounded-lg hover:bg-cyan-500/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-400"
            title={
              isExporting
                ? 'Exporting in progress...'
                : !canExport
                ? 'Generate a storyboard to enable PDF export'
                : 'Export project package as PDF'
            }
          >
            <DownloadIcon className={`w-4 h-4 ${isExporting ? 'animate-spin' : ''}`} />
            <span>{isExporting ? 'Exporting...' : 'Export PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onShowHelp}
            className="p-2 text-slate-300 hover:text-amber-300 bg-[#1A2333] border border-[#263248] hover:border-amber-400/50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
            title="Director's Guide"
            aria-label="Open Director's Guide"
          >
            <QuestionMarkCircleIcon className="w-5 h-5" />
          </button>
        </nav>
      </div>
    </header>
  );
};
