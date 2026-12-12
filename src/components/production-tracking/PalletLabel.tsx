import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import mobiusLogo from '../../assets/mobius-logo-text.svg';
import { PalletLabelData } from '../../types';

export const TRACKING_PATH = '/supplier-tracking';

/** Marbete_Pallet_Mobius.pdf: A4 portrait, one label per page; 1mm short of the sheet so it never spills a blank page. */
export const LABEL_WIDTH_MM = 210;
export const LABEL_HEIGHT_MM = 296;

/** What the modal edits before printing; only the four palletizing numbers, cajas por pallet and the notes are printed. */
export type PalletLabelFields = {
  boxesPerPackage: string;
  packagesPerPallet: string;
  packagesPerLevel: string;
  levelsPerPallet: string;
  boxesPerPallet: string;
  totalQuantity: string;
  notes: string;
};

export type PalletLabelProps = {
  data: PalletLabelData;
  fields: PalletLabelFields;
  pallet: number;
  palletCount: number;
  quantity: number;
};

const VALUE_FONT = '"Barlow Semi Condensed", "Arial Narrow", Arial, sans-serif';
const CAPTION_FONT = 'Inter, Arial, Helvetica, sans-serif';

/** Screen and print share these rules so the preview is the printed label. Every length is in mm. */
export const palletLabelCss = `
.pallet-label { box-sizing: border-box; position: relative; width: ${LABEL_WIDTH_MM}mm; height: ${LABEL_HEIGHT_MM}mm; padding: 9mm; display: flex; flex-direction: column; overflow: hidden; break-inside: avoid; page-break-inside: avoid; font-family: ${CAPTION_FONT}; color: #2b2b2b; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.pallet-label * { box-sizing: border-box; }
.pallet-label__box { display: grid; border: 0.6mm solid #000; border-radius: 2.5mm; overflow: hidden; }
.pallet-label__box--top { height: 51mm; margin-bottom: 6mm; }
.pallet-label__box--main { height: 182mm; }
.pallet-label__row { display: grid; grid-template-columns: 1fr 1fr; min-height: 0; }
.pallet-label__row--wide { grid-template-columns: 1fr; }
.pallet-label__row + .pallet-label__row { border-top: 0.5mm solid #000; }
.pallet-label__cell { display: flex; flex-direction: column; min-width: 0; min-height: 0; padding: 3mm 3mm 0.5mm; overflow: hidden; }
.pallet-label__cell + .pallet-label__cell { border-left: 0.5mm solid #000; }
.pallet-label__caption { flex: none; font-family: ${CAPTION_FONT}; font-size: 8.5pt; font-weight: 700; line-height: 1; letter-spacing: 0.12em; text-transform: uppercase; color: #000; }
.pallet-label__value { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.pallet-label__fit { position: relative; top: -1mm; font-family: ${VALUE_FONT}; font-weight: 700; line-height: 1.05; color: #2b2b2b; -webkit-text-stroke: 0.35mm #000; text-align: center; }
.pallet-label__box--top .pallet-label__fit { top: -2.5mm; }
.pallet-label__fit--left { top: 0; text-align: left; -webkit-text-stroke: 0; }
.pallet-label__fit span { display: block; white-space: nowrap; }
.pallet-label__footer { display: grid; grid-template-columns: 25mm minmax(0, 1fr) 25mm; column-gap: 4mm; height: 35mm; margin-top: 5mm; }
.pallet-label__brand { display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
.pallet-label__logo { display: block; width: 25mm; }
.pallet-label__qr { display: block; width: 25mm; height: 25mm; }
.pallet-label__url { font-family: ${CAPTION_FONT}; font-size: 6.5pt; font-weight: 700; line-height: 1; color: #000; }
.pallet-label__notes { padding: 3mm 4mm 1.5mm; display: flex; flex-direction: column; }
.pallet-label__notes .pallet-label__value { align-items: flex-start; justify-content: flex-start; padding-top: 1mm; }
`;

const PT_PER_MM = 72 / 25.4;
const LINE_HEIGHT = 1.05;
// Canvas measures the glyphs without the stroke and the browser lays out slightly differently.
const WIDTH_SAFETY = 0.99;
const MIN_RATIO = 0.45;
const FLOOR_PT = 6;

const BOX_INNER_MM = LABEL_WIDTH_MM - 2 * 9 - 2 * 0.6;
const RULE_MM = 0.5;
// The value keeps 5mm each side of its cell; caption + padding take 6mm on top.
const WIDE_FIT_MM = BOX_INNER_MM - 10;
const HALF_FIT_MM = (BOX_INNER_MM - RULE_MM) / 2 - 10;
const FIT_CHROME_MM = 6.5;
const NOTES_FIT_MM = { width: LABEL_WIDTH_MM - 2 * 9 - 2 * 25 - 2 * 4 - 1.2 - 8, height: 35 - 1.2 - 4.5 - 3.5 - 1 };

const FONT_SAMPLE = 'AÁBCDEÉFGHIÍJKLMNÑOÓPQRSTUÚÜVWXYZaábcdeéfghiíjklmnñoópqrstuúüvwxyz0123456789.,/\\-·✓';

const widthCache = new Map<string, number>();
let measureContext: CanvasRenderingContext2D | null | undefined;

/** Width of `text` at a font size of 1: it scales linearly, so one measurement serves every size. */
const unitWidth = (text: string): number => {
  const cached = widthCache.get(text);
  if (cached !== undefined) return cached;
  if (measureContext === undefined) measureContext = document.createElement('canvas').getContext('2d');
  let width: number;
  if (measureContext) {
    measureContext.font = `700 100px ${VALUE_FONT}`;
    width = measureContext.measureText(text).width / 100;
  } else {
    width = text.length * 0.5;
  }
  widthCache.set(text, width);
  return width;
};

/** Both label faces loaded, so canvas measurement and the printed glyphs agree; resolves even if a face fails. */
export const loadLabelFonts = (): Promise<void> => {
  if (!document.fonts?.load) return Promise.resolve();
  return Promise.all([
    document.fonts.load(`700 1em "Barlow Semi Condensed"`, FONT_SAMPLE),
    document.fonts.load(`700 1em Inter`, FONT_SAMPLE),
  ]).then(
    () => widthCache.clear(),
    () => widthCache.clear(),
  );
};

/** Re-renders the label once its fonts arrive (the preview can paint before they do). */
const useLabelFonts = () => {
  const [, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    loadLabelFonts().then(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, []);
};

type Fit = { lines: string[]; sizePt: number };

/**
 * One line shrunk down to MIN_RATIO of the base size, then wrapped (up to `maxLines`) at the largest
 * size that fits; a word wider than the cell is shrunk until it fits. Never exceeds the given box.
 */
const fitText = (text: string, widthMm: number, heightMm: number, basePt: number, maxLines: number): Fit => {
  const maxWidth = widthMm * PT_PER_MM * WIDTH_SAFETY;
  const maxHeight = heightMm * PT_PER_MM;
  const paragraphs = text.split(/\r?\n/);

  if (paragraphs.length === 1) {
    const oneLine = Math.min(basePt, maxWidth / unitWidth(text), maxHeight / LINE_HEIGHT);
    if (oneLine >= basePt * MIN_RATIO) return { lines: [text], sizePt: oneLine };
  }

  const wrap = (size: number): string[] | null => {
    const limit = maxWidth / size;
    const lines: string[] = [];
    for (const paragraph of paragraphs) {
      let line = '';
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const candidate = line ? `${line} ${word}` : word;
        if (unitWidth(candidate) <= limit) {
          line = candidate;
          continue;
        }
        if (unitWidth(word) > limit) return null;
        if (line) lines.push(line);
        line = word;
      }
      lines.push(line);
    }
    return lines;
  };

  for (let size = basePt; size >= FLOOR_PT; size *= 0.97) {
    const lines = wrap(size);
    if (lines && lines.length <= maxLines && lines.length * size * LINE_HEIGHT <= maxHeight) return { lines, sizePt: size };
  }
  const flat = paragraphs.join(' ');
  return { lines: [flat], sizePt: Math.max(1, Math.min(maxWidth / unitWidth(flat), maxHeight / LINE_HEIGHT)) };
};

type FitTextProps = { text: string; widthMm: number; heightMm: number; basePt: number; maxLines?: number; left?: boolean };

const FitText: React.FC<FitTextProps> = ({ text, widthMm, heightMm, basePt, maxLines = 2, left = false }) => {
  if (!text) return null;
  const { lines, sizePt } = fitText(text, widthMm, heightMm, basePt, maxLines);
  return (
    <div className={left ? 'pallet-label__fit pallet-label__fit--left' : 'pallet-label__fit'} style={{ fontSize: `${sizePt}pt` }}>
      {lines.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </div>
  );
};

type Cell = { caption: string; value: string };
type Row = { height: number; basePt: number; cells: Cell[] };

const Rows: React.FC<{ rows: Row[] }> = ({ rows }) => (
  <>
    {rows.map((row) => (
      <div className={row.cells.length === 1 ? 'pallet-label__row pallet-label__row--wide' : 'pallet-label__row'} key={row.cells[0].caption}>
        {row.cells.map((cell) => (
          <div className="pallet-label__cell" key={cell.caption}>
            <span className="pallet-label__caption">{cell.caption}</span>
            <div className="pallet-label__value">
              <FitText
                text={cell.value}
                widthMm={row.cells.length === 1 ? WIDE_FIT_MM : HALF_FIT_MM}
                heightMm={row.height - FIT_CHROME_MM}
                basePt={row.basePt}
              />
            </div>
          </div>
        ))}
      </div>
    ))}
  </>
);

const gridRows = (rows: Row[]): React.CSSProperties => ({ gridTemplateRows: rows.map((row) => `${row.height}fr`).join(' ') });

const PalletLabel: React.FC<PalletLabelProps> = ({ data, fields, pallet, palletCount, quantity }) => {
  const { t, i18n } = useTranslation();
  useLabelFonts();
  const n = (value: number | string) =>
    value === '' ? '' : new Intl.NumberFormat(i18n.language.startsWith('es') ? 'es-AR' : 'en-US', { maximumFractionDigits: 2 }).format(Number(value));

  // The origin the label is printed from, so a label printed on dev opens dev and one printed on prod opens prod.
  const opUrl = `${window.location.origin}${TRACKING_PATH}?op=${data.productionOrder.uuid}`;
  const salesOrder = data.salesOrder
    ? [data.salesOrder.number, data.salesOrder.purchaseOrder].filter(Boolean).join(' / ')
    : '—';
  const route = data.route.map((s) => `${s.name}${s.status === 'done' ? ' ✓' : ''}`).join(' · ');

  const top: Row[] = [
    {
      height: 51,
      basePt: 116,
      cells: [
        { caption: t('productionTracking.label.palletQuantity'), value: n(quantity) },
        { caption: t('productionTracking.label.pallet'), value: t('productionTracking.label.palletOfShort', { pallet, total: palletCount }) },
      ],
    },
  ];
  const main: Row[] = [
    { height: 31, basePt: 48, cells: [{ caption: t('productionTracking.label.customer'), value: data.customer?.name ?? '' }] },
    { height: 27, basePt: 38, cells: [{ caption: t('productionTracking.label.deliveryAddress'), value: data.deliveryAddress ?? '' }] },
    {
      height: 26,
      basePt: 40,
      cells: [
        { caption: t('productionTracking.label.op'), value: data.productionOrder.number },
        { caption: t('productionTracking.label.salesOrder'), value: salesOrder },
      ],
    },
    {
      height: 26,
      basePt: 40,
      cells: [
        { caption: t('productionTracking.label.code'), value: data.product.code },
        { caption: t('productionTracking.label.orderedQuantity'), value: n(data.orderedQuantity) },
      ],
    },
    {
      height: 26,
      basePt: 40,
      cells: [
        { caption: t('productionTracking.label.description'), value: data.product.description ?? '' },
        { caption: t('productionTracking.label.route'), value: route },
      ],
    },
    {
      height: 23,
      basePt: 40,
      cells: [
        { caption: t('productionTracking.label.boxesPerPackage'), value: n(fields.boxesPerPackage) },
        { caption: t('productionTracking.label.packagesPerLevel'), value: n(fields.packagesPerLevel) },
      ],
    },
    {
      height: 23,
      basePt: 40,
      cells: [
        { caption: t('productionTracking.label.levelsPerPallet'), value: n(fields.levelsPerPallet) },
        { caption: t('productionTracking.label.boxesPerPallet'), value: n(fields.boxesPerPallet) },
      ],
    },
  ];

  const brand = (
    <div className="pallet-label__brand">
      <img className="pallet-label__logo" src={mobiusLogo} alt="Mobius" />
      <QRCodeSVG value={opUrl} level="M" marginSize={0} className="pallet-label__qr" />
      <span className="pallet-label__url">www.mobius.box</span>
    </div>
  );

  return (
    <section className="pallet-label" data-testid={`pallet-label-${pallet}`}>
      <div className="pallet-label__box pallet-label__box--top" style={gridRows(top)}>
        <Rows rows={top} />
      </div>
      <div className="pallet-label__box pallet-label__box--main" style={gridRows(main)}>
        <Rows rows={main} />
      </div>
      <div className="pallet-label__footer">
        {brand}
        <div className="pallet-label__box pallet-label__notes">
          <span className="pallet-label__caption">{t('productionTracking.label.notes')}</span>
          <div className="pallet-label__value">
            <FitText text={fields.notes} widthMm={NOTES_FIT_MM.width} heightMm={NOTES_FIT_MM.height} basePt={14} maxLines={8} left />
          </div>
        </div>
        {brand}
      </div>
    </section>
  );
};

export default PalletLabel;
