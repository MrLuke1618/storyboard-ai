import React, { forwardRef, useMemo } from 'react';
import { StoryboardPanelData, SceneNotes } from '../types';
import { StoryboardPanel } from './StoryboardPanel';
import { Loader } from './Loader';
import { CameraIcon, UndoIcon, RedoIcon } from './icons';

interface StoryboardCanvasProps {
  panels: StoryboardPanelData[];
  isLoading: boolean;
  loadingMessage: string;
  error: string | null;
  statusBanner?: string | null;
  sceneNotes: SceneNotes;
  onUpdateSceneNotes: (sceneNumber: number, text: string) => void;
  onUpdatePanel: (panel: StoryboardPanelData) => void;
  onReorderPanels: (draggedId: string, targetId: string, targetScene: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const StoryboardCanvas = forwardRef<HTMLDivElement, StoryboardCanvasProps>(
  (
    {
      panels,
      isLoading,
      loadingMessage,
      error,
      statusBanner,
      sceneNotes,
      onUpdateSceneNotes,
      onUpdatePanel,
      onReorderPanels,
      onUndo,
      onRedo,
      canUndo,
      canRedo,
    },
    ref
  ) => {
    const scenes = useMemo(() => {
      const groupedScenes: Record<number, StoryboardPanelData[]> = {};
      for (const panel of panels) {
        if (!groupedScenes[panel.scene]) {
          groupedScenes[panel.scene] = [];
        }
        groupedScenes[panel.scene].push(panel);
      }
      return groupedScenes;
    }, [panels]);

    const totalRuntime = useMemo(
      () => panels.reduce((sum, p) => sum + (p.duration || 5), 0),
      [panels]
    );

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetPanel: StoryboardPanelData) => {
      e.preventDefault();
      const draggedId = e.dataTransfer.getData('panelId');
      if (draggedId && draggedId !== targetPanel.id) {
        onReorderPanels(draggedId, targetPanel.id, targetPanel.scene);
      }
    };

    const handleSceneDrop = (e: React.DragEvent<HTMLDivElement>, sceneNumber: number) => {
      e.preventDefault();
      const draggedId = e.dataTransfer.getData('panelId');
      const targetId = (e.target as HTMLElement).closest('[draggable]')?.id || '';
      if (draggedId && !targetId) {
        onReorderPanels(draggedId, '', sceneNumber);
      }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
    };

    const WelcomeScreen = () => (
      <div className="flex flex-col items-center justify-center min-h-[380px] bg-[#090D16]/70 rounded-xl border border-dashed border-[#263248] p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#1A2333] border border-amber-500/40 flex items-center justify-center mb-4">
          <CameraIcon className="w-8 h-8 text-amber-400" />
        </div>
        <h3 className="text-2xl font-bold text-slate-50 mb-2">Director&apos;s Lightbox Ready</h3>
        <p className="text-sm text-slate-400 max-w-md">
          Enter or load a script on the left, pick a visual look, and click{' '}
          <span className="text-amber-400 font-semibold">Generate Storyboard</span> to render your
          cinematic shot rail.
        </p>
      </div>
    );

    const controlButtonStyle =
      'p-2 text-slate-300 bg-[#1A2333] border border-[#263248] rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:enabled:text-amber-300 hover:enabled:border-amber-400/50';

    return (
      <div className="bg-[#111827] border border-[#263248] p-5 sm:p-6 rounded-xl shadow-xl min-h-[70vh] flex flex-col space-y-5">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#263248] pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Shot Rail &amp; Continuity Lightbox
            </span>
            <h2 className="text-xl font-bold text-slate-50">Active Storyboard</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-md bg-[#090D16] border border-[#263248] text-xs font-semibold text-slate-200">
              {Object.keys(scenes).length} Scenes
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#090D16] border border-[#263248] text-xs font-semibold text-cyan-300">
              {panels.length} Shots
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#090D16] border border-[#263248] text-xs font-semibold text-amber-300">
              {totalRuntime}s Est. Runtime
            </span>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className={controlButtonStyle}
              title="Undo"
              aria-label="Undo"
            >
              <UndoIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className={controlButtonStyle}
              title="Redo"
              aria-label="Redo"
            >
              <RedoIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusBanner ? (
          <div className="px-3.5 py-2.5 rounded-lg bg-cyan-500/10 border border-cyan-400/40 text-xs font-medium text-cyan-200">
            {statusBanner}
          </div>
        ) : null}

        {panels.length > 0 ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {panels.map((p) => (
              <a
                key={p.id}
                href={`#${p.id}`}
                className="flex-shrink-0 px-2.5 py-1.5 rounded-lg bg-[#090D16] border border-[#263248] hover:border-amber-400 text-[11px] font-semibold text-slate-200 transition-colors"
              >
                <span className="text-amber-400">
                  S{p.scene}.{p.shot}
                </span>{' '}
                · {p.shotType}
              </a>
            ))}
          </div>
        ) : null}

        <div ref={ref} className="flex-grow space-y-10">
          {isLoading && <Loader message={loadingMessage} />}
          {error && (
            <div className="text-rose-200 bg-rose-500/15 border border-rose-400/50 p-4 rounded-lg text-sm">
              {error}
            </div>
          )}
          {!isLoading && !error && panels.length === 0 && <WelcomeScreen />}
          {!isLoading &&
            !error &&
            panels.length > 0 &&
            Object.entries(scenes).map(([sceneNumber, scenePanels]) => (
              <div
                key={sceneNumber}
                className="space-y-5 scene-container"
                data-scene-number={sceneNumber}
                onDrop={(e) => handleSceneDrop(e, Number(sceneNumber))}
                onDragOver={handleDragOver}
              >
                <div className="border-b border-[#263248] pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-amber-400">Scene {sceneNumber}</h3>
                    <span className="text-xs text-slate-400">
                      {(scenePanels as StoryboardPanelData[]).length} shots
                    </span>
                  </div>
                  <textarea
                    value={sceneNotes[Number(sceneNumber)] || ''}
                    onChange={(e) => onUpdateSceneNotes(Number(sceneNumber), e.target.value)}
                    placeholder="Director scene notes (location, lighting motivation, camera rig)..."
                    className="w-full mt-2 p-2.5 bg-[#090D16] border border-[#263248] rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400 text-xs"
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 scene-panels">
                  {(scenePanels as StoryboardPanelData[]).map((panel) => (
                    <div
                      key={panel.id}
                      onDrop={(e) => handleDrop(e, panel)}
                      onDragOver={handleDragOver}
                    >
                      <StoryboardPanel panel={panel} onUpdate={onUpdatePanel} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>
    );
  }
);
