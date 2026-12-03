import { GoogleGenAI, Type } from '@google/genai';
import { getStoredGeminiKey } from '../bridge/byok';
import { AnalyzedShot, VisualStyle } from '../types';

export interface ExecutionStatus {
  mode: 'byok' | 'demo';
  fallbackUsed: boolean;
  notice?: string;
}

let lastExecutionStatus: ExecutionStatus = {
  mode: 'demo',
  fallbackUsed: false,
};

export function getLastExecutionStatus(): ExecutionStatus {
  return lastExecutionStatus;
}

export function getGenAIClient(): GoogleGenAI | null {
  const apiKey = getStoredGeminiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Studio Constitution rule: never emit '-', '—', or '–' inside spoken dialogue or VO lines.
 */
export function sanitizeSpokenText(input: string): string {
  if (!input) return '';
  return input
    .replace(/[\u2014\u2013\-]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const scriptAnalysisSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      scene: {
        type: Type.INTEGER,
        description: 'The scene number.',
      },
      shot: {
        type: Type.INTEGER,
        description: 'The shot number within the scene.',
      },
      description: {
        type: Type.STRING,
        description:
          'A vivid, one-sentence visual description of the shot, including characters, action, and setting.',
      },
      shotType: {
        type: Type.STRING,
        description:
          "The suggested camera shot type (e.g., 'WIDE SHOT', 'MEDIUM SHOT', 'CLOSE UP', 'ESTABLISHING SHOT').",
      },
      dialogue: {
        type: Type.STRING,
        description:
          'Any dialogue spoken during this shot. Avoid hyphens or dashes. If none, return an empty string.',
      },
      duration: {
        type: Type.INTEGER,
        description: 'An estimated duration of the shot in seconds.',
      },
    },
    required: ['scene', 'shot', 'description', 'shotType', 'dialogue', 'duration'],
  },
};

const SHOT_TYPE_CYCLE = [
  'ESTABLISHING SHOT',
  'WIDE SHOT',
  'MEDIUM SHOT',
  'OVER THE SHOULDER',
  'CLOSE UP',
  'TRACKING SHOT',
];

function buildDemoShotsFromScript(scriptText: string): AnalyzedShot[] {
  const rawLines = scriptText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length === 0) {
    return [
      {
        scene: 1,
        shot: 1,
        shotType: 'ESTABLISHING SHOT',
        description:
          'Golden hour light spills across a calm creator desk with dual monitors and product packaging ready for filming.',
        dialogue: 'Welcome back to the studio. Let us walk through today’s core strategy.',
        duration: 5,
      },
      {
        scene: 1,
        shot: 2,
        shotType: 'MEDIUM SHOT',
        description:
          'The host leans forward toward the key light, gesturing toward a live analytics dashboard on screen.',
        dialogue: 'Most stores lose momentum in the first five seconds of page load.',
        duration: 6,
      },
      {
        scene: 2,
        shot: 1,
        shotType: 'CLOSE UP',
        description:
          'Tight macro frame on the storefront checkout screen transitioning from amber warning state to emerald green.',
        dialogue: 'Once we compress hero media and streamline checkout steps, conversion climbs immediately.',
        duration: 5,
      },
      {
        scene: 2,
        shot: 2,
        shotType: 'WIDE SHOT',
        description:
          'Wide pull back revealing the full studio setup as final launch metrics lock into place.',
        dialogue: 'Save this workflow and test the checklist on your next product drop.',
        duration: 4,
      },
    ];
  }

  const shots: AnalyzedShot[] = [];
  let currentScene = 1;
  let currentShot = 0;

  // Group into meaningful visual beats (up to 8 shots)
  const meaningfulBeats: { isHeading: boolean; text: string }[] = [];
  for (const line of rawLines) {
    const isHeading = /^(INT\.|EXT\.|SCENE\s+\d+|ACT\s+\d+|CHAPTER\s+\d+)/i.test(line);
    meaningfulBeats.push({ isHeading, text: line });
  }

  for (let i = 0; i < meaningfulBeats.length && shots.length < 8; i += 1) {
    const beat = meaningfulBeats[i];
    if (beat.isHeading) {
      if (shots.length > 0) {
        currentScene += 1;
        currentShot = 0;
      }
      const nextBeat = meaningfulBeats[i + 1];
      const visualBody = nextBeat && !nextBeat.isHeading ? nextBeat.text : beat.text;
      if (nextBeat && !nextBeat.isHeading) {
        i += 1;
      }
      currentShot += 1;
      const cleanLine = sanitizeSpokenText(visualBody);
      shots.push({
        scene: currentScene,
        shot: currentShot,
        shotType: currentShot === 1 ? 'ESTABLISHING SHOT' : SHOT_TYPE_CYCLE[shots.length % SHOT_TYPE_CYCLE.length],
        description: `${beat.text.replace(/[\-—–]/g, ' ').trim()}: camera frames ${cleanLine.slice(0, 140)}.`,
        dialogue: cleanLine.length > 24 ? cleanLine : '',
        duration: Math.max(4, Math.min(9, Math.round(cleanLine.split(/\s+/).length / 2.5) + 2)),
      });
      continue;
    }

    currentShot += 1;
    const colonMatch = beat.text.match(/^([A-Za-z0-9\s]{2,24}):\s*(.+)$/);
    const speaker = colonMatch ? colonMatch[1].trim() : '';
    const rawSpoken = colonMatch ? colonMatch[2] : beat.text;
    const cleanSpoken = sanitizeSpokenText(rawSpoken);
    const shotType = SHOT_TYPE_CYCLE[shots.length % SHOT_TYPE_CYCLE.length];

    const visualSubject = speaker
      ? `${speaker} delivers a focused beat inside the frame while warm amber key lighting isolates the subject.`
      : `Dynamic ${shotType.toLowerCase()} illustrating: ${cleanSpoken.slice(0, 130)}.`;

    shots.push({
      scene: currentScene,
      shot: currentShot,
      shotType,
      description: visualSubject,
      dialogue: cleanSpoken,
      duration: Math.max(4, Math.min(10, Math.round(cleanSpoken.split(/\s+/).length / 2.4) + 2)),
    });
  }

  if (shots.length === 1) {
    const first = shots[0];
    shots.push({
      scene: first.scene,
      shot: 2,
      shotType: 'CLOSE UP',
      description: `Tight detail reaction frame emphasizing the key visual proof behind: ${first.description.slice(0, 100)}.`,
      dialogue: sanitizeSpokenText('Notice how every visual detail reinforces the opening hook.'),
      duration: 5,
    });
  }

  return shots;
}

export async function analyzeScript(scriptText: string): Promise<AnalyzedShot[]> {
  const ai = getGenAIClient();
  if (!ai) {
    lastExecutionStatus = {
      mode: 'demo',
      fallbackUsed: false,
      notice: 'Generated via Zero-Key Demo Sandbox.',
    };
    return buildDemoShotsFromScript(scriptText);
  }

  const systemInstruction =
    'You are an expert script analyst and assistant director. Break down the script into a detailed shot list suitable for storyboarding. Never use hyphens (-), em-dashes (—), or en-dashes (–) inside any dialogue field.';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Here is the script:\n\n${scriptText}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: scriptAnalysisSchema,
        temperature: 0.25,
      },
    });

    const jsonText = (response.text ?? '').trim();
    const parsed = JSON.parse(jsonText) as AnalyzedShot[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('Empty shot array returned.');
    }
    lastExecutionStatus = {
      mode: 'byok',
      fallbackUsed: false,
    };
    return parsed.map((shot, idx) => ({
      scene: Number(shot.scene) || 1,
      shot: Number(shot.shot) || idx + 1,
      description: shot.description || 'Cinematic scene frame.',
      shotType: (shot.shotType || 'MEDIUM SHOT').toUpperCase(),
      dialogue: sanitizeSpokenText(shot.dialogue || ''),
      duration: Number(shot.duration) || 5,
    }));
  } catch (error) {
    console.warn('Gemini BYOK script analysis unavailable, using Demo Sandbox fallback:', error);
    lastExecutionStatus = {
      mode: 'byok',
      fallbackUsed: true,
      notice: 'Gemini Live BYOK request failed or hit quota. Completed using Demo Sandbox fallback.',
    };
    return buildDemoShotsFromScript(scriptText);
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTextLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

export function buildLightboxSvgFrame(
  shotDescription: string,
  style: VisualStyle,
  shotType = 'CINEMATIC FRAME',
  scene = 1,
  shot = 1
): string {
  const paletteMap: Record<
    VisualStyle,
    { bg1: string; bg2: string; accent: string; secondary: string; glow: string; grain: string }
  > = {
    Cinematic: {
      bg1: '#090D16',
      bg2: '#1A263D',
      accent: '#F59E0B',
      secondary: '#22D3EE',
      glow: 'rgba(245,158,11,0.28)',
      grain: '#1E293B',
    },
    'Film Noir': {
      bg1: '#05070B',
      bg2: '#1F2937',
      accent: '#E2E8F0',
      secondary: '#94A3B8',
      glow: 'rgba(226,232,240,0.22)',
      grain: '#111827',
    },
    Technicolor: {
      bg1: '#140B24',
      bg2: '#16354D',
      accent: '#F59E0B',
      secondary: '#EC4899',
      glow: 'rgba(34,211,238,0.28)',
      grain: '#312E81',
    },
    'Indie / Gritty': {
      bg1: '#0D1318',
      bg2: '#1F2D27',
      accent: '#34D399',
      secondary: '#F59E0B',
      glow: 'rgba(52,211,153,0.24)',
      grain: '#1E293B',
    },
  };

  const p = paletteMap[style] || paletteMap.Cinematic;
  const lines = wrapTextLines(shotDescription, 52, 3);
  const tspans = lines
    .map(
      (line, idx) =>
        `<tspan x="40" dy="${idx === 0 ? 0 : 22}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.bg1}"/>
        <stop offset="55%" stop-color="${p.bg2}"/>
        <stop offset="100%" stop-color="#050811"/>
      </linearGradient>
      <radialGradient id="keylight" cx="68%" cy="34%" r="48%">
        <stop offset="0%" stop-color="${p.accent}" stop-opacity="0.32"/>
        <stop offset="60%" stop-color="${p.secondary}" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="horizon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.grain}" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#030509" stop-opacity="0.96"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#sky)"/>
    <rect width="800" height="450" fill="url(#keylight)"/>
    <path d="M0 315 Q 190 270 390 300 T 800 280 L 800 450 L 0 450 Z" fill="url(#horizon)"/>
    <path d="M0 345 Q 250 320 520 350 T 800 330 L 800 450 L 0 450 Z" fill="#060911" opacity="0.88"/>
    <g stroke="${p.secondary}" stroke-opacity="0.18" stroke-width="1">
      <line x1="266" y1="42" x2="266" y2="408"/>
      <line x1="533" y1="42" x2="533" y2="408"/>
      <line x1="32" y1="150" x2="768" y2="150"/>
      <line x1="32" y1="300" x2="768" y2="300"/>
    </g>
    <rect x="24" y="24" width="752" height="402" rx="10" fill="none" stroke="${p.secondary}" stroke-opacity="0.28" stroke-width="1.5"/>
    <path d="M24 58 L24 24 L58 24 M742 24 L776 24 L776 58 M24 392 L24 426 L58 426 M742 426 L776 426 L776 392" fill="none" stroke="${p.accent}" stroke-width="2.5"/>
    <rect x="40" y="38" width="166" height="28" rx="6" fill="#090D16" fill-opacity="0.85" stroke="${p.accent}" stroke-opacity="0.7"/>
    <text x="52" y="56" fill="${p.accent}" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.2">SC ${scene} · SH ${shot} · ${escapeXml(style.toUpperCase())}</text>
    <rect x="572" y="38" width="188" height="28" rx="6" fill="#090D16" fill-opacity="0.85" stroke="${p.secondary}" stroke-opacity="0.7"/>
    <text x="666" y="56" text-anchor="middle" fill="${p.secondary}" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1">${escapeXml(shotType.toUpperCase())}</text>
    <circle cx="400" cy="225" r="24" fill="none" stroke="${p.accent}" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="4 4"/>
    <line x1="386" y1="225" x2="414" y2="225" stroke="${p.secondary}" stroke-opacity="0.55" stroke-width="1.2"/>
    <line x1="400" y1="211" x2="400" y2="239" stroke="${p.secondary}" stroke-opacity="0.55" stroke-width="1.2"/>
    <rect x="28" y="328" width="744" height="86" rx="8" fill="#090D16" fill-opacity="0.82" stroke="#263248"/>
    <text x="40" y="354" fill="#F8FAFC" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="600">${tspans}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export async function generateImageForShot(
  shotDescription: string,
  style: VisualStyle,
  shotType = 'CINEMATIC FRAME',
  scene = 1,
  shot = 1
): Promise<string> {
  const ai = getGenAIClient();
  if (!ai) {
    return buildLightboxSvgFrame(shotDescription, style, shotType, scene, shot);
  }

  const stylePromptMap: Record<VisualStyle, string> = {
    Cinematic:
      'cinematic film still, photorealistic, dramatic lighting, high detail, rule of thirds composition',
    'Film Noir':
      'black and white, high contrast, film noir style, dramatic shadows, deep focus',
    Technicolor:
      'vibrant saturated colors, classic technicolor film style, lush and rich tones',
    'Indie / Gritty':
      'gritty realism, desaturated colors, natural lighting, handheld camera feel, shallow depth of field',
  };

  const fullPrompt = `${stylePromptMap[style]}, ${shotDescription}`;

  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: fullPrompt,
      config: {
        numberOfImages: 1,
        aspectRatio: '16:9',
        outputMimeType: 'image/jpeg',
      },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      const base64ImageBytes = response.generatedImages[0].image.imageBytes;
      return `data:image/jpeg;base64,${base64ImageBytes}`;
    }
    return buildLightboxSvgFrame(shotDescription, style, shotType, scene, shot);
  } catch (error) {
    console.warn('Imagen generation unavailable, using SVG Lightbox frame:', error);
    return buildLightboxSvgFrame(shotDescription, style, shotType, scene, shot);
  }
}
