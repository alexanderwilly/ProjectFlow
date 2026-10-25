import { useEffect, useRef } from "react";

/**
 * Open dialogs, innermost last. A confirm dialog opened from an edit modal sits
 * above it, so one Escape press should close only the confirm dialog.
 */
const openStack: number[] = [];
let nextId = 0;

/**
 * Calls `onEscape` when Escape is pressed while `active` is true and this is
 * the topmost dialog using the hook. Pass `active = false` while a save is in
 * flight so the dialog can't vanish mid-request.
 */
export function useEscapeKey(onEscape: () => void, active: boolean): void {
  const handlerRef = useRef(onEscape);

  useEffect(() => {
    handlerRef.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;

    const id = ++nextId;
    openStack.push(id);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || openStack[openStack.length - 1] !== id) return;
      handlerRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      const index = openStack.indexOf(id);
      if (index !== -1) openStack.splice(index, 1);
    };
  }, [active]);
}
