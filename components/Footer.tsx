import React, { useState, useEffect } from 'react';
import { filmQuotes } from '../data/quotes';
import { FooterWatermark } from '../bridge';

export const Footer: React.FC = () => {
  const [quote, setQuote] = useState(
    () => filmQuotes[Math.floor(Math.random() * filmQuotes.length)]
  );
  const [fade, setFade] = useState(true);

  useEffect(() => {
    let fadeTimer: number | undefined;
    const interval = window.setInterval(() => {
      setFade(false);
      fadeTimer = window.setTimeout(() => {
        setQuote((currentQuote) => {
          let newQuote = currentQuote;
          for (let i = 0; i < 6 && newQuote === currentQuote; i += 1) {
            newQuote = filmQuotes[Math.floor(Math.random() * filmQuotes.length)];
          }
          return newQuote;
        });
        setFade(true);
      }, 350);
    }, 6000);

    return () => {
      window.clearInterval(interval);
      if (fadeTimer !== undefined) {
        window.clearTimeout(fadeTimer);
      }
    };
  }, []);

  return (
    <div className="mt-auto border-t border-[#263248] bg-[#090D16]">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <a
            href="https://www.youtube.com/@luke1618gamer"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-400 transition-colors"
            aria-label="YouTube"
          >
            YouTube
          </a>
          <span className="text-[#263248]">·</span>
          <a
            href="https://www.tiktok.com/@hoangcao2704"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-cyan-400 transition-colors"
            aria-label="TikTok"
          >
            TikTok
          </a>
          <span className="text-[#263248]">·</span>
          <a
            href="https://www.linkedin.com/in/hoangminhcao"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-400 transition-colors"
            aria-label="LinkedIn"
          >
            LinkedIn
          </a>
        </div>
        <p
          className={`italic text-slate-300 transition-opacity duration-300 ${
            fade ? 'opacity-100' : 'opacity-0'
          }`}
        >
          &ldquo;{quote}&rdquo;
        </p>
      </div>
      <FooterWatermark pipeline="A" appLabel="Step 3 · Director's Lightbox & Shot Planner" />
    </div>
  );
};
