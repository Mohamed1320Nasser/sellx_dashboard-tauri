/**
 * Phones: tables marked `rtable` show each row as a card (styles in index.css). Each cell gets its
 * column's header as `data-label`, so the card reads "label · value". Runs again when the page changes.
 */
function label(root: ParentNode) {
  root.querySelectorAll<HTMLTableElement>('table.rtable').forEach((table) => {
    const heads: string[] = [];
    table.querySelectorAll('thead tr:last-child th').forEach((th) => {
      const span = (th as HTMLTableCellElement).colSpan || 1;
      for (let i = 0; i < span; i++) heads.push((th.textContent || '').trim());
    });
    table.querySelectorAll('tbody tr, tfoot tr').forEach((tr) => {
      let col = 0;
      Array.from((tr as HTMLTableRowElement).cells).forEach((td) => {
        const text = td.colSpan > 1 ? '' : heads[col] ?? '';
        if (td.getAttribute('data-label') !== text) td.setAttribute('data-label', text);
        // short values with a number (amounts, quantities, dates) stay on one line; the label wraps instead
        const value = (td.textContent || '').trim();
        const num = value.length > 0 && value.length <= 20 && /\d/.test(value);
        if (num !== td.hasAttribute('data-num')) td.toggleAttribute('data-num', num);
        col += td.colSpan || 1;
      });
    });
  });
}

/** label now and whenever the content under `root` changes; returns the stop function */
export function watchStackTables(root: HTMLElement): () => void {
  let queued = false;
  const run = () => {
    queued = false;
    label(root);
  };
  run();
  const obs = new MutationObserver(() => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(run);
    }
  });
  obs.observe(root, { childList: true, subtree: true, characterData: true });
  return () => obs.disconnect();
}
