/** Keep a detail cell aligned with the nearest table's visible header columns. */
export function fullWidthCell(node: HTMLTableCellElement) {
  const header = node.closest("table")?.tHead;
  if (!header) return;

  function sync() {
    const cells = header?.rows[0]?.cells;
    if (!cells) return;
    const columns = Array.from(cells).reduce(
      (total, cell) => total + (getComputedStyle(cell).display === "none" ? 0 : cell.colSpan),
      0,
    );
    if (columns > 0 && node.colSpan !== columns) node.colSpan = columns;
  }

  const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
  function observeHeader() {
    resizeObserver?.disconnect();
    if (!header) return;
    resizeObserver?.observe(header);
    for (const cell of Array.from(header.rows[0]?.cells ?? [])) resizeObserver?.observe(cell);
  }

  sync();
  observeHeader();
  const mutationObserver = new MutationObserver(() => {
    observeHeader();
    sync();
  });
  mutationObserver.observe(header, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style", "hidden", "colspan"],
  });
  window.addEventListener("resize", sync);

  return {
    destroy() {
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("resize", sync);
    },
  };
}
