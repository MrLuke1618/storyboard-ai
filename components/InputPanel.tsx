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
    <div className="h-full min-h-0 bg-[#090D16] border border-[#1E293B] p-4 rounded-xl flex flex-col justify-between gap-3 overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
            Director&apos;s Script Deck
          </span>
          <h2 className="text-base font-bold text-white">1. Script &amp; Scene Beats</h2>
        </div>
        {inboundSourceLabel ? (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40">
            Synced: {inboundSourceLabel}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5 shrink-0">
        {QUICK_SAMPLES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => onChangeScript(sample.script)}
            data-guide={`Load the "${sample.label}" sample script into the editor so you can test storyboard generation immediately.`}
            className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#131B2E] border border-[#1E293B] text-[#CBD5E1] hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] transition-colors"
          >
            Load: {sample.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 flex flex-col gap-2">
        <textarea
          aria-label="Storyboard Script Input"
          data-guide="Type or paste scene headings and dialogue beats here before generating visual frames."
          className="flex-1 min-h-[100px] w-full p-3 bg-[#05070B] border border-[#1E293B] rounded-lg text-[#F8FAFC] placeholder-[#64748B] text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2DD4BF] focus:border-[#2DD4BF] transition-colors resize-none"
          placeholder="Paste your script, scene headings (INT./EXT.), or speaker beats..."
          value={script}
          onChange={(e) => onChangeScript(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <label
            htmlFor="file-upload"
            data-guide="Import a .txt, .fountain, or .md script file from your computer into the editor."
            className="text-center px-3 py-2 bg-[#131B2E] border border-[#1E293B] text-[#CBD5E1] text-xs font-semibold rounded-lg hover:border-[#2DD4BF]/60 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <UploadIcon className="w-4 h-4 text-[#2DD4BF]" />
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
            data-guide={
              isListening
                ? 'Stop recording speech-to-text dictation into the script box.'
                : 'Dictate scene lines directly into the script box using your microphone.'
            }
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
                : 'bg-[#131B2E] border-[#1E293B] text-[#CBD5E1] hover:border-[#2DD4BF]/60'
            } disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            {isListening ? (
              <StopIcon className="w-4 h-4" />
            ) : (
              <MicIcon className="w-4 h-4 text-[#2DD4BF]" />
            )}
            <span>{isListening ? 'Stop Mic' : 'Voice Input'}</span>
          </button>
        </div>
      </div>

      <div className="shrink-0">
        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
          Lighting &amp; Lens Look
        </span>
        <h2 className="text-sm font-bold text-white mb-2">2. Visual Treatment</h2>
        <div className="grid grid-cols-2 gap-2">
          {([
            { style: 'Cinematic' as VisualStyle, bar: 'from-teal-400 via-cyan-400 to-sky-500' },
            { style: 'Film Noir' as VisualStyle, bar: 'from-slate-100 via-slate-500 to-slate-900' },
            { style: 'Technicolor' as VisualStyle, bar: 'from-rose-400 via-amber-400 to-emerald-400' },
            { style: 'Indie / Gritty' as VisualStyle, bar: 'from-amber-500 via-stone-400 to-emerald-700' },
          ]).map(({ style, bar }) => {
            const selected = visualStyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => onChangeVisualStyle(style)}
                data-guide={`Apply the ${style} camera lighting and color mood to all generated storyboard frames.`}
                className={`group px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all text-left flex flex-col gap-1.5 hover:-translate-y-0.5 ${
                  selected
                    ? 'bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF] shadow-sm shadow-[#2DD4BF]/15'
                    : 'bg-[#131B2E] border-[#1E293B] text-[#CBD5E1] hover:border-[#2DD4BF]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span>{style}</span>
                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse" />}
                </div>
                <span className={`h-1 w-full rounded-full bg-gradient-to-r ${bar} opacity-75 group-hover:opacity-100 transition-opacity`} />
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onGenerate(script, visualStyle)}
        disabled={isLoading || !script.trim()}
        data-testid="storyboard-generate-btn"
        data-guide="Analyze your script scenes and render 16:9 storyboard frames into the Lightbox on the right."
        className="shrink-0 w-full flex items-center justify-center gap-2 py-2.5 bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#05070B] font-extrabold text-sm rounded-lg shadow-lg shadow-[#2DD4BF]/15 transition-all disabled:bg-[#1E293B] disabled:text-[#64748B] disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
      >
        <GenerateIcon className="w-4 h-4" />
        <span>{isLoading ? 'Rendering Lightbox...' : 'Generate Storyboard'}</span>
      </button>
    </div>
  );
};
