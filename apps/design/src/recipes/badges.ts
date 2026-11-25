/**
 * The badge recipes as the Badges page shows them. Their fruit tints are tuned for dark, so the page draws them in a
 * dark island, and the linter's light rule skips this folder, until project 4 turns the recipes into classes.
 */

const tones = [
  { name: "Lychee", soft: "bg-lychee-500/15 text-lychee-200 inset-ring inset-ring-lychee-400/20", outline: "text-lychee-300 inset-ring inset-ring-lychee-400/30" },
  { name: "Persimmon", soft: "bg-persimmon-500/15 text-persimmon-200 inset-ring inset-ring-persimmon-400/20", outline: "text-persimmon-300 inset-ring inset-ring-persimmon-400/30" },
  { name: "Durian", soft: "bg-durian-500/15 text-durian-200 inset-ring inset-ring-durian-400/20", outline: "text-durian-300 inset-ring inset-ring-durian-400/30" },
  { name: "Pandan", soft: "bg-pandan-500/15 text-pandan-200 inset-ring inset-ring-pandan-400/20", outline: "text-pandan-300 inset-ring inset-ring-pandan-400/30" },
  { name: "Blueberry", soft: "bg-blueberry-500/15 text-blueberry-200 inset-ring inset-ring-blueberry-400/20", outline: "text-blueberry-300 inset-ring inset-ring-blueberry-400/30" },
  { name: "Mangosteen", soft: "bg-mangosteen-500/15 text-mangosteen-200 inset-ring inset-ring-mangosteen-400/20", outline: "text-mangosteen-300 inset-ring inset-ring-mangosteen-400/30" },
  { name: "Dragonfruit", soft: "bg-dragonfruit-500/15 text-dragonfruit-200 inset-ring inset-ring-dragonfruit-400/20", outline: "text-dragonfruit-300 inset-ring inset-ring-dragonfruit-400/30" },
  { name: "Rambutan", soft: "bg-rambutan-500/15 text-rambutan-100 inset-ring inset-ring-rambutan-400/20", outline: "text-rambutan-200 inset-ring inset-ring-rambutan-400/30" },
];

const badge = (name: string, tone: string): string => `<span class="inline-flex items-center rounded-grape px-2 py-1 text-label-sm ${tone}">${name}</span>`;

export const softBadges = tones.map((tone) => badge(tone.name, tone.soft)).join("\n");
export const outlineBadges = tones.map((tone) => badge(tone.name, tone.outline)).join("\n");

export const iconBadges = `<span class="inline-flex items-center gap-1 rounded-grape bg-pandan-500/15 text-pandan-200 inset-ring inset-ring-pandan-400/20 py-1 pr-2 pl-1 text-label-sm">
  <svg viewBox="0 0 16 16" fill="currentColor" class="size-3.5 shrink-0"><circle cx="8" cy="8" r="3" /></svg>
  Live
</span>
<span class="inline-flex items-center gap-1 rounded-grape bg-durian-500/15 text-durian-200 inset-ring inset-ring-durian-400/20 py-1 pr-2 pl-1 text-label-sm">
  <svg viewBox="0 0 16 16" fill="currentColor" class="size-3.5 shrink-0"><path d="M8 2a.75.75 0 0 1 .75.75v5.5a.75.75 0 0 1-1.5 0v-5.5A.75.75 0 0 1 8 2Zm0 9a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" /></svg>
  Review
</span>
<span class="inline-flex items-center gap-1 rounded-grape bg-lychee-500/15 text-lychee-200 inset-ring inset-ring-lychee-400/20 py-1 pl-2 pr-1 text-label-sm">
  Beta
  <svg viewBox="0 0 16 16" fill="currentColor" class="size-3.5 shrink-0"><path d="M4.03 4.03a.75.75 0 0 1 1.06 0L8 6.94l2.91-2.91a.75.75 0 1 1 1.06 1.06L9.06 8l2.91 2.91a.75.75 0 1 1-1.06 1.06L8 9.06l-2.91 2.91a.75.75 0 0 1-1.06-1.06L6.94 8 4.03 5.09a.75.75 0 0 1 0-1.06Z" /></svg>
</span>`;
