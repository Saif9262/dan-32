import React, { useEffect, useRef, useState } from 'react';
import { BaithakScene } from '../scene3d/BaithakScene.ts';
import type { GameSettings, GameStateSnapshot, SeatIndex, TeaSnackItemId } from '../types/game.ts';

interface BaithakViewportProps {
  snapshot: GameStateSnapshot;
  settings: GameSettings;
  selectedCard: number | null;
  sceneRef: React.MutableRefObject<BaithakScene | null>;
  headLabelElementsRef?: React.MutableRefObject<Partial<Record<SeatIndex, HTMLDivElement | null>>>;
  speechBubbleElementsRef?: React.MutableRefObject<Partial<Record<SeatIndex, HTMLDivElement | null>>>;
  cutLevelElementRef?: React.MutableRefObject<HTMLDivElement | null>;
  cutActionElementRef?: React.MutableRefObject<HTMLDivElement | null>;
  shuffleActionElementRef?: React.MutableRefObject<HTMLDivElement | null>;
  onSelectHandCard: (cardNumber: number) => void;
  onPlayCard?: (cardNumber: number) => void;
  onPickDealerCard: (slotIndex: number) => void;
  onCutDeck: (cutIndex?: number, skipAnim?: boolean) => void;
  onCutStageChange?: (stage: 'choosing' | 'upper_aside') => void;
  onCutCountChange?: (topCount: number) => void;
  onConsumeItem?: (item: TeaSnackItemId) => void;
  onServantAsk?: (asking: boolean) => void;
  onServantDoorAsk?: (asking: boolean) => void;
  onTrayServed?: () => void;
  onAutoClearTray?: () => void;
  onPrepStatus?: (preparing: boolean, secondsRemaining: number) => void;
  onHoverItem?: (item: string | null) => void;
  onHoverWonBundle?: (info: { seat: SeatIndex; x: number; y: number } | null) => void;
  onToggleWonBundle?: (info: { seat: SeatIndex; x: number; y: number } | null) => void;
  onOpenScoreboard?: () => void;
  onCatVisit?: () => void;
}

export const BaithakViewport: React.FC<BaithakViewportProps> = ({
  snapshot,
  settings,
  selectedCard,
  sceneRef,
  headLabelElementsRef,
  speechBubbleElementsRef,
  cutLevelElementRef,
  cutActionElementRef,
  shuffleActionElementRef,
  onSelectHandCard,
  onPlayCard,
  onPickDealerCard,
  onCutDeck,
  onCutStageChange,
  onCutCountChange,
  onConsumeItem,
  onServantAsk,
  onServantDoorAsk,
  onTrayServed,
  onAutoClearTray,
  onPrepStatus,
  onHoverItem,
  onHoverWonBundle,
  onToggleWonBundle,
  onOpenScoreboard,
  onCatVisit,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const callbacksRef = useRef({
    headLabelElementsRef,
    speechBubbleElementsRef,
    cutLevelElementRef,
    cutActionElementRef,
    shuffleActionElementRef,
    onSelectHandCard,
    onPlayCard,
    onPickDealerCard,
    onCutDeck,
    onCutStageChange,
    onCutCountChange,
    onConsumeItem,
    onServantAsk,
    onServantDoorAsk,
    onTrayServed,
    onAutoClearTray,
    onPrepStatus,
    onHoverItem,
    onHoverWonBundle,
    onToggleWonBundle,
    onOpenScoreboard,
    onCatVisit,
  });
  callbacksRef.current = {
    headLabelElementsRef,
    speechBubbleElementsRef,
    cutLevelElementRef,
    cutActionElementRef,
    shuffleActionElementRef,
    onSelectHandCard,
    onPlayCard,
    onPickDealerCard,
    onCutDeck,
    onCutStageChange,
    onCutCountChange,
    onConsumeItem,
    onServantAsk,
    onServantDoorAsk,
    onTrayServed,
    onAutoClearTray,
    onPrepStatus,
    onHoverItem,
    onHoverWonBundle,
    onToggleWonBundle,
    onOpenScoreboard,
    onCatVisit,
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new BaithakScene(el, snapshot, settings, {
      onSelectHandCard: (card) => callbacksRef.current.onSelectHandCard(card),
      onPlayCard: (card) => callbacksRef.current.onPlayCard?.(card),
      onPickDealerCard: (slot) => callbacksRef.current.onPickDealerCard(slot),
      onCutDeck: (cutIndex, skipAnim) => callbacksRef.current.onCutDeck(cutIndex, skipAnim),
      onCutStageChange: (stage) => callbacksRef.current.onCutStageChange?.(stage),
      onCutCountChange: (count) => callbacksRef.current.onCutCountChange?.(count),
      onConsumeItem: (item) => callbacksRef.current.onConsumeItem?.(item),
      onServantAsk: (asking) => callbacksRef.current.onServantAsk?.(asking),
      onServantDoorAsk: (asking) => callbacksRef.current.onServantDoorAsk?.(asking),
      onTrayServed: () => callbacksRef.current.onTrayServed?.(),
      onAutoClearTray: () => callbacksRef.current.onAutoClearTray?.(),
      onPrepStatus: (prep, sec) => callbacksRef.current.onPrepStatus?.(prep, sec),
      onHoverItem: (item) => callbacksRef.current.onHoverItem?.(item),
      onHoverWonBundle: (info) => callbacksRef.current.onHoverWonBundle?.(info),
      onToggleWonBundle: (info) => callbacksRef.current.onToggleWonBundle?.(info),
      onOpenScoreboard: () => callbacksRef.current.onOpenScoreboard?.(),
      onCatVisit: () => callbacksRef.current.onCatVisit?.(),
      getHeadLabelElements: () => callbacksRef.current.headLabelElementsRef?.current ?? {},
      getSpeechBubbleElements: () => callbacksRef.current.speechBubbleElementsRef?.current ?? {},
      getCutLevelElement: () => callbacksRef.current.cutLevelElementRef?.current ?? null,
      getCutActionElement: () => callbacksRef.current.cutActionElementRef?.current ?? null,
      getShuffleActionElement: () => callbacksRef.current.shuffleActionElementRef?.current ?? null,
      onWebGLContextLost: () => setContextLost(true),
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // Mount WebGL canvas once per active game session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.syncSnapshot(snapshot, selectedCard);
  }, [snapshot, selectedCard, sceneRef]);

  useEffect(() => {
    sceneRef.current?.applySettings(settings);
  }, [settings, sceneRef]);

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden bg-[#0B281B]">
      <div ref={containerRef} className="h-full w-full" />
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B281B]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#D4A843]/40 bg-[#113A27] p-6 text-sm text-[#F7F3EA]">
            3D WebGL context was interrupted. Reload or return to the menu to re-enter the room.
          </div>
        </div>
      )}
    </div>
  );
};
