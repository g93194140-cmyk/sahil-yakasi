import React, { Component, ErrorInfo, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { HowToPlayModal } from './components/HowToPlayModal';
import { HUD } from './components/HUD';
import { DayReportModal, PauseModal } from './components/PauseAndReport';
import { TezgahModal, TezgahTab } from './components/TezgahModal';
import { TitleScreen } from './components/TitleScreen';
import { WelcomeModal } from './components/WelcomeModal';
import { DEFAULT_SETTINGS, SAVE_STORAGE_KEY, SETTINGS_STORAGE_KEY } from './constants';
import { BeachGameEngine } from './engine';
import { DifficultyId, GameSettings, SaveWorldData, UISnapshot } from './types';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class GameErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Beklenmeyen bir hata oluştu.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Sahil Yakası hata:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0e2230] p-6 text-center text-[#f8f4ec]">
          <h1 className="font-display text-2xl font-bold text-[#f2c94c]">Oyun Yeniden Başlatılmalı</h1>
          <p className="mt-2 max-w-md text-sm text-[#cdd6dc]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-[#e9b949] px-6 py-2.5 text-sm font-bold text-[#122634]"
          >
            Sayfayı Yenile
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedWorld(): SaveWorldData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveWorldData;
  } catch {
    return null;
  }
}

function BeachApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BeachGameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedWorld, setSavedWorld] = useState<SaveWorldData | null>(() => loadSavedWorld());
  const [difficulty, setDifficulty] = useState<DifficultyId>('busy');
  const [snap, setSnap] = useState<UISnapshot | null>(null);
  const [tezgahOpen, setTezgahOpen] = useState(false);
  const [tezgahTab, setTezgahTab] = useState<TezgahTab>('stalls');
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [welcomeName, setWelcomeName] = useState<string | null>(null);

  const handleSaveWorld = useCallback((data: SaveWorldData) => {
    setSavedWorld(data);
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BeachGameEngine(canvas, loadSettings(), {
      onSnapshot: (s) => setSnap(s),
      onOpenTezgah: (tab) => {
        setTezgahTab(tab);
        setTezgahOpen(true);
      },
      onSaveWorld: handleSaveWorld,
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleSaveWorld]);

  useEffect(() => {
    engineRef.current?.setModalOpen(tezgahOpen || howToPlayOpen || mapExpanded || welcomeName !== null);
  }, [tezgahOpen, howToPlayOpen, mapExpanded, welcomeName]);

  useEffect(() => {
    engineRef.current?.setTitleDifficulty(difficulty);
  }, [difficulty]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !settings.muted;
    handleUpdateSettings({ ...settings, muted: nextMuted });
    engineRef.current?.playMuteFeedback(nextMuted);
  }, [settings, handleUpdateSettings]);

  const handleSetMapExpanded = useCallback((expanded: boolean) => {
    setMapExpanded((prev) => {
      if (prev !== expanded) {
        if (expanded) engineRef.current?.playMenuOpen();
        else engineRef.current?.playMenuClose();
      }
      return expanded;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (welcomeName !== null) return;
      if (e.code === 'Escape') {
        if (mapExpanded) {
          engineRef.current?.playMenuClose();
          setMapExpanded(false);
          return;
        }
        if (howToPlayOpen) {
          engineRef.current?.playMenuClose();
          setHowToPlayOpen(false);
          return;
        }
        if (tezgahOpen) {
          engineRef.current?.playMenuClose();
          setTezgahOpen(false);
          return;
        }
      }
      if (!snap || snap.phase !== 'playing' || howToPlayOpen || mapExpanded) return;
      if (e.code === 'KeyB') {
        setTezgahTab('stalls');
        setTezgahOpen((o) => {
          if (!o) engineRef.current?.playMenuOpen();
          else engineRef.current?.playMenuClose();
          return !o;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap, tezgahOpen, howToPlayOpen, mapExpanded, welcomeName]);

  const handleStartNew = useCallback(
    (name: string) => {
      engineRef.current?.playMenuOpen();
      setTezgahOpen(false);
      setHowToPlayOpen(false);
      engineRef.current?.startNewGame(name, difficulty);
      setWelcomeName(name);
    },
    [difficulty]
  );

  const handleContinueWorld = useCallback(() => {
    if (!savedWorld) return;
    engineRef.current?.playUiClick();
    setTezgahOpen(false);
    setHowToPlayOpen(false);
    setWelcomeName(null);
    engineRef.current?.continueSavedWorld(savedWorld);
  }, [savedWorld]);

  const handleRestartFromModal = useCallback(() => {
    engineRef.current?.playMenuOpen();
    setTezgahOpen(false);
    setHowToPlayOpen(false);
    const activeName = snap?.profile.name || savedWorld?.profile.name || 'Deniz';
    engineRef.current?.startNewGame(activeName, difficulty);
    setWelcomeName(activeName);
  }, [snap, savedWorld, difficulty]);

  const handleCloseWelcome = useCallback(() => {
    engineRef.current?.playUiClick();
    setWelcomeName(null);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e2230]">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${settings.pixelSharpness ? 'pixel-canvas' : ''}`}
      />

      {/* Title Screen */}
      {(!snap || snap.phase === 'menu') && (
        <TitleScreen
          difficulty={difficulty}
          initialName={savedWorld?.profile.name ?? 'Deniz'}
          muted={settings.muted}
          savedWorld={savedWorld}
          onSelectDifficulty={setDifficulty}
          onStart={handleStartNew}
          onContinue={handleContinueWorld}
          onToggleMute={handleToggleMute}
          onOpenHowToPlay={() => {
            engineRef.current?.playMenuOpen();
            setHowToPlayOpen(true);
          }}
          onUiClick={() => engineRef.current?.playUiClick()}
        />
      )}

      {/* HUD */}
      {snap && (snap.phase === 'playing' || snap.phase === 'paused') && (
        <HUD
          snap={snap}
          muted={settings.muted}
          mapExpanded={mapExpanded}
          onSetMapExpanded={handleSetMapExpanded}
          onToggleMute={handleToggleMute}
          onOpenTezgah={(tab) => {
            setMapExpanded(false);
            setTezgahTab(tab);
            setTezgahOpen(true);
            engineRef.current?.playMenuOpen();
          }}
          onDrinkWater={() => engineRef.current?.drinkWaterFromHud()}
          onTravel={(area) => {
            engineRef.current?.playUiClick();
            engineRef.current?.travelToArea(area);
          }}
          onInteract={() => engineRef.current?.triggerInteract()}
          onWave={() => engineRef.current?.triggerCleaningWave()}
          onPause={() => {
            setMapExpanded(false);
            setTezgahOpen(false);
            setHowToPlayOpen(false);
            if (snap.phase === 'playing') engineRef.current?.playMenuOpen();
            else engineRef.current?.playMenuClose();
            engineRef.current?.togglePause();
          }}
        />
      )}

      {/* Tezgâhım / Depo & Stok / Siparişler Modal */}
      {snap && snap.phase === 'playing' && welcomeName === null && (
        <TezgahModal
          open={tezgahOpen}
          activeTab={tezgahTab}
          snap={snap}
          onChangeTab={(tab) => {
            engineRef.current?.playUiClick();
            setTezgahTab(tab);
          }}
          onClose={() => {
            engineRef.current?.playMenuClose();
            setTezgahOpen(false);
          }}
          onBuyWholesale={(type, qty) => engineRef.current?.buyWholesaleStock(type, qty)}
          onRefillStall={(id) => engineRef.current?.refillStall(id)}
          onSetUnitPrice={(id, p) => engineRef.current?.setStallUnitPrice(id, p)}
          onBuildOrUpgrade={(id) => engineRef.current?.buildOrUpgradeStall(id)}
          onUnlockSunbed={(id) => engineRef.current?.unlockSunbed(id)}
          onDeliverOrder={(id) => engineRef.current?.deliverOrder(id)}
          onBuyUpgrade={(k) => engineRef.current?.buyUpgrade(k)}
        />
      )}

      {/* Pause Modal */}
      {snap && snap.phase === 'paused' && !howToPlayOpen && welcomeName === null && (
        <PauseModal
          onResume={() => {
            engineRef.current?.playMenuClose();
            engineRef.current?.resumeGame();
          }}
          onSave={() => {
            engineRef.current?.playUiClick();
            engineRef.current?.saveCurrentWorld();
          }}
          onOpenHowToPlay={() => {
            engineRef.current?.playMenuOpen();
            setHowToPlayOpen(true);
          }}
          onRestart={handleRestartFromModal}
          onMenu={() => {
            engineRef.current?.playMenuClose();
            setTezgahOpen(false);
            setHowToPlayOpen(false);
            setWelcomeName(null);
            engineRef.current?.returnToMenu();
          }}
        />
      )}

      {/* Day Report / Season Victory / Bankrupt */}
      {snap && (snap.phase === 'dayReport' || snap.phase === 'gameover') && snap.daySummary && (
        <DayReportModal
          summary={snap.daySummary}
          onNextDay={() => engineRef.current?.startNextDay()}
          onRestart={handleRestartFromModal}
          onMenu={() => {
            engineRef.current?.playMenuClose();
            setTezgahOpen(false);
            setHowToPlayOpen(false);
            setWelcomeName(null);
            engineRef.current?.returnToMenu();
          }}
        />
      )}

      {/* Warm Wood & Sand Short Guide Modal */}
      <HowToPlayModal
        open={howToPlayOpen}
        onClose={() => {
          engineRef.current?.playMenuClose();
          setHowToPlayOpen(false);
        }}
      />

      {/* Single Clean Welcome Card */}
      {welcomeName !== null && (
        <WelcomeModal name={welcomeName} onEnterBeach={handleCloseWelcome} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <BeachApp />
    </GameErrorBoundary>
  );
}
