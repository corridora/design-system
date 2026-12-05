export interface DialogOptions {
  modal: boolean;
  onclose: () => void;
  trigger?: HTMLElement;
  focusPanel?: boolean;
}

const stack: HTMLElement[] = [];
const inertOwners = new Map<HTMLElement, { count: number; previous: boolean }>();
let scrollOwners = 0;
let previousOverflow = "";

export function focusableElements(panel: HTMLElement): HTMLElement[] {
  return Array.from(
    panel.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]',
    ),
  ).filter((element) => {
    if (element.tabIndex < 0 || element.matches(':disabled, input[type="hidden"]')) return false;
    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor);
      if (
        ancestor.hidden ||
        ancestor.inert ||
        style.display === "none" ||
        style.visibility === "hidden"
      )
        return false;
      if (
        ancestor instanceof HTMLDetailsElement &&
        !ancestor.open &&
        !ancestor.querySelector(":scope > summary")?.contains(element)
      )
        return false;
    }
    return true;
  });
}

/** Owns focus, modality and cleanup for one open dialog. Reference counts keep
 * nested modals from unlocking backgrounds or scrolling before their owner. */
export function dialogLifecycle(panel: HTMLElement, options: DialogOptions): () => void {
  const previouslyFocused = document.activeElement;
  const owned: HTMLElement[] = [];
  let disposed = false;
  stack.push(panel);
  if (options.modal) {
    let branch: HTMLElement = panel;
    while (branch.parentElement) {
      const parent = branch.parentElement;
      for (const sibling of parent.children) {
        if (
          sibling === branch ||
          !(sibling instanceof HTMLElement) ||
          sibling.hasAttribute("data-dialog-backdrop")
        )
          continue;
        const state = inertOwners.get(sibling) ?? { count: 0, previous: Boolean(sibling.inert) };
        state.count++;
        inertOwners.set(sibling, state);
        sibling.inert = true;
        owned.push(sibling);
      }
      if (parent === document.body) break;
      branch = parent;
    }
    if (scrollOwners++ === 0) previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }

  const top = () => stack.at(-1) === panel;
  const enter = () => {
    const elements = focusableElements(panel);
    const input = elements.find((element) => element.matches("input, select, textarea"));
    (options.focusPanel ? panel : (input ?? elements[0] ?? panel)).focus();
  };
  queueMicrotask(() => {
    if (!disposed && top()) enter();
  });
  const keydown = (event: KeyboardEvent) => {
    if (!top()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      options.onclose();
    } else if (options.modal && event.key === "Tab") {
      const elements = focusableElements(panel);
      const first = elements[0];
      const last = elements.at(-1);
      if (!first || !last) {
        event.preventDefault();
        panel.focus();
      } else if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === panel)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !panel.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    }
  };
  const focusin = (event: FocusEvent) => {
    if (options.modal && top() && event.target instanceof Node && !panel.contains(event.target))
      enter();
  };
  window.addEventListener("keydown", keydown);
  document.addEventListener("focusin", focusin);

  return () => {
    disposed = true;
    const wasTop = top();
    const index = stack.indexOf(panel);
    if (index >= 0) stack.splice(index, 1);
    window.removeEventListener("keydown", keydown);
    document.removeEventListener("focusin", focusin);
    for (const element of owned) {
      const state = inertOwners.get(element)!;
      if (--state.count === 0) {
        element.inert = state.previous;
        inertOwners.delete(element);
      }
    }
    if (options.modal && --scrollOwners === 0) document.body.style.overflow = previousOverflow;
    queueMicrotask(() => {
      const destination = options.trigger?.isConnected
        ? options.trigger
        : previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected
          ? previouslyFocused
          : undefined;
      if (wasTop && destination && (!stack.length || stack.at(-1)!.contains(destination)))
        destination.focus();
    });
  };
}

export function nonmodalPanelLifecycle(
  panel: HTMLElement,
  options: {
    root: HTMLElement;
    onclose: () => void;
    trigger?: HTMLElement;
  },
): () => void {
  const close = dialogLifecycle(panel, { ...options, modal: false });
  const outside = (event: PointerEvent) => {
    if (
      stack.at(-1) === panel &&
      event.target instanceof Node &&
      !options.root.contains(event.target)
    )
      options.onclose();
  };
  document.addEventListener("pointerdown", outside);
  return () => {
    document.removeEventListener("pointerdown", outside);
    close();
  };
}
