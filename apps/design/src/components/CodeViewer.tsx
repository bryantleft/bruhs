type CodeViewerProps = {
  /** Plain source, for copying. */
  code: string;
  /** The same source as highlighted HTML, rendered at build time by shiki. */
  html: string;
  title?: string;
};

export default function CodeViewer({ code, html, title }: CodeViewerProps) {
  return (
    <div className="surface-panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
        {title && <span className="text-code text-fg-secondary">{title}</span>}
        {/* The site's own copying handles this button, as it does every other: it reads `data-copy-text`, marks the
            button `data-copied` for a moment, and says so where it can be seen if the browser refuses. */}
        <button type="button" data-copy-text={code} className="group/copy btn btn-outline btn-sm pl-2 pointer-coarse:min-h-11">
          <span className="icon-copy group-data-copied/copy:hidden" />
          <span className="icon-check hidden group-data-copied/copy:block" />
          <span className="group-data-copied/copy:hidden">Copy code</span>
          <span className="hidden group-data-copied/copy:inline">Copied</span>
        </button>
      </div>

      {/* A box that scrolls with nothing in it to take focus can't be scrolled from the keyboard in every browser. */}
      <div className="max-h-96 overflow-auto" tabIndex={0} role="group" aria-label="Code">
        <div
          className="text-code [&_code]:!bg-transparent [&_code]:!p-0 [&>pre]:!m-0 [&>pre]:!overflow-visible [&>pre]:!border-0 [&>pre]:!bg-transparent [&>pre]:!p-4"
          // Highlighted by shiki at build time from the app's own template (not user input);
          // the only substituted values are HTML-escaped by `fillLogoCode`.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}
