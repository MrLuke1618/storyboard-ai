import React, { useState, useCallback, useRef } from 'react';
import { InputPanel } from './components/InputPanel';
import { StoryboardCanvas } from './components/StoryboardCanvas';
import { CharacterDatabase } from './components/CharacterDatabase';
import { Dashboard } from './components/Dashboard';
import { ShotList } from './components/ShotList';
import { WelcomeModal } from './components/WelcomeModal';
import { EcosystemHudShell } from './components/hud/EcosystemHudShell';
import { FilmIcon } from './components/icons';
import {
  analyzeScript,
  generateImageForShot,
  getLastExecutionStatus,
  sanitizeSpokenText,
} from './services/geminiService';
import {
  StoryboardPanelData,
  VisualStyle,
  View,
  AnalyzedShot,
  StoryboardState,
  CharacterProfile,
} from './types';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { useHistoryState } from './hooks/useHistoryState';
import {
  BYOK_STORAGE_KEY,
  DevSandboxModal,
  EcosystemBar,
  XP_UPDATED_EVENT,
  emitEcosystemXp,
  useDevSandboxHotkey,
  type DevSandboxPreset,
  type HandoffEnvelope,
} from './bridge';

const DEFAULT_SCRIPT = `SCENE 1
INT. CREATOR STUDIO DESK DAY
HOST: Your storefront loses half its mobile shoppers before the hero banner finishes loading.
SCENE 2
EXT. LIVE ANALYTICS MONITOR
HOST: Watch how compressing product photos and trimming heavy scripts lifts conversion in minutes.`;

interface SandboxSnapshot {
  view: View;
  scriptInput: string;
  visualStyle: VisualStyle;
  storyboardState: StoryboardState;
  analyzedShots: AnalyzedShot[];
  inboundSourceLabel: string | null;
  statusBanner: string | null;
  storage: Record<string, string>;
}

function snapshotNonByokStorage(): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof window === 'undefined') return out;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key !== BYOK_STORAGE_KEY) {
        const val = window.localStorage.getItem(key);
        if (val !== null) out[key] = val;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return out;
}

function restoreNonByokStorage(snapshot: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key !== BYOK_STORAGE_KEY && !(key in snapshot)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    Object.entries(snapshot).forEach(([key, val]) => {
      if (key !== BYOK_STORAGE_KEY) {
        window.localStorage.setItem(key, val);
      }
    });
    window.dispatchEvent(new CustomEvent(XP_UPDATED_EVENT));
    window.dispatchEvent(new Event('storage'));
  } catch {
    // Ignore storage restore errors
  }
}

const App: React.FC = () => {
  const initialState: StoryboardState = { panels: [], notes: {} };
  const {
    state: storyboardState,
    setState: setStoryboardState,
    resetState: resetStoryboardState,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useHistoryState<StoryboardState>(initialState);

  const { panels: storyboardPanels, notes: sceneNotes } = storyboardState;

  const [analyzedShots, setAnalyzedShots] = useState<AnalyzedShot[]>([]);
  const [scriptInput, setScriptInput] = useState<string>(DEFAULT_SCRIPT);
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('Cinematic');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [inboundSourceLabel, setInboundSourceLabel] = useState<string | null>(null);
  const [view, setView] = useState<View>('storyboard');
  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  const [isSandboxOpen, setIsSandboxOpen] = useState<boolean>(false);

  const storyboardRef = useRef<HTMLDivElement>(null);
  const sandboxSnapshotRef = useRef<SandboxSnapshot | null>(null);
  const generationSessionRef = useRef<number>(0);

  const renumberShots = (panels: StoryboardPanelData[]): StoryboardPanelData[] => {
    const sceneShotCounters: Record<number, number> = {};
    return panels.map((panel) => {
      if (!sceneShotCounters[panel.scene]) {
        sceneShotCounters[panel.scene] = 0;
      }
      sceneShotCounters[panel.scene] += 1;
      return { ...panel, shot: sceneShotCounters[panel.scene] };
    });
  };

  const handleGenerateStoryboard = useCallback(
    async (script: string, style: VisualStyle) => {
      if (!script.trim()) {
        setError('Script cannot be empty.');
        return;
      }
      const sessionId = ++generationSessionRef.current;
      setIsLoading(true);
      setError(null);
      setStatusBanner(null);
      resetStoryboardState({ panels: [], notes: {} });
      setAnalyzedShots([]);

      try {
        setLoadingMessage('Breaking script into scenes and camera framing...');
        const shots = await analyzeScript(script);
        if (sessionId !== generationSessionRef.current) return;
        setAnalyzedShots(shots);

        if (!shots || shots.length === 0) {
          setError('Could not identify any shots in the script. Try adding more detail.');
          setIsLoading(false);
          return;
        }

        const panels = await Promise.all(
          shots.map(async (shot, index) => {
            setLoadingMessage(`Rendering lightbox frame ${index + 1} of ${shots.length}...`);
            const imageUrl = await generateImageForShot(
              shot.description,
              style,
              shot.shotType,
              shot.scene,
              shot.shot
            );
            return {
              id: `${shot.scene}-${shot.shot}-${Date.now()}-${index}`,
              scene: shot.scene,
              shot: shot.shot,
              description: shot.description,
              shotType: shot.shotType,
              dialogue: sanitizeSpokenText(shot.dialogue),
              duration: shot.duration,
              imageUrl,
            };
          })
        );

        if (sessionId !== generationSessionRef.current) return;
        resetStoryboardState({ panels: renumberShots(panels), notes: {} });

        const execStatus = getLastExecutionStatus();
        if (execStatus.notice) {
          setStatusBanner(execStatus.notice);
        }

        try {
          const generationCount = parseInt(
            localStorage.getItem('storyboard-ai-generations') || '0',
            10
          );
          localStorage.setItem('storyboard-ai-generations', (generationCount + 1).toString());
        } catch {
          // Ignore storage errors
        }

        emitEcosystemXp('storyboard-ai', 40, `Generated ${panels.length}-shot ${style} storyboard`);
      } catch (err) {
        if (sessionId !== generationSessionRef.current) return;
        console.error(err);
        setError('An error occurred while generating the storyboard.');
      } finally {
        if (sessionId === generationSessionRef.current) {
          setIsLoading(false);
          setLoadingMessage('');
        }
      }
    },
    [resetStoryboardState]
  );

  const openSandbox = useCallback(() => {
    if (!sandboxSnapshotRef.current) {
      sandboxSnapshotRef.current = {
        view,
        scriptInput,
        visualStyle,
        storyboardState: {
          panels: [...storyboardState.panels],
          notes: { ...storyboardState.notes },
        },
        analyzedShots: [...analyzedShots],
        inboundSourceLabel,
        statusBanner,
        storage: snapshotNonByokStorage(),
      };
    }
    setIsSandboxOpen(true);
  }, [
    view,
    scriptInput,
    visualStyle,
    storyboardState,
    analyzedShots,
    inboundSourceLabel,
    statusBanner,
  ]);

  const restoreFromSandbox = useCallback(() => {
    const snap = sandboxSnapshotRef.current;
    if (snap) {
      generationSessionRef.current += 1;
      setIsLoading(false);
      setLoadingMessage('');
      setView(snap.view);
      setScriptInput(snap.scriptInput);
      setVisualStyle(snap.visualStyle);
      resetStoryboardState(snap.storyboardState);
      setAnalyzedShots(snap.analyzedShots);
      setInboundSourceLabel(snap.inboundSourceLabel);
      setStatusBanner(snap.statusBanner);
      restoreNonByokStorage(snap.storage);
      sandboxSnapshotRef.current = null;
    }
  }, [resetStoryboardState]);

  const handleToggleSandbox = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        openSandbox();
      } else {
        restoreFromSandbox();
        setIsSandboxOpen(false);
      }
    },
    [openSandbox, restoreFromSandbox]
  );

  useDevSandboxHotkey(isSandboxOpen, handleToggleSandbox);

  const sanitizeMultilineScript = (raw: string): string =>
    raw
      .split(/\r?\n/)
      .map((line) => sanitizeSpokenText(line))
      .filter((line) => line.length > 0)
      .join('\n');

  const formatInboundHandoffToScript = (envelope: HandoffEnvelope): string => {
    const p = envelope.payload || {};
    const hook = typeof p.hook === 'string' ? sanitizeSpokenText(p.hook) : '';
    const summary = typeof p.summary === 'string' ? sanitizeSpokenText(p.summary) : '';
    const visuals = typeof p.visuals === 'string' ? sanitizeSpokenText(p.visuals) : '';
    const cta = typeof p.cta === 'string' ? sanitizeSpokenText(p.cta) : '';
    const rawAngles = Array.isArray(p.angles) ? p.angles : [];
    const keyPoints = Array.isArray(p.keyPoints)
      ? p.keyPoints.map((kp) => sanitizeSpokenText(String(kp))).filter(Boolean)
      : [];
    const keywords = Array.isArray(p.keywords)
      ? p.keywords.slice(0, 6).map((kw) => sanitizeSpokenText(String(kw))).filter(Boolean).join(', ')
      : typeof p.keywords === 'string'
      ? sanitizeSpokenText(p.keywords)
      : '';

    const appendSupplementalMetadata = (lines: string[]) => {
      const joinedLower = lines.join('\n').toLowerCase();
      keyPoints.forEach((kp) => {
        if (kp && !joinedLower.includes(kp.toLowerCase())) {
          lines.push(`HOST: ${kp}`);
        }
      });
      if (cta && !joinedLower.includes(cta.toLowerCase())) {
        lines.push(`HOST: ${cta}`);
      }
      if (keywords && !joinedLower.includes(keywords.toLowerCase())) {
        lines.push(`NARRATOR: Key topics and keywords include ${keywords}.`);
      }
    };

    // 1. Structured script.scenes array from Step 2 (shopify-growth-video-idea-generator-v2)
    if (p.script && typeof p.script === 'object' && !Array.isArray(p.script)) {
      const scriptObj = p.script as {
        scenes?: Array<{
          scene?: number | string;
          timestamp?: string;
          visuals?: string;
          visual?: string;
          dialogue?: string;
          vo?: string;
        }>;
      };
      if (Array.isArray(scriptObj.scenes) && scriptObj.scenes.length > 0) {
        const sceneLines: string[] = [];
        scriptObj.scenes.forEach((sc, idx) => {
          const sceneNum = sc.scene ?? idx + 1;
          const sceneVisual = sanitizeSpokenText(
            sc.visuals ?? sc.visual ?? visuals ?? 'STUDIO FRAME'
          );
          const sceneDialogue = sanitizeSpokenText(sc.dialogue ?? sc.vo ?? '');
          sceneLines.push(`SCENE ${sceneNum}`);
          sceneLines.push(`INT. ${sceneVisual.toUpperCase()}`);
          if (sceneDialogue) {
            sceneLines.push(`HOST: ${sceneDialogue}`);
          }
        });
        appendSupplementalMetadata(sceneLines);
        return sceneLines.join('\n');
      }
    }

    // 2. Pre-formatted multi-scene scriptText / string script / scriptOutline
    if (typeof p.scriptText === 'string' && p.scriptText.trim()) {
      const lines = [sanitizeMultilineScript(p.scriptText)];
      if (visuals) {
        lines.unshift(`INT. ${visuals.toUpperCase()}`);
      }
      appendSupplementalMetadata(lines);
      return lines.join('\n');
    }

    const stringScript =
      typeof p.script === 'string'
        ? p.script
        : typeof p.scriptOutline === 'string'
        ? p.scriptOutline
        : '';
    if (stringScript.trim()) {
      const lines = [sanitizeMultilineScript(stringScript)];
      if (visuals) {
        lines.unshift(`INT. ${visuals.toUpperCase()}`);
      }
      appendSupplementalMetadata(lines);
      return lines.join('\n');
    }

    // 3. Assemble from hook, visuals, keyPoints, summary, angles, cta, keywords
    const lines: string[] = [
      'SCENE 1',
      `INT. ${(visuals || 'STUDIO COMMAND DESK DAY').toUpperCase()}`,
      `HOST: ${hook || sanitizeSpokenText(envelope.title)}`,
    ];

    if (keyPoints.length > 0 || summary || rawAngles.length > 0) {
      lines.push('SCENE 2', 'EXT. PRODUCT SHOWCASE SCREEN');
      if (summary) {
        lines.push(`NARRATOR: ${summary}`);
      }
      keyPoints.forEach((kp) => {
        lines.push(`HOST: ${kp}`);
      });
      if (rawAngles.length > 0) {
        lines.push(`HOST: Focus angle covers ${sanitizeSpokenText(String(rawAngles[0]))}.`);
      }
    }

    if (cta || keywords) {
      lines.push('SCENE 3', 'INT. LAUNCH CALLOUT FRAME');
      if (cta) {
        lines.push(`HOST: ${cta}`);
      }
      if (keywords) {
        lines.push(`NARRATOR: Featured topics cover ${keywords}.`);
      }
    }

    return lines.join('\n');
  };

  const handleApplyHandoff = useCallback(
    (envelope: HandoffEnvelope) => {
      const nextScript = formatInboundHandoffToScript(envelope);
      setScriptInput(nextScript);
      setInboundSourceLabel(envelope.sourceApp);
      setView('storyboard');
      setStatusBanner(`Mission cartridge "${envelope.title}" loaded from ${envelope.sourceApp}.`);
      void handleGenerateStoryboard(nextScript, visualStyle);
    },
    [handleGenerateStoryboard, visualStyle]
  );

  const handleBuildHandoff = useCallback(() => {
    const voLines = storyboardPanels
      .map((panel) => sanitizeSpokenText(panel.dialogue))
      .filter((line) => line.length > 0);
    const fallbackVo = sanitizeSpokenText(
      scriptInput
        .split(/\r?\n/)
        .filter((line) => !/^(INT\.|EXT\.|SCENE)/i.test(line.trim()))
        .join(' ')
    );
    const voScript = voLines.length > 0 ? voLines.join(' ') : fallbackVo;
    const totalDurationSec = storyboardPanels.reduce((acc, p) => acc + (p.duration || 5), 0);

    return {
      title: inboundSourceLabel
        ? `Storyboard Plan (${inboundSourceLabel})`
        : `Storyboard Plan (${visualStyle})`,
      missionType: 'storyboard-plan' as const,
      xpEarned: 60,
      payload: {
        visualStyle,
        shotCount: storyboardPanels.length,
        sceneCount: new Set(storyboardPanels.map((p) => p.scene)).size,
        totalDurationSec,
        voScript,
        script: scriptInput,
        shots: storyboardPanels.map((p) => ({
          scene: p.scene,
          shot: p.shot,
          shotType: p.shotType,
          duration: p.duration || 5,
          description: p.description,
          dialogue: sanitizeSpokenText(p.dialogue),
        })),
        sceneNotes,
      },
    };
  }, [storyboardPanels, scriptInput, visualStyle, inboundSourceLabel, sceneNotes]);

  const sandboxPresets: DevSandboxPreset[] = [
    {
      id: 'shopify-speed-audit',
      label: 'Avada Shopify Speed Commercial (3-Shot)',
      description: 'Loads a merchant page speed hook and generates a Cinematic storyboard.',
      onApply: () => {
        const sample = `SCENE 1
INT. ECOMMERCE STUDIO DAY
HOST: Your product page looks great until a three megabyte hero photo stalls checkout.
SCENE 2
INT. ANALYTICS DISPLAY
NARRATOR: Automated image optimization restores sub second load time across mobile devices.
SCENE 3
INT. STUDIO DESK
HOST: Turn on smart compression today and protect every paid click.`;
        setScriptInput(sample);
        setVisualStyle('Cinematic');
        setView('storyboard');
        void handleGenerateStoryboard(sample, 'Cinematic');
      },
    },
    {
      id: 'noir-mystery-trailer',
      label: 'Film Noir Creator Case Study',
      description: 'Tests high-contrast Film Noir visual style and multi-scene shot rail.',
      onApply: () => {
        const sample = `SCENE 1
EXT. RAINY WAREHOUSE NIGHT
DETECTIVE: Traffic dropped overnight and nobody checked the broken canonical tags.
SCENE 2
INT. CONTROL ROOM
ANALYST: Three redirects fixed the leak before sunrise.`;
        setScriptInput(sample);
        setVisualStyle('Film Noir');
        setView('storyboard');
        void handleGenerateStoryboard(sample, 'Film Noir');
      },
    },
  ];

  const handleExportPDF = async () => {
    if (storyboardPanels.length === 0) return;

    setIsExporting(true);
    try {
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 40;

      const ensureImagesLoaded = (element: HTMLElement) => {
        const images = Array.from(element.querySelectorAll('img'));
        return Promise.all(
          images.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
              img.onload = img.onerror = resolve;
            });
          })
        );
      };

      pdf.setFillColor(9, 13, 22);
      pdf.rect(0, 0, pdfWidth, pdfHeight, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(245, 158, 11);
      pdf.setFontSize(40);
      pdf.text('Storyboard AI Export', pdfWidth / 2, pdfHeight / 2 - 40, { align: 'center' });
      pdf.setFontSize(14);
      pdf.setTextColor(148, 163, 184);
      const sceneCount = new Set(storyboardPanels.map((p) => p.scene)).size;
      pdf.text(
        `Scenes: ${sceneCount} | Shots: ${storyboardPanels.length} | ${new Date().toLocaleDateString()}`,
        pdfWidth / 2,
        pdfHeight / 2,
        { align: 'center' }
      );

      const storedCharacters = localStorage.getItem('storyboard-ai-characters');
      const characters: CharacterProfile[] = storedCharacters ? JSON.parse(storedCharacters) : [];
      if (characters.length > 0) {
        pdf.addPage();
        pdf.setFillColor(9, 13, 22);
        pdf.rect(0, 0, pdfWidth, pdfHeight, 'F');
        pdf.setFontSize(22);
        pdf.setTextColor(248, 250, 252);
        pdf.text('Cast Continuity Profiles', margin, margin);
        let yPos = margin + 36;
        for (const char of characters) {
          pdf.setFontSize(13).setFont('helvetica', 'bold').setTextColor(245, 158, 11);
          pdf.text(char.name, margin, yPos);
          yPos += 16;
          pdf.setFontSize(10).setFont('helvetica', 'normal').setTextColor(203, 213, 225);
          const descLines = pdf.splitTextToSize(char.description, pdfWidth - margin * 2);
          pdf.text(descLines, margin, yPos);
          yPos += descLines.length * 12 + 16;
        }
      }

      const storyboardEl = storyboardRef.current;
      if (storyboardEl) {
        const sceneContainers = storyboardEl.querySelectorAll('.scene-container');
        for (let i = 0; i < sceneContainers.length; i += 1) {
          const sceneEl = sceneContainers[i] as HTMLElement;
          await ensureImagesLoaded(sceneEl);
          pdf.addPage();
          pdf.setFillColor(9, 13, 22);
          pdf.rect(0, 0, pdfWidth, pdfHeight, 'F');
          const sceneNumber = sceneEl.dataset.sceneNumber;
          pdf.setFontSize(18).setTextColor(245, 158, 11);
          pdf.text(`Scene ${sceneNumber}`, margin, margin);
          const panelsGrid = sceneEl.querySelector('.scene-panels') as HTMLElement | null;
          if (panelsGrid) {
            const canvas = await html2canvas(panelsGrid, {
              scale: 1.5,
              backgroundColor: '#090D16',
              useCORS: true,
            });
            const imgData = canvas.toDataURL('image/png');
            const imgHeight = Math.min(
              pdfHeight - margin * 2 - 30,
              (canvas.height * (pdfWidth - margin * 2)) / canvas.width
            );
            pdf.addImage(imgData, 'PNG', margin, margin + 24, pdfWidth - margin * 2, imgHeight);
          }
        }
      }

      pdf.save(`StoryboardAI_${new Date().toISOString().split('T')[0]}.pdf`);
      emitEcosystemXp('storyboard-ai', 20, 'Exported Storyboard PDF');
    } catch (err) {
      console.error('Failed to export PDF:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCloseWelcome = (dontShowAgain: boolean) => {
    setShowWelcome(false);
    if (dontShowAgain) {
      try {
        localStorage.setItem('storyboard-ai-visited', 'true');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleUpdatePanel = (updatedPanel: StoryboardPanelData) => {
    const newPanels = storyboardPanels.map((p) => (p.id === updatedPanel.id ? updatedPanel : p));
    setStoryboardState({ ...storyboardState, panels: newPanels });
  };

  const handleReorderPanels = (draggedId: string, targetId: string, targetScene: number) => {
    const draggedPanel = storyboardPanels.find((p) => p.id === draggedId);
    if (!draggedPanel) return;

    const updatedPanel = { ...draggedPanel, scene: targetScene };
    const otherPanels = storyboardPanels.filter((p) => p.id !== draggedId);
    const targetIndex = otherPanels.findIndex((p) => p.id === targetId);

    if (targetIndex !== -1) {
      otherPanels.splice(targetIndex, 0, updatedPanel);
    } else {
      const lastIndexOfScene = otherPanels.map((p) => p.scene).lastIndexOf(targetScene);
      if (lastIndexOfScene !== -1) {
        otherPanels.splice(lastIndexOfScene + 1, 0, updatedPanel);
      } else {
        otherPanels.push(updatedPanel);
      }
    }

    setStoryboardState({ ...storyboardState, panels: renumberShots(otherPanels) });
  };

  const handleUpdateSceneNotes = (sceneNumber: number, text: string) => {
    setStoryboardState({
      ...storyboardState,
      notes: { ...storyboardState.notes, [sceneNumber]: text },
    });
  };

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return <Dashboard onSetView={setView} activeShotsCount={storyboardPanels.length} />;
      case 'storyboard':
        return (
          <div className="h-full min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
            <div className="lg:col-span-4 h-full min-h-0 overflow-hidden">
              <InputPanel
                script={scriptInput}
                onChangeScript={setScriptInput}
                visualStyle={visualStyle}
                onChangeVisualStyle={setVisualStyle}
                onGenerate={handleGenerateStoryboard}
                isLoading={isLoading}
                inboundSourceLabel={inboundSourceLabel}
              />
            </div>
            <div className="lg:col-span-8 h-full min-h-0 overflow-hidden">
              <StoryboardCanvas
                panels={storyboardPanels}
                isLoading={isLoading}
                loadingMessage={loadingMessage}
                error={error}
                statusBanner={statusBanner}
                sceneNotes={sceneNotes}
                onUpdateSceneNotes={handleUpdateSceneNotes}
                onUpdatePanel={handleUpdatePanel}
                onReorderPanels={handleReorderPanels}
                onUndo={undo}
                onRedo={redo}
                canUndo={canUndo}
                canRedo={canRedo}
                ref={storyboardRef}
              />
            </div>
          </div>
        );
      case 'characterDatabase':
        return <CharacterDatabase />;
      case 'shotList': {
        const shotsForList: AnalyzedShot[] = storyboardPanels.map((p) => ({
          scene: p.scene,
          shot: p.shot,
          description: p.description,
          shotType: p.shotType,
          dialogue: p.dialogue,
          duration: p.duration,
        }));
        return (
          <ShotList
            shots={shotsForList}
            setShots={(newShots) => {
              const updatedPanels = storyboardPanels.map((panel, index) => ({
                ...panel,
                ...newShots[index],
              }));
              setStoryboardState({ ...storyboardState, panels: renumberShots(updatedPanels) });
            }}
          />
        );
      }
      default:
        return <Dashboard onSetView={setView} activeShotsCount={storyboardPanels.length} />;
    }
  };

  const navItems: { id: View; label: string; guide: string }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      guide: 'Open the studio overview to see your shot count and jump into any production workspace.',
    },
    {
      id: 'storyboard',
      label: storyboardPanels.length > 0 ? `Lightbox (${storyboardPanels.length})` : 'Lightbox',
      guide: 'Enter the Director Lightbox to write a script, choose a lens look, and generate storyboard frames.',
    },
    {
      id: 'shotList',
      label: 'Shot List',
      guide: 'Inspect and edit your camera shot schedule inline, then export a CSV production sheet.',
    },
    {
      id: 'characterDatabase',
      label: 'Cast',
      guide: 'Manage character reference portraits, wardrobe notes, and vocal continuity across scenes.',
    },
  ];

  const headerCenter = (
    <nav className="flex items-center gap-1 rounded-xl border border-[#1E293B] bg-[#05070B] p-1">
      {navItems.map((item) => {
        const active = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setView(item.id)}
            data-guide={item.guide}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              active
                ? 'bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/50'
                : 'text-[#CBD5E1] hover:text-white border border-transparent'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );

  const headerRight = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleExportPDF}
        disabled={storyboardPanels.length === 0 || isExporting}
        data-guide="Render all generated storyboard panels into a downloadable PDF production deck."
        className="min-h-[34px] px-2.5 rounded-lg border border-[#2DD4BF]/40 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 text-xs font-bold text-[#2DD4BF] disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        {isExporting ? 'Exporting...' : 'Export PDF'}
      </button>
      <button
        type="button"
        onClick={() => setShowWelcome(true)}
        data-guide="Open the Director Guide modal for quick workflow tips and keyboard shortcuts."
        className="min-h-[34px] px-2.5 rounded-lg border border-[#1E293B] bg-[#05070B] hover:border-[#334155] text-xs font-semibold text-[#CBD5E1] hover:text-white transition"
      >
        Guide
      </button>
    </div>
  );

  return (
    <>
      {showWelcome && <WelcomeModal onClose={handleCloseWelcome} />}
      <EcosystemHudShell
        title="Storyboard AI"
        wing="creator-lab"
        badgeIcon={<FilmIcon className="w-3.5 h-3.5" />}
        topStrip={
          <EcosystemBar
            appId="storyboard-ai"
            pipeline="A"
            onBuildHandoff={handleBuildHandoff}
            onApplyHandoff={handleApplyHandoff}
            onOpenSandbox={openSandbox}
          />
        }
        headerCenter={headerCenter}
        headerRight={headerRight}
        defaultGuide="Hover any tab, button, or control to preview what it does before clicking. Press [P] for Dev Sandbox or [F11] for Fullscreen."
      >
        {renderView()}
      </EcosystemHudShell>
      <DevSandboxModal
        appId="storyboard-ai"
        pipeline="A"
        isOpen={isSandboxOpen}
        onClose={() => setIsSandboxOpen(false)}
        onRestoreState={restoreFromSandbox}
        presets={sandboxPresets}
        onBuildSampleHandoff={() => handleBuildHandoff().payload}
        onInjectHandoff={handleApplyHandoff}
      />
    </>
  );
};

export default App;
