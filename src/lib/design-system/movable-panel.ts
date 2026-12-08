let nextLayer = 0;

/** Move a nonmodal panel by its header, keeping its original layout slot occupied. */
export function movablePanel(node: HTMLElement, options: { onmove?: () => void; fullscreenBelow?: number } = {}) {
  let placeholder: HTMLDivElement | undefined;
  let preferredWidth = 0;
  let drag: { pointerId: number; x: number; y: number; left: number; top: number; handle: HTMLElement } | undefined;
  let moved = false;
  const gutter = 8;
  const fullscreen = options.fullscreenBelow === undefined ? undefined
    : window.matchMedia(`(max-width: ${options.fullscreenBelow}px)`);
  let position: { left: number; top: number } | undefined;

  function raise() { node.style.zIndex = String(++nextLayer); }

  function place(left: number, top: number) {
    node.style.width = `${Math.min(preferredWidth, Math.max(0, window.innerWidth - gutter * 2))}px`;
    const bounds = node.getBoundingClientRect();
    position = {
      left: Math.max(gutter, Math.min(left, window.innerWidth - bounds.width - gutter)),
      top: Math.max(gutter, Math.min(top, window.innerHeight - bounds.height - gutter)),
    };
    node.style.left = `${position.left}px`;
    node.style.top = `${position.top}px`;
  }

  function float() {
    if (placeholder) return;
    const bounds = node.getBoundingClientRect();
    const computed = getComputedStyle(node);
    preferredWidth = bounds.width;
    placeholder = document.createElement('div');
    placeholder.setAttribute('aria-hidden', 'true');
    Object.assign(placeholder.style, {
      flex: computed.flex, width: `${bounds.width}px`, height: `${bounds.height}px`,
      minWidth: computed.minWidth, maxWidth: computed.maxWidth, boxSizing: computed.boxSizing,
      margin: computed.margin, visibility: 'hidden', pointerEvents: 'none',
    });
    node.before(placeholder);
    node.style.position = 'fixed';
    node.style.margin = '0';
    node.dataset.panelFloating = '';
    place(bounds.left, bounds.top);
  }

  function start(event: PointerEvent) {
    if (fullscreen?.matches || event.button !== 0 || !event.isPrimary || !(event.target instanceof Element)) return;
    const handle = event.target.closest<HTMLElement>('[data-panel-drag-handle]');
    if (!handle || !node.contains(handle) || event.target.closest('[role="tooltip"]')) return;
    const button = event.target.closest('button');
    if (button && !button.hasAttribute('data-panel-move')) return;
    event.preventDefault();
    raise();
    float();
    const bounds = node.getBoundingClientRect();
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: bounds.left, top: bounds.top, handle };
    moved = false;
    handle.setPointerCapture(event.pointerId);
    node.dataset.dragging = '';
  }

  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault();
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    options.onmove?.();
    place(drag.left + dx, drag.top + dy);
  }

  function stop(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const handle = drag.handle;
    drag = undefined;
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    if (event.type !== 'pointerup') moved = false;
    delete node.dataset.dragging;
  }

  function click(event: MouseEvent) {
    if (!moved) return;
    moved = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function keydown(event: KeyboardEvent) {
    if (fullscreen?.matches || !(event.target instanceof Element) || !event.target.closest('[data-panel-move]') || event.altKey || event.ctrlKey || event.metaKey) return;
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    raise();
    float();
    options.onmove?.();
    const bounds = node.getBoundingClientRect();
    const step = event.shiftKey ? 50 : 10;
    place(bounds.left + direction[0] * step, bounds.top + direction[1] * step);
  }

  function fit() {
    if (!placeholder) return;
    if (fullscreen?.matches) {
      if (drag) {
        const { handle, pointerId } = drag;
        drag = undefined;
        if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
        delete node.dataset.dragging;
        moved = false;
      }
      // Let the component's full-screen CSS take over without losing its desktop position.
      for (const property of ['position', 'margin', 'width', 'left', 'top']) node.style.removeProperty(property);
      return;
    }
    const bounds = node.getBoundingClientRect();
    node.style.position = 'fixed';
    node.style.margin = '0';
    place(position?.left ?? bounds.left, position?.top ?? bounds.top);
  }

  const observer = new ResizeObserver(fit);
  observer.observe(node);
  node.addEventListener('pointerdown', raise);
  node.addEventListener('focusin', raise);
  node.addEventListener('pointerdown', start);
  node.addEventListener('pointermove', move);
  node.addEventListener('pointerup', stop);
  node.addEventListener('pointercancel', stop);
  node.addEventListener('lostpointercapture', stop);
  node.addEventListener('click', click, true);
  node.addEventListener('keydown', keydown);
  window.addEventListener('resize', fit);
  fullscreen?.addEventListener('change', fit);
  return { destroy() {
    if (drag?.handle.hasPointerCapture(drag.pointerId)) drag.handle.releasePointerCapture(drag.pointerId);
    observer.disconnect();
    placeholder?.remove();
    node.removeEventListener('pointerdown', raise);
    node.removeEventListener('focusin', raise);
    node.removeEventListener('pointerdown', start);
    node.removeEventListener('pointermove', move);
    node.removeEventListener('pointerup', stop);
    node.removeEventListener('pointercancel', stop);
    node.removeEventListener('lostpointercapture', stop);
    node.removeEventListener('click', click, true);
    node.removeEventListener('keydown', keydown);
    window.removeEventListener('resize', fit);
    fullscreen?.removeEventListener('change', fit);
  } };
}
