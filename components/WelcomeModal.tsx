import React, { useState } from 'react';
import { FilmIcon } from './icons';

interface WelcomeModalProps {
  onClose: (dontShowAgain: boolean) => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ onClose }) => {
  const [dontShowAgain, setDontShowAgain] = useState(true);

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#111827] rounded-xl shadow-2xl max-w-xl w-full border border-[#263248]">
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#1A2333] border border-amber-400/50 flex items-center justify-center">
              <FilmIcon className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-50">Storyboard AI Guide</h2>
              <p className="text-xs text-cyan-300">Pipeline A · Step 3 — Director&apos;s Lightbox</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-300">
            <div className="p-3 rounded-lg bg-[#090D16] border border-[#263248]">
              <strong className="text-amber-400">1. Load or Paste Script:</strong> Import a video
              concept handoff from Step 2, upload a script, or load a preset beat sheet.
            </div>
            <div className="p-3 rounded-lg bg-[#090D16] border border-[#263248]">
              <strong className="text-cyan-300">2. Zero-Key or Gemini BYOK:</strong> Works
              immediately in Demo Sandbox mode, or connect your Gemini key in the Ecosystem Bar.
            </div>
            <div className="p-3 rounded-lg bg-[#090D16] border border-[#263248]">
              <strong className="text-emerald-300">3. Send to AI Audio Studio:</strong> Hand off
              timed VO lines and scene beats directly to Step 4.
            </div>
          </div>
        </div>
        <div className="bg-[#090D16] border-t border-[#263248] p-4 flex justify-between items-center rounded-b-xl">
          <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-[#1A2333] border-[#263248] text-amber-500"
            />
            <span>Don&apos;t show again</span>
          </label>
          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-[#090D16] font-bold text-sm rounded-lg transition-colors"
          >
            Enter Lightbox
          </button>
        </div>
      </div>
    </div>
  );
};
