import React, { forwardRef, useEffect, useMemo, useState } from 'react';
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

    const sceneEntries = useMemo(() => Object.entries(scenes), [scenes]);
    const [sceneIdx, setSceneIdx] = useState(0);
    const [shotPage, setShotPage] = useState(0);

    useEffect(() => {
      if (sceneIdx >= sceneEntries.length && sceneEntries.length > 0) {
        setSceneIdx(sceneEntries.length - 1);
      }
      setShotPage(0);
    }, [sceneEntries.length, sceneIdx]);

    const activeSceneEntry = sceneEntries[sceneIdx] || null;
    const activeSceneNumber = activeSceneEntry ? Number(activeSceneEntry[0]) : 1;
    const activeScenePanels = activeSceneEntry ? (activeSceneEntry[1] as StoryboardPanelData[]) : [];
    const SHOTS_PER_PAGE = 2;
    const totalShotPages = Math.max(1, Math.ceil(activeScenePanels.length / SHOTS_PER_PAGE));
    const safeShotPage = Math.min(shotPage, totalShotPages - 1);
    const visiblePanels = activeScenePanels.slice(
      safeShotPage * SHOTS_PER_PAGE,
      safeShotPage * SHOTS_PER_PAGE + SHOTS_PER_PAGE
    );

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
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center bg-[#05070B]/80 rounded-xl border border-dashed border-[#1E293B] p-6 text-center relative overflow-hidden">
        <div className="relative w-16 h-16 rounded-2xl bg-[#131B2E] border border-[#2DD4BF]/50 flex items-center justify-center mb-3 shadow-lg shadow-[#2DD4BF]/10">
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2DD4BF] animate-ping" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2DD4BF]" />
          <CameraIcon className="w-7 h-7 text-[#2DD4BF] animate-pulse" />
        </div>
        <h3 className="text-xl font-bold text-white mb-1.5">Director&apos;s Lightbox Ready</h3>
        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md">
          Enter or load a script on the left, pick a visual look, and click{' '}
          <span className="text-[#2DD4BF] font-semibold">Generate Storyboard</span> to render your
          cinematic shot rail.
        </p>
      </div>
    );

    const controlButtonStyle =
      'p-2 text-[#CBD5E1] bg-[#131B2E] border border-[#1E293B] rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:enabled:text-[#2DD4BF] hover:enabled:border-[#2DD4BF]/50';

    return (
      <div className="h-full min-h-0 bg-[#090D16] border border-[#1E293B] p-4 rounded-xl flex flex-col gap-3 overflow-hidden">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#1E293B] pb-3 shrink-0">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
              Shot Rail &amp; Continuity Lightbox
            </span>
            <h2 className="text-lg font-bold text-white">Active Storyboard</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-md bg-[#05070B] border border-[#1E293B] text-xs font-semibold text-[#CBD5E1]">
              {Object.keys(scenes).length} Scenes
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#05070B] border border-[#1E293B] text-xs font-semibold text-[#2DD4BF]">
              {panels.length} Shots
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#05070B] border border-[#1E293B] text-xs font-semibold text-[#CBD5E1]">
              {totalRuntime}s Runtime
            </span>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              data-guide="Undo the most recent storyboard reorder, edit, or note change."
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
              data-guide="Redo the previously undone storyboard change."
              className={controlButtonStyle}
              title="Redo"
              aria-label="Redo"
            >
              <RedoIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusBanner ? (
          <div className="px-3 py-2 rounded-lg bg-[#2DD4BF]/10 border border-[#2DD4BF]/40 text-xs font-medium text-[#2DD4BF] shrink-0">
            {statusBanner}
          </div>
        ) : null}

        <div ref={ref} className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
          {isLoading && <Loader message={loadingMessage} />}
          {error && (
            <div className="text-rose-200 bg-rose-500/15 border border-rose-400/50 p-3 rounded-lg text-sm shrink-0">
              {error}
            </div>
          )}
          {!isLoading && !error && panels.length === 0 && <WelcomeScreen />}
          {!isLoading && !error && panels.length > 0 && activeSceneEntry && (
            <div
              className="flex-1 min-h-0 flex flex-col gap-3 scene-container overflow-hidden"
              data-scene-number={activeSceneNumber}
              onDrop={(e) => handleSceneDrop(e, activeSceneNumber)}
              onDragOver={handleDragOver}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={sceneIdx <= 0}
                    onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
                    data-guide="Jump to the previous scene in your storyboard."
                    className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
                  >
                    &lt; Prev Scene
                  </button>
                  <span className="text-sm font-bold text-[#2DD4BF] font-mono">
                    Scene {activeSceneNumber} ({sceneIdx + 1} / {sceneEntries.length})
                  </span>
                  <button
                    type="button"
                    disabled={sceneIdx >= sceneEntries.length - 1}
                    onClick={() => setSceneIdx((i) => Math.min(sceneEntries.length - 1, i + 1))}
                    data-guide="Jump to the next scene in your storyboard."
                    className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
                  >
                    Next Scene &gt;
                  </button>
                </div>

                {totalShotPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeShotPage <= 0}
                      onClick={() => setShotPage((p) => Math.max(0, p - 1))}
                      data-guide="Show the previous pair of shot cards in this scene."
                      className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
                    >
                      &lt; Shots
                    </button>
                    <span className="text-xs font-mono text-[#94A3B8]">
                      Page {safeShotPage + 1} / {totalShotPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeShotPage >= totalShotPages - 1}
                      onClick={() => setShotPage((p) => Math.min(totalShotPages - 1, p + 1))}
                      data-guide="Show the next pair of shot cards in this scene."
                      className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
                    >
                      Shots &gt;
                    </button>
                  </div>
                )}
              </div>

              <input
                type="text"
                value={sceneNotes[activeSceneNumber] || ''}
                onChange={(e) => onUpdateSceneNotes(activeSceneNumber, e.target.value)}
                data-guide="Record location, lighting motivation, or camera rig notes for this scene."
                placeholder="Director scene notes (location, lighting motivation, camera rig)..."
                className="w-full px-3 py-2 bg-[#05070B] border border-[#1E293B] rounded-lg text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#2DD4BF] text-xs shrink-0"
              />

              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3 scene-panels overflow-hidden">
                {visiblePanels.map((panel) => (
                  <div
                    key={panel.id}
                    className="h-full min-h-0 overflow-hidden"
                    onDrop={(e) => handleDrop(e, panel)}
                    onDragOver={handleDragOver}
                  >
                    <StoryboardPanel panel={panel} onUpdate={onUpdatePanel} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);
