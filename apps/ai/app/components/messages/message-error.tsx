export function MessageError({ error }: { error: string }) {
  return (
    <div className="flex h-4 items-center justify-start">
      <div role="alert" className="flex items-center justify-center gap-x-1">
        <span
          aria-hidden="true"
          className="icon-warning-circle text-lychee-400"
        />
        <span className="text-label-sm text-lychee-400">{error}</span>
      </div>
    </div>
  );
}
