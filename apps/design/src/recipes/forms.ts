/**
 * The select, checkbox, radio and toggle recipes as the Forms page shows them. Their neutrals and tints are tuned for
 * dark, so the page draws them in a dark island, and the linter's light rule skips this folder, until project 4
 * turns the recipes into classes.
 */

const chevron = (place: string, tone: string): string => `<svg viewBox="0 0 8 5" width="8" height="5" fill="none" class="pointer-events-none ${place} row-start-1 place-self-center ${tone}">
      <path d="M.5.5 4 4 7.5.5" stroke="currentcolor" />
    </svg>`;

const options = (...names: string[]): string => names.map((name) => `      <option>${name}</option>`).join("\n");

export const selects = `<div class="max-w-xs flex flex-col gap-2">
  <label for="select-default" class="text-label text-rambutan-200">Favorite fruit</label>
  <span class="inline-grid grid-cols-[1fr_--spacing(8)] rounded-grape bg-white/5 inset-ring inset-ring-white/10 focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-persimmon-400 hover:inset-ring-white/15 transition">
    <select id="select-default" name="fruit-default" class="col-span-full row-start-1 appearance-none bg-transparent px-3 py-2 pr-8 text-body text-rambutan-100 focus:outline-hidden">
${options("Lychee", "Persimmon", "Durian", "Mangosteen")}
    </select>
    ${chevron("col-start-2", "text-rambutan-400")}
  </span>
</div>
<div class="max-w-xs flex flex-col gap-2">
  <label for="select-small" class="text-label text-rambutan-200">Small</label>
  <span class="inline-grid grid-cols-[1fr_--spacing(7)] rounded-grape bg-white/5 inset-ring inset-ring-white/10 focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-persimmon-400 hover:inset-ring-white/15 transition">
    <select id="select-small" name="fruit-small" class="col-span-full row-start-1 appearance-none bg-transparent px-2.5 py-1.5 pr-7 text-body-sm text-rambutan-100 focus:outline-hidden">
${options("Lychee", "Persimmon", "Durian")}
    </select>
    ${chevron("col-start-2", "text-rambutan-500")}
  </span>
</div>
<div class="max-w-xs flex flex-col gap-2">
  <label for="select-icon" class="text-label text-rambutan-200">With leading icon</label>
  <span class="inline-grid grid-cols-[--spacing(9)_1fr_--spacing(8)] rounded-grape bg-white/5 inset-ring inset-ring-white/10 focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-persimmon-400 hover:inset-ring-white/15 transition">
    <svg viewBox="0 0 16 16" fill="currentColor" class="pointer-events-none col-start-1 row-start-1 size-4 place-self-center text-persimmon-300">
      <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm.75 3.25a.75.75 0 0 0-1.5 0v3a.75.75 0 0 0 .22.53l2 2a.75.75 0 1 0 1.06-1.06L8.75 7.44V4.75Z" />
    </svg>
    <select id="select-icon" name="fruit-icon" class="col-start-2 col-end-4 row-start-1 appearance-none bg-transparent pr-8 py-2 text-body text-rambutan-100 focus:outline-hidden">
${options("Lychee in season", "Persimmon in season", "Durian in season")}
    </select>
    ${chevron("col-start-3", "text-rambutan-400")}
  </span>
</div>
<div class="max-w-xs flex flex-col gap-2">
  <label for="select-error" class="text-label text-rambutan-200">Error</label>
  <span class="inline-grid grid-cols-[1fr_--spacing(8)] rounded-grape bg-lychee-500/5 inset-ring inset-ring-lychee-400/40 focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-lychee-400 transition">
    <select id="select-error" name="fruit-error" class="col-span-full row-start-1 appearance-none bg-transparent px-3 py-2 pr-8 text-body text-rambutan-100 focus:outline-hidden">
${options("Choose a fruit", "Lychee", "Persimmon")}
    </select>
    ${chevron("col-start-2", "text-lychee-300")}
  </span>
  <p class="text-body-sm text-lychee-300">Choose a fruit to continue.</p>
</div>
<div class="max-w-xs flex flex-col gap-2">
  <label for="select-disabled" class="text-label text-rambutan-500">Disabled</label>
  <span class="inline-grid grid-cols-[1fr_--spacing(8)] rounded-grape bg-white/[0.02] inset-ring inset-ring-white/5 opacity-60">
    <select id="select-disabled" name="fruit-disabled" disabled class="col-span-full row-start-1 appearance-none bg-transparent px-3 py-2 pr-8 text-body text-rambutan-500 focus:outline-hidden cursor-not-allowed">
${options("Unavailable")}
    </select>
    ${chevron("col-start-2", "text-rambutan-600")}
  </span>
</div>`;

const BOX =
  "col-start-1 row-start-1 appearance-none rounded-seed border border-white/10 bg-white/5 checked:border-persimmon-500 checked:bg-persimmon-500 indeterminate:border-persimmon-500 indeterminate:bg-persimmon-500 disabled:border-white/5 disabled:bg-white/10 disabled:checked:bg-white/10 forced-colors:appearance-auto";

const checkbox = (id: string, label: string, state: string): string => `<div class="flex items-center gap-2 text-body text-rambutan-200">
  <span class="h-lh items-center inline-flex">
    <span class="group inline-grid size-5 sm:size-4 grid-cols-1">
      <input id="${id}" name="${id}" type="checkbox"${state} class="${BOX}" />
      <svg viewBox="0 0 14 14" fill="none" class="pointer-events-none col-start-1 row-start-1 size-7/8 self-center justify-self-center stroke-longan-950 group-has-disabled:stroke-white/25">
        <path d="M3 8L6 11L11 3.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="group-not-has-checked:opacity-0" />
        <path d="M3 7H11" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="group-not-has-indeterminate:opacity-0" />
      </svg>
    </span>
  </span>
  <label for="${id}">${label}</label>
</div>`;

// `data-indeterminate` is for the page's own script: only script can set a checkbox half checked.
export const checkboxes = [checkbox("cb-1", "Default", ""), checkbox("cb-2", "Checked", " checked"), checkbox("cb-3", "Indeterminate", " data-indeterminate"), checkbox("cb-4", "Disabled", " disabled")].join("\n");

const DOT =
  "col-start-1 row-start-1 appearance-none rounded-orb border border-white/10 bg-white/5 checked:border-persimmon-500 checked:bg-persimmon-500 disabled:border-white/5 disabled:bg-white/10 disabled:checked:bg-white/10 forced-colors:appearance-auto";

const radio = (id: string, label: string, value: string, checked: boolean): string => `<div class="flex items-center gap-2 text-body text-rambutan-200">
  <span class="h-lh items-center inline-flex">
    <span class="group inline-grid size-5 sm:size-4 grid-cols-1">
      <input id="${id}" name="variant" type="radio" value="${value}"${checked ? " checked" : ""} class="${DOT}" />
      <span class="pointer-events-none col-start-1 row-start-1 size-[round(down,40%,1px)] self-center justify-self-center rounded-orb bg-longan-950 group-not-has-checked:opacity-0 group-has-disabled:bg-white/25"></span>
    </span>
  </span>
  <label for="${id}">${label}</label>
</div>`;

export const radios = [radio("r-1", "Left", "left", false), radio("r-2", "Original", "original", true), radio("r-3", "Right", "right", false)].join("\n");

export const toggle = `<div class="group relative inline-flex w-11 sm:w-9 shrink-0 rounded-orb bg-white/5 p-0.5 inset-ring inset-ring-white/10 outline-persimmon-500 outline-offset-2 has-checked:bg-persimmon-500 has-focus-visible:outline-2 transition-colors">
  <span class="aspect-square w-1/2 rounded-orb bg-white ring-1 ring-white/10 transition-transform group-has-checked:translate-x-full"></span>
  <input id="toggle-demo" name="toggle" type="checkbox" aria-label="Enable fruit mode" class="absolute inset-0 size-full appearance-none focus:outline-hidden" />
</div>
<label for="toggle-demo" class="text-body text-rambutan-200">Enable fruit mode</label>`;
