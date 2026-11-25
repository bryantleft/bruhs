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
          <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path className="group-data-copied/copy:hidden" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            <path className="hidden group-data-copied/copy:block" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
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
