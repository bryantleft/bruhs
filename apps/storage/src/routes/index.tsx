import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { DeleteDialog } from "~/components/delete-dialog";
import { LargestFiles } from "~/components/largest-files";
import { ScanControls } from "~/components/scan-controls";
import { TreemapCanvas } from "~/components/treemap-canvas";
import { TypeBreakdown } from "~/components/type-breakdown";
import { useScan } from "~/hooks/useScan";
import { CATEGORY_VAR, formatBytes } from "~/lib/format";
import {
  categoryForNode,
  findByPath,
  isAggregate,
  removePaths,
} from "~/lib/tree-utils";
import type { DirNode, ResultEvent, ScanSummary, TreeNode } from "~/lib/types";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { state, scan, cancel } = useScan();
  const runScan = () => scan("/", "bulk");

  return (
    <div className="bg-longan-950 isolate flex h-dvh flex-col">
      <header className="border-longan-800/70 flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 border-b px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="tone-blueberry rounded-grape flex size-7 items-center justify-center bg-(--tone-soft) text-(--tone-ink)">
            <span className="icon-hard-drive" />
          </span>
          <div>
            <h1 className="text-h4 text-rambutan-50">Storage</h1>
            <p className="text-eyebrow text-rambutan-500">Disk profiler</p>
          </div>
        </div>
        <div className="ml-auto">
          <ScanControls
            scanning={state.status === "scanning"}
            progress={state.status === "scanning" ? state.progress : null}
            onScan={runScan}
            onCancel={cancel}
          />
        </div>
      </header>

      {/* Across the page, edge to edge: the alert keeps its tint and its ring, and gives up its corners. */}
      {state.status === "error" && (
        <div
          role="alert"
          className="alert tone-critical shrink-0 rounded-none px-6"
        >
          <span className="icon-warning" />
          <p>{state.message}</p>
        </div>
      )}

      {state.status === "done" ? (
        // A new result remounts the view, resetting zoom, selection and trashed items.
        <ScanView key={state.id} result={state.result} />
      ) : (
        <main className="flex min-h-0 flex-1 p-6">
          <EmptyState scanning={state.status === "scanning"} onScan={runScan} />
        </main>
      )}
    </div>
  );
}

/** The result of one scan: treemap, sidebar and the delete flow. */
function ScanView({ result }: { result: ResultEvent }) {
  const [trashed, setTrashed] = useState<ReadonlySet<string>>(new Set());
  const [stack, setStack] = useState<readonly string[]>([result.root.path]);
  const [selected, setSelected] = useState<TreeNode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TreeNode | null>(null);

  const tree = useMemo(
    () => removePaths(result.root, trashed),
    [result.root, trashed],
  );
  const topFiles = useMemo(
    () => result.topFiles.filter((f) => !trashed.has(f.path)),
    [result.topFiles, trashed],
  );
  const current = useMemo((): DirNode => {
    const node = findByPath(tree, stack[stack.length - 1] ?? tree.path);
    return node?.kind === "dir" ? node : tree;
  }, [tree, stack]);

  const enterDir = (node: DirNode) => {
    setStack((s) => [...s, node.path]);
    setSelected(null); // navigating shouldn't leave the entered folder selected
  };
  const breadcrumbTo = (i: number) => {
    setStack((s) => s.slice(0, i + 1));
    setSelected(null);
  };

  const onTrashed = (path: string) => {
    setTrashed((t) => new Set(t).add(path));
    setSelected(null);
    // If we were zoomed into the trashed dir, pop back to its parent.
    setStack((s) => (s.includes(path) ? s.slice(0, s.indexOf(path)) : s));
  };

  const { summary } = result;
  // Heuristic: a scan that hit mostly permission errors => Full Disk Access needed.
  const needsFda = summary.errors > 20 && summary.errors > summary.dirs * 0.15;

  return (
    <>
      <StatStrip summary={summary} />
      {needsFda && (
        <div
          role="status"
          className="alert tone-warning shrink-0 rounded-none px-6"
        >
          <span className="icon-shield-warning" />
          <p>
            <span className="tabular-nums">
              {summary.errors.toLocaleString()}
            </span>{" "}
            folders were skipped (permission denied). To scan everything, grant{" "}
            <strong className="text-fg font-medium">Full Disk Access</strong> to
            your terminal in System Settings → Privacy &amp; Security, then
            rescan.
          </p>
        </div>
      )}

      <main className="flex min-h-0 flex-1">
        {/* Treemap */}
        <section className="flex min-w-0 flex-1 flex-col gap-3 p-6">
          <div className="flex items-center gap-2">
            {stack.length > 1 && (
              <button
                type="button"
                onClick={() => breadcrumbTo(stack.length - 2)}
                aria-label="Go up one level"
                title="Go up one level"
                className="btn btn-ghost btn-sm btn-icon"
              >
                <span className="icon-arrow-elbow-left-up" />
              </button>
            )}
            {/* The theme's breadcrumb: it draws the carets and cuts a long name. Where the map stands is plain text. */}
            <nav
              aria-label="Folder path"
              className="min-w-0 flex-1 overflow-x-auto"
            >
              {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops a list's role once its markers are styled away */}
              <ol role="list" className="breadcrumb text-code flex-nowrap">
                {stack.map((p, i) => {
                  const node = findByPath(tree, p);
                  const label =
                    i === 0
                      ? node?.path || "/"
                      : node?.name || p.split("/").pop();
                  return (
                    <li key={p}>
                      {i === stack.length - 1 ? (
                        <span aria-current="location">{label}</span>
                      ) : (
                        <button type="button" onClick={() => breadcrumbTo(i)}>
                          {label}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
            <span className="text-code text-rambutan-400 shrink-0 tabular-nums">
              {formatBytes(current.size)}
            </span>
          </div>
          {/* p-px keeps the well's inset ring visible around the edge-to-edge canvas. */}
          <div className="surface-well relative min-h-0 flex-1 overflow-hidden p-px">
            <TreemapCanvas
              root={current}
              onEnterDir={enterDir}
              onSelect={setSelected}
              selectedPaths={selected ? [selected.path] : []}
            />
          </div>
        </section>

        {/* Sidebar */}
        <aside className="border-longan-800/70 flex w-84 shrink-0 flex-col gap-6 overflow-hidden border-l p-6">
          {selected ? (
            <SelectedCard
              node={selected}
              onTrash={() => setDeleteTarget(selected)}
            />
          ) : (
            <div className="alert shrink-0">
              <span className="icon-info" />
              <p>
                Click a block to inspect or delete it. Double-click a folder to
                zoom in.
              </p>
            </div>
          )}

          <TypeBreakdown node={current} />
          <LargestFiles
            files={topFiles}
            onSelect={(f) => setSelected({ ...f, kind: "file" })}
          />
        </aside>
      </main>

      {deleteTarget && (
        <DeleteDialog
          target={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onTrashed={onTrashed}
        />
      )}
    </>
  );
}

/** A KPI under the header: divider-separated, no icons, tabular figures. */
function StatStrip({ summary }: { summary: ScanSummary }) {
  return (
    <div className="border-longan-800/70 grid shrink-0 grid-cols-2 divide-x divide-white/5 border-b sm:grid-cols-4">
      <Stat label="Total size" value={formatBytes(summary.bytes)} accent />
      <Stat label="Files" value={summary.files.toLocaleString()} />
      <Stat label="Folders" value={summary.dirs.toLocaleString()} />
      <Stat
        label="Scan time"
        value={`${summary.elapsedMs.toLocaleString()} ms`}
        badge={summary.engine === "bulk" ? "Bulk" : "Standard"}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
  badge,
}: {
  label: string;
  value: string;
  accent?: boolean;
  badge?: string;
}) {
  return (
    <div className="px-6 py-3.5 first:pl-6 sm:px-6">
      <div className="flex items-center gap-2">
        <p className="text-eyebrow text-rambutan-500 truncate">{label}</p>
        {badge && <span className="badge -my-1.5">{badge}</span>}
      </div>
      <p
        className={`text-h2 mt-1 tabular-nums ${
          accent ? "text-persimmon-300" : "text-rambutan-50"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function SelectedCard({
  node,
  onTrash,
}: {
  node: TreeNode;
  onTrash: () => void;
}) {
  const color =
    node.kind === "dir"
      ? "var(--color-rambutan-500)"
      : `var(${CATEGORY_VAR[categoryForNode(node)]})`;
  return (
    <div className="surface-panel shrink-0 p-4">
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className="rounded-seed mt-1 size-2.5 shrink-0"
          style={{ background: color }}
        />
        <div className="min-w-0 flex-1">
          <p className="text-code text-rambutan-50 truncate" title={node.name}>
            {node.name}
          </p>
          {!isAggregate(node) && (
            <p className="text-code-sm text-rambutan-500 mt-0.5 break-all">
              {node.path}
            </p>
          )}
        </div>
      </div>
      <p className="text-h2 text-persimmon-300 mt-3 tabular-nums">
        {formatBytes(node.size)}
      </p>
      {isAggregate(node) ? (
        <p className="text-body-sm text-rambutan-400 mt-3 text-pretty">
          Many small items folded together. Zoom in to pick a real file or
          folder.
        </p>
      ) : (
        <button
          type="button"
          onClick={onTrash}
          // No soft danger tone in the theme yet; restyle btn with the lychee soft-badge recipe.
          className="btn btn-soft-danger mt-3 w-full"
        >
          <span className="icon-trash" /> Move to Trash
        </button>
      )}
    </div>
  );
}

function EmptyState({
  scanning,
  onScan,
}: {
  scanning: boolean;
  onScan: () => void;
}) {
  return (
    <div className="empty-state size-full">
      <span className="tone-blueberry rounded-mango flex size-14 items-center justify-center bg-(--tone-soft) text-(--tone-ink) ring-1 ring-(--tone-ring)">
        <span className="icon-hard-drive/24" />
      </span>
      <h2 className="text-h3 text-rambutan-100 mt-3 text-balance">
        {scanning ? "Scanning your disk…" : "Profile your disk"}
      </h2>
      <p className="text-body-sm text-rambutan-400 max-w-sm text-pretty">
        {scanning
          ? "Reading the filesystem. The treemap appears the moment it's done."
          : "See exactly what's eating your space as a treemap. Double-click a folder to drill in, and move space-hogs to the Trash."}
      </p>
      {!scanning && (
        <button
          type="button"
          onClick={onScan}
          className="btn btn-outline mt-4 pl-2"
        >
          <span className="icon-hard-drive" /> Scan whole disk
        </button>
      )}
    </div>
  );
}
