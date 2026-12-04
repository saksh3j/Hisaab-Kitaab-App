import { useEffect, useState } from "react";

export function useModalTransition(isOpen: boolean, duration = 240) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let frameId: number | undefined;
    let unmountTimer: number | undefined;

    if (isOpen) {
      setIsMounted(true);
      setIsVisible(false);
      frameId = window.requestAnimationFrame(() => {
        frameId = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      unmountTimer = window.setTimeout(() => {
        setIsMounted(false);
      }, duration);
    }

    return () => {
      if (frameId !== undefined) {
        window.cancelAnimationFrame(frameId);
      }
      if (unmountTimer !== undefined) {
        window.clearTimeout(unmountTimer);
      }
    };
  }, [duration, isOpen]);

  return { isMounted, isVisible };
}
