import { useCallback } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import PalletLabel, { loadLabelFonts, palletLabelCss, PalletLabelProps } from './PalletLabel';

/* Same approach as useReelLabelPrint: zero page margin so the browser prints no header/footer,
   one A4 .pallet-label per page. */
const printCss = `
@page { size: A4 portrait; margin: 0; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; height: auto !important; min-height: 0 !important; background: #fff !important; }
  body::before, body::after { display: none !important; }
  body > *:not(#pallet-label-print-portal) { display: none !important; }
  #pallet-label-print-portal { display: block !important; margin: 0; padding: 0; }
  .pallet-label + .pallet-label { break-before: page; page-break-before: always; }
  ${palletLabelCss}
}
@media screen { #pallet-label-print-portal { display: none; } }
`;

/** One page per label: the caller expands pallets × copies. */
export const usePalletLabelPrint = () =>
  useCallback(async (labels: PalletLabelProps[]) => {
    if (!labels.length) return;
    // The label measures its text with the real glyphs, so the fonts must be in before it renders; the portal is
    // display:none on screen, which means nothing else would ever ask the browser to fetch them.
    await loadLabelFonts();
    const portal = document.createElement('div');
    portal.id = 'pallet-label-print-portal';
    const style = document.createElement('style');
    style.textContent = printCss;
    document.head.appendChild(style);
    document.body.appendChild(portal);
    const root = createRoot(portal);
    // flushSync commits the labels (QR codes included, they render synchronously) before print() snapshots the page.
    flushSync(() =>
      root.render(
        <>
          {labels.map((label, index) => (
            <PalletLabel key={index} {...label} />
          ))}
        </>,
      ),
    );

    const cleanup = () => {
      window.removeEventListener('afterprint', cleanup);
      root.unmount();
      portal.remove();
      style.remove();
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    // The logo is an <img>; print() before it loads would leave its box empty on the first print of a session.
    const loaded = (img: HTMLImageElement) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          });
    Promise.all(Array.from(portal.querySelectorAll('img'), loaded)).then(() =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.print())),
    );
  }, []);
