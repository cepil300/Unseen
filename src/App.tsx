/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import type { GeoCoords, Language, MoodPreference } from '../shared/types.ts';
import { useChatSocket } from './hooks/useChatSocket.ts';
import { getCopy } from './i18n/translations.ts';
import { getGeoApiUrl } from './config/endpoints.ts';
import { LandingView } from './components/LandingView.tsx';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';

const THEME_KEY = 'duaasing_theme';
const LANG_KEY = 'duaasing_lang';
const NEAREST_KEY = 'duaasing_nearest';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'id';
    } catch {
      return 'id';
    }
  });

  const [country, setCountry] = useState<string>('Indonesia');

  const [nearest, setNearest] = useState<boolean>(() => {
    try {
      return localStorage.getItem(NEAREST_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [coords, setCoords] = useState<GeoCoords | undefined>(undefined);
  const [ipCoords, setIpCoords] = useState<GeoCoords | undefined>(undefined);

  const mood: MoodPreference = 'any';

  const chat = useChatSocket(country, lang);
  const copy = getCopy(lang);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    fetch(getGeoApiUrl())
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { country?: string; coords?: GeoCoords } | null) => {
        if (!active || !data) return;
        if (data.country) setCountry(data.country);
        if (data.coords && typeof data.coords.lat === 'number' && typeof data.coords.lng === 'number') {
          setIpCoords(data.coords);
        }
      })
      .catch(() => {
        // Fallback to server-side WebSocket IP resolution
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(NEAREST_KEY, nearest ? 'true' : 'false');
    } catch {
      // Ignore storage errors
    }
    if (nearest && !coords && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          // Graceful fallback to country centroid coordinates on server
        },
        { timeout: 4000, maximumAge: 300000 },
      );
    }
  }, [nearest, coords]);

  const activeCoords = coords ?? ipCoords;

  // Auto-join invite room if URL has ?room=CODE
  useEffect(() => {
    if (!chat.connected) return;
    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get('room');
    if (roomCode && chat.phase === 'idle') {
      chat.joinQueue(country, mood, roomCode, nearest, activeCoords);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [chat.connected]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStartChat = () => {
    chat.joinQueue(country, mood, undefined, nearest, activeCoords);
  };

  const handleCreateInviteRoom = () => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    chat.joinQueue(country, mood, code, nearest, activeCoords);
  };

  if (chat.banInfo && chat.banInfo.until > Date.now()) {
    const minsLeft = Math.max(1, Math.ceil((chat.banInfo.until - Date.now()) / 60000));
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#F2F2EF] dark:bg-[#141412] rounded-3xl p-6 sm:p-8 space-y-3 text-center">
          <h1 className="font-display text-xl font-bold text-[#DC2626] dark:text-[#F87171]">
            {copy.chat.banTitle}
          </h1>
          <p className="text-sm text-[#666662] dark:text-[#969690]">{chat.banInfo.reason}</p>
          <p className="text-xs font-mono text-[#666662] dark:text-[#969690]">
            {copy.chat.banRemaining(minsLeft)}
          </p>
        </div>
      </div>
    );
  }

  if (chat.phase !== 'idle') {
    return (
      <ChatWorkspace
        lang={lang}
        onChangeLang={setLang}
        connected={chat.connected}
        phase={chat.phase}
        country={country}
        nearest={nearest}
        stats={chat.stats}
        partnerCountry={chat.partnerCountry}
        partnerDistanceKm={chat.partnerDistanceKm}
        messages={chat.messages}
        partnerTyping={chat.partnerTyping}
        activeGame={chat.activeGame}
        blockedReason={chat.blockedReason}
        endReason={chat.endReason}
        queueInviteCode={chat.queueInviteCode}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onBackHome={chat.resetToIdle}
        onRequeue={() => chat.joinQueue(country, mood, undefined, nearest, activeCoords)}
        onCreateInviteRoom={handleCreateInviteRoom}
        onLeaveQueue={chat.leaveQueue}
        onSendMessage={chat.sendMessage}
        onSendSticker={chat.sendSticker}
        onSendTyping={chat.sendTyping}
        onSendPrompt={chat.sendPrompt}
        onStartGame={chat.startGame}
        onTicTacToeMove={chat.makeTicTacToeMove}
        onConnect4Move={chat.makeConnect4Move}
        onRpsMove={chat.makeRpsMove}
        onRematchGame={chat.rematchGame}
        onCloseGame={chat.closeGame}
        onSkipChat={chat.skipChat}
        onReportPartner={chat.reportPartner}
        onClearBlocked={chat.clearBlockedReason}
      />
    );
  }

  return (
    <LandingView
      lang={lang}
      onChangeLang={setLang}
      connected={chat.connected}
      stats={chat.stats}
      nearest={nearest}
      onToggleNearest={() => setNearest((n) => !n)}
      darkMode={darkMode}
      onToggleDark={() => setDarkMode((d) => !d)}
      onStartChat={handleStartChat}
      onCreateInviteRoom={handleCreateInviteRoom}
    />
  );
}
