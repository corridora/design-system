<script lang="ts">
let {
  label,
  value,
  onchange,
}: {
  label: string;
  value: string;
  onchange: (date: string) => void;
} = $props();

let input = $state<HTMLInputElement>();
let button = $state<HTMLButtonElement>();
let fallback = $state(false);

function openCalendar() {
  if (!input) return;
  try {
    if (typeof input.showPicker === "function") {
      input.showPicker();
      return;
    }
  } catch {
    /* Expose the native date field if the browser cannot open its picker. */
  }
  fallback = !fallback;
  if (fallback) queueMicrotask(() => input?.focus());
}

function selectDate(event: Event) {
  const date = (event.currentTarget as HTMLInputElement).value;
  if (!date) return;
  onchange(date);
  fallback = false;
  button?.focus();
}
</script>

<div class="calendar-select">
  <button
    bind:this={button}
    type="button"
    class="btn-secondary btn-sm"
    aria-label={label}
    title={label}
    aria-haspopup="dialog"
    onclick={openCalendar}
  >
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18m-12 4h3m3 0h3m-9 4h3m3 0h3" />
    </svg>
  </button>
  <input
    bind:this={input}
    type="date"
    {value}
    aria-label={`${label} date`}
    tabindex={fallback ? 0 : -1}
    class:fallback
    onchange={selectDate}
    onkeydown={(event) => {
      if (event.key === "Escape" && fallback) {
        event.stopPropagation();
        fallback = false;
        button?.focus();
      }
    }}
  >
</div>

<style>
  .calendar-select {
    position: relative;
    flex-shrink: 0;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.4rem;
  }
  svg {
    width: 1rem;
    height: 1rem;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    pointer-events: none;
  }
  input.fallback {
    inset: auto 0 auto auto;
    top: calc(100% + 0.25rem);
    width: 12rem;
    opacity: 1;
    pointer-events: auto;
    z-index: 1;
    background: var(--surface);
    box-shadow: var(--shadow);
  }
</style>
