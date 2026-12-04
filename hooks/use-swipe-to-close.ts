import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

interface SwipeToCloseOptions {
  isOpen: boolean;
  onClose: () => void;
  threshold?: number;
  thresholdRatio?: number;
  minThreshold?: number;
  maxThreshold?: number;
  closeVelocity?: number;
  minFlickDistance?: number;
  staleVelocityMs?: number;
  dismissDuration?: number;
  snapBackDuration?: number;
  fadeOnSwipeDismiss?: boolean;
  resetDelay?: number;
  panelRef?: RefObject<HTMLElement | null>;
  overlayRef?: RefObject<HTMLElement | null>;
}

export function useSwipeToClose({
  isOpen,
  onClose,
  threshold,
  thresholdRatio = 0.28,
  minThreshold = 85,
  maxThreshold = 180,
  closeVelocity = 0.65,
  minFlickDistance = 48,
  staleVelocityMs,
  dismissDuration = 220,
  snapBackDuration = 240,
  fadeOnSwipeDismiss = true,
  resetDelay = 260,
  panelRef,
  overlayRef,
}: SwipeToCloseOptions) {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const lastY = useRef(0);
  const lastTime = useRef(0);
  const velocity = useRef(0);
  const isTracking = useRef(false);
  const isVerticalDrag = useRef(false);
  const dismissedBySwipe = useRef(false);
  const panelHeightRef = useRef(360);
  const currentOffsetRef = useRef(0);

  const hasDomRefs = Boolean(panelRef);
  const effectiveResetDelay = Math.max(resetDelay, 260);

  useEffect(() => {
    let timeoutId: number | undefined;

    if (!isOpen) {
      isTracking.current = false;
      isVerticalDrag.current = false;
      setIsDragging(false);
      velocity.current = 0;

      if (!hasDomRefs) {
        timeoutId = window.setTimeout(() => {
          currentOffsetRef.current = 0;
          setDragOffset(0);
        }, effectiveResetDelay);
      }
    } else {
      dismissedBySwipe.current = false;
      currentOffsetRef.current = 0;
      if (!hasDomRefs) {
        setDragOffset(0);
      }
    }

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [effectiveResetDelay, hasDomRefs, isOpen]);

  const handleDragStart = (e: React.TouchEvent<HTMLElement>) => {
    if (!isOpen || e.touches.length !== 1) return;
    if (
      e.target instanceof HTMLElement &&
      e.target.closest("input, textarea, select")
    ) {
      return;
    }

    const touch = e.touches[0];
    dragStartX.current = touch.clientX;
    dragStartY.current = touch.clientY;
    lastY.current = touch.clientY;
    lastTime.current = performance.now();
    velocity.current = 0;
    currentOffsetRef.current = 0;
    isTracking.current = true;
    isVerticalDrag.current = false;

    const dialogEl =
      panelRef?.current ??
      (e.currentTarget.closest('[role="dialog"]') as HTMLElement | null);
    if (dialogEl && dialogEl.offsetHeight > 0) {
      panelHeightRef.current = dialogEl.offsetHeight;
    }
  };

  const handleDragMove = (e: React.TouchEvent<HTMLElement>) => {
    if (!isTracking.current || !isOpen || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - dragStartX.current;
    const deltaY = touch.clientY - dragStartY.current;

    if (!isVerticalDrag.current) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      if (Math.abs(deltaX) > Math.abs(deltaY) || deltaY <= 0) {
        isTracking.current = false;
        return;
      }
      isVerticalDrag.current = true;
      if (!hasDomRefs) {
        setIsDragging(true);
      }
    }

    e.preventDefault();
    e.stopPropagation();

    const clamped = Math.max(0, deltaY);
    const now = performance.now();
    const deltaTime = now - lastTime.current;
    if (deltaTime >= 4) {
      const instantVelocity = (touch.clientY - lastY.current) / deltaTime;
      velocity.current = velocity.current * 0.4 + instantVelocity * 0.6;
      lastY.current = touch.clientY;
      lastTime.current = now;
    }

    currentOffsetRef.current = clamped;

    if (panelRef?.current) {
      const fadeDistance = Math.max(200, panelHeightRef.current * 0.75);
      panelRef.current.style.transition = "none";
      panelRef.current.style.transform = `translate3d(0, ${clamped}px, 0)`;
      if (overlayRef?.current) {
        overlayRef.current.style.transition = "none";
        overlayRef.current.style.opacity = String(
          Math.max(0, 1 - clamped / fadeDistance),
        );
      }
      return;
    }

    setDragOffset(clamped);
  };

  const handleDragEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!isTracking.current) return;
    isTracking.current = false;

    if (!isVerticalDrag.current) return;
    isVerticalDrag.current = false;
    e.stopPropagation();

    if (!hasDomRefs) {
      setIsDragging(false);
    }

    const effectiveThreshold =
      threshold ??
      Math.min(
        maxThreshold,
        Math.max(minThreshold, panelHeightRef.current * thresholdRatio),
      );
    const offset = currentOffsetRef.current;
    const isVelocityFresh =
      staleVelocityMs === undefined ||
      performance.now() - lastTime.current <= staleVelocityMs;
    const effectiveVelocity = isVelocityFresh ? velocity.current : 0;
    const shouldClose =
      offset >= effectiveThreshold ||
      (offset >= minFlickDistance && effectiveVelocity >= closeVelocity);

    if (shouldClose) {
      dismissedBySwipe.current = true;
      if (panelRef?.current) {
        const overlayFadeMs = Math.max(180, dismissDuration - 40);
        panelRef.current.style.transition = fadeOnSwipeDismiss
          ? `transform ${dismissDuration}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${overlayFadeMs}ms ease`
          : `transform ${dismissDuration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        panelRef.current.style.transform = "translate3d(0, 100%, 0)";
        if (fadeOnSwipeDismiss) {
          panelRef.current.style.opacity = "0";
        }
      }
      if (overlayRef?.current) {
        const overlayFadeMs = Math.max(180, dismissDuration - 40);
        overlayRef.current.style.transition = `opacity ${overlayFadeMs}ms ease-out`;
        overlayRef.current.style.opacity = "0";
      }
      onClose();
      return;
    }

    currentOffsetRef.current = 0;

    if (panelRef?.current) {
      panelRef.current.style.transition = `transform ${snapBackDuration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      panelRef.current.style.transform = "translate3d(0, 0, 0)";
      if (overlayRef?.current) {
        const snapOverlayMs = Math.max(180, snapBackDuration - 40);
        overlayRef.current.style.transition = `opacity ${snapOverlayMs}ms ease-out`;
        overlayRef.current.style.opacity = "1";
      }
      return;
    }

    setDragOffset(0);
  };

  const fadeDistance = Math.max(200, panelHeightRef.current * 0.75);
  const consumeDismissedBySwipe = useCallback(() => {
    const wasDismissed = dismissedBySwipe.current;
    dismissedBySwipe.current = false;
    return wasDismissed;
  }, []);

  return {
    dragOffset,
    isDragging,
    consumeDismissedBySwipe,
    overlayOpacity: Math.max(0, 1 - dragOffset / fadeDistance),
    dragHandlers: {
      onTouchStart: handleDragStart,
      onTouchMove: handleDragMove,
      onTouchEnd: handleDragEnd,
      onTouchCancel: handleDragEnd,
    },
  };
}
