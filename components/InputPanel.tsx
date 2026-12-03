import React, { useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { VisualStyle } from '../types';
import { GenerateIcon, MicIcon, StopIcon, UploadIcon } from './icons';

interface InputPanelProps {
  script: string;
  onChangeScript: (next: string) => void;
  visualStyle: VisualStyle;
  onChangeVisualStyle: (style: VisualStyle) => void;
  onGenerate: (script: string, visualStyle: VisualStyle) => void;
  isLoading: boolean;
  inboundSourceLabel?: string | null;
}

const QUICK_SAMPLES: { label: string; script: string }[] = [
  {
    label: 'Shopify Speed Hook',
    script: `SCENE 1
INT. STUDIO DESK DAY
HOST: Your Shopify store loses customers every second a heavy hero image stalls on mobile.
SCENE 2
EXT. STOREFRONT CHECKOUT ANALYTICS
HOST: Watch what happens when we compress product media and activate instant preload.`,
  },
  {
    label: 'Creator Launch Film',
    script: `SCENE 1
INT. NIGHT EDIT SUITE
NARRATOR: Three lights, one clean audio chain, and a story that earns attention in five seconds.
SCENE 2
INT. STUDIO STAGE
HOST: Build the storyboard first, lock the voiceover cadence, and ship without guesswork.`,
  },
];

export const InputPanel: React.FC<InputPanelProps> = ({
  script,
  onChangeScript,
  visualStyle,
  onChangeVisualStyle,
  onGenerate,
  isLoading,
  inboundSourceLabel,
}) => {
  const { transcript, isListening, startListening, stopListening, isSupported } =
    useSpeechRecognition();

  useEffect(() => {
    if (transcript) {
      onChangeScript(script ? `${script}\n${transcript}` : transcript);
    }
  }, [transcript]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        onChangeScript((e.target?.result as string) || '');
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="bg-[#111827] border border-[#263248] p-5 rounded-xl shadow-xl space-y-5 lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Director&apos;s Script Deck
          </span>
          <h2 className="text-lg font-bold text-slate-50">1. Script &amp; Scene Beats</h2>
        </div>
        {inboundSourceLabel ? (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-400/40">
            Synced: {inboundSourceLabel}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_SAMPLES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => onChangeScript(sample.script)}
            className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#1A2333] border border-[#263248] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300 transition-colors"
          >
            Load: {sample.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <textarea
          aria-label="Storyboard Script Input"
          className="w-full h-56 p-3.5 bg-[#090D16] border border-[#263248] rounded-lg text-slate-100 placeholder-slate-500 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition-colors"
          placeholder="Paste your script, scene headings (INT./EXT.), or speaker beats..."
          value={script}
          onChange={(e) => onChangeScript(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <label
            htmlFor="file-upload"
            className="text-center px-3 py-2 bg-[#1A2333] border border-[#263248] text-slate-200 text-xs font-semibold rounded-lg hover:border-cyan-400/60 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <UploadIcon className="w-4 h-4 text-cyan-400" />
            <span>Upload Script</span>
          </label>
          <input
            id="file-upload"
            type="file"
            className="hidden"
            accept=".txt,.fountain,.md"
            onChange={handleFileChange}
          />

          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            disabled={!isSupported}
            title={
              !isSupported
                ? 'Speech recognition is not supported in this browser'
                : isListening
                ? 'Stop Recording'
                : 'Dictate Script'
            }
            className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors flex items-center justify-center gap-1.5 ${
              isListening
                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                : 'bg-[#1A2333] border-[#263248] text-slate-200 hover:border-amber-400/60'
            } disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            {isListening ? (
              <StopIcon className="w-4 h-4" />
            ) : (
              <MicIcon className="w-4 h-4 text-amber-400" />
            )}
            <span>{isListening ? 'Stop Mic' : 'Voice Input'}</span>
          </button>
        </div>
      </div>

      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
          Lighting &amp; Lens Look
        </span>
        <h2 className="text-base font-bold text-slate-50 mb-2.5">2. Visual Treatment</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {(['Cinematic', 'Film Noir', 'Technicolor', 'Indie / Gritty'] as VisualStyle[]).map(
            (style) => {
              const selected = visualStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => onChangeVisualStyle(style)}
                  className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-all ${
                    selected
                      ? 'bg-amber-500/15 border-amber-400 text-amber-300 shadow-sm'
                      : 'bg-[#1A2333] border-[#263248] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {style}
                </button>
              );
            }
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onGenerate(script, visualStyle)}
        disabled={isLoading || !script.trim()}
        data-testid="storyboard-generate-btn"
        className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-amber-500 hover:bg-amber-400 text-[#090D16] font-bold text-sm sm:text-base rounded-lg shadow-lg shadow-amber-500/20 transition-all disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-400"
      >
        <GenerateIcon className="w-5 h-5" />
        <span>{isLoading ? 'Rendering Lightbox...' : 'Generate Storyboard'}</span>
      </button>
    </div>
  );
};
