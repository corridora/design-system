import { vi } from 'vitest';

// jsdom does not perform layout. Plot sizing and floating controls need these
// browser APIs; behavior tests below assert state and accessible controls.
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
});
vi.stubGlobal('matchMedia', () => ({ matches:false, addEventListener() {}, removeEventListener() {} }));
// Make native popover contents available to accessible DOM queries in jsdom.
if (!HTMLElement.prototype.showPopover) {
  HTMLElement.prototype.showPopover = function () { this.style.display='block'; };
  HTMLElement.prototype.hidePopover = function () { this.style.display='none'; };
}
// Native dialog presentation is provided by the browser in production.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.open=true; };
  HTMLDialogElement.prototype.close = function () { this.open=false; this.dispatchEvent(new Event('close')); };
}
