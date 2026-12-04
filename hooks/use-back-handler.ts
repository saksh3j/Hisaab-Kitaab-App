import { useEffect, useRef } from "react";

interface ModalEntry {
  id: string;
  onClose: () => void;
}

// Global stack of open modals so only the topmost modal responds to browser back
// and sequential modal transitions (e.g. menu -> dialog) never orphan history entries.
const modalStack: ModalEntry[] = [];
let pendingBackTimeoutId: number | undefined;
let pendingBackModalId: string | null = null;
let listenerAttached = false;

function handleGlobalPopState(e: PopStateEvent) {
  const top = modalStack[modalStack.length - 1];
  if (!top) return;

  // If the current history state still matches the top modal, a deeper entry was popped.
  if (e.state?.modalStateId === top.id) {
    return;
  }

  modalStack.pop();
  top.onClose();
}

function ensureGlobalListener() {
  if (listenerAttached || typeof window === "undefined") return;
  window.addEventListener("popstate", handleGlobalPopState);
  listenerAttached = true;
}

/**
 * Hook to handle mobile back button to close a modal/drawer instead of navigating back.
 * @param isOpen Whether the modal is currently open
 * @param onClose Callback to close the modal
 * @param closeHistoryDelay Delay before removing the synthetic history entry on normal close
 */
export function useBackHandler(
  isOpen: boolean,
  onClose: () => void,
  closeHistoryDelay = 0,
) {
  const closeRef = useRef(onClose);
  const modalStateIdRef = useRef<string | null>(null);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    ensureGlobalListener();

    if (!isOpen) {
      const modalStateId = modalStateIdRef.current;
      if (!modalStateId) return;

      modalStateIdRef.current = null;
      const stackIndex = modalStack.findIndex((m) => m.id === modalStateId);
      if (stackIndex !== -1) {
        modalStack.splice(stackIndex, 1);
      }

      // Only pop history if this modal was closed programmatically (not via popstate)
      // and is currently the top entry in window.history.
      if (
        stackIndex !== -1 &&
        window.history.state?.modalOpen &&
        window.history.state?.modalStateId === modalStateId
      ) {
        pendingBackModalId = modalStateId;
        pendingBackTimeoutId = window.setTimeout(() => {
          const idToPop = pendingBackModalId;
          pendingBackModalId = null;
          pendingBackTimeoutId = undefined;

          if (
            idToPop &&
            window.history.state?.modalOpen &&
            window.history.state?.modalStateId === idToPop
          ) {
            window.history.back();
          }
        }, closeHistoryDelay);
      }

      return;
    }

    if (!modalStateIdRef.current) {
      const newId = `modal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      modalStateIdRef.current = newId;
      modalStack.push({
        id: newId,
        onClose: () => {
          modalStateIdRef.current = null;
          closeRef.current();
        },
      });

      const currentState = window.history.state ?? {};
      const nextState = {
        ...currentState,
        modalOpen: true,
        modalStateId: newId,
      };

      // If another modal just closed in the same render, reuse its history slot
      // instead of pushing a second entry and orphaning the old one.
      if (
        pendingBackModalId &&
        currentState.modalStateId === pendingBackModalId
      ) {
        if (pendingBackTimeoutId !== undefined) {
          window.clearTimeout(pendingBackTimeoutId);
          pendingBackTimeoutId = undefined;
        }
        pendingBackModalId = null;
        window.history.replaceState(nextState, "");
      } else {
        window.history.pushState(nextState, "");
      }
    }
  }, [closeHistoryDelay, isOpen]);

  // Clean up on unmount if still registered
  useEffect(() => {
    return () => {
      const modalStateId = modalStateIdRef.current;
      if (!modalStateId) return;
      modalStateIdRef.current = null;
      const idx = modalStack.findIndex((m) => m.id === modalStateId);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }
    };
  }, []);
}
