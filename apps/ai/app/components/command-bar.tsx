import { useEffect, useRef } from "react";
import { ModelOption } from "@/components/model-option";
import { models } from "@/lib/data";
import { useCommandStore, useLLMStore, useModel } from "@/lib/stores";

/**
 * The model palette: the theme's command palette on a native dialog. The theme's script opens and closes it on
 * Command K, empties and filters it by what is typed, moves the mark with the arrows and presses the marked row on
 * Enter. What is here is the rows, and what a press on one does.
 */
export default function CommandBar() {
  const setCommandBarOpen = useCommandStore((s) => s.setCommandBarOpen);
  const model = useModel();
  const setModel = useLLMStore((s) => s.setModel);
  const dialog = useRef<HTMLDialogElement>(null);

  // The script and the browser open and close the dialog, not React. The store follows it: the bruh reads the
  // store to step out of the palette's way.
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const watcher = new MutationObserver(() => setCommandBarOpen(element.open));
    watcher.observe(element, { attributes: true, attributeFilter: ["open"] });
    return () => watcher.disconnect();
  }, [setCommandBarOpen]);

  return (
    <dialog
      ref={dialog}
      className="dialog palette"
      data-hotkey="k"
      data-filter=""
      aria-label="Switch model"
    >
      <div className="palette-field">
        <span aria-hidden="true" className="icon-magnifying-glass" />
        <input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="models"
          aria-autocomplete="list"
          aria-label="Switch model"
          placeholder="Switch model"
          autoComplete="off"
          spellCheck={false}
        />
        <form method="dialog">
          <button
            type="submit"
            className="btn btn-ghost btn-sm"
            aria-label="Close"
          >
            <kbd className="kbd pointer-coarse:hidden">Esc</kbd>
            <span
              aria-hidden="true"
              className="icon-x hidden pointer-coarse:block"
            />
          </button>
        </form>
      </div>
      <div
        className="palette-list"
        id="models"
        role="listbox"
        aria-label="Models"
      >
        <p className="palette-heading" role="presentation">
          Models
        </p>
        {models.map((m) => {
          const current = model.id === m.id;
          return (
            // The current model can't be chosen again: the keys pass it by, and its row says what it is in words.
            <button
              key={m.id}
              type="button"
              className="menu-item"
              role="option"
              id={`model-${m.id}`}
              tabIndex={-1}
              aria-selected="false"
              aria-disabled={current || undefined}
              onClick={current ? undefined : () => setModel(m)}
            >
              <ModelOption model={m} />
              {current && (
                <span className="text-label-sm text-fg-secondary">Current</span>
              )}
            </button>
          );
        })}
      </div>
      <p className="palette-status" role="status" />
      <div className="palette-keys" aria-hidden="true">
        <span>
          <span className="flex gap-0.5">
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd>
          </span>
          Move
        </span>
        <span>
          <kbd className="kbd">Enter</kbd>
          Switch
        </span>
        <span>
          <kbd className="kbd">Esc</kbd>
          Close
        </span>
      </div>
    </dialog>
  );
}
