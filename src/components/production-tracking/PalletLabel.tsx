import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import mobiusLogo from '../../assets/mobius-logo-text.svg';
import { PalletLabelData } from '../../types';

export const TRACKING_PATH = '/supplier-tracking';

/** The six fields the user may edit before printing; never saved (D-28). */
export type PalletLabelFields = {
  boxesPerPackage: string;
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
  printedAt: string;
  userName: string;
};

/**
 * Screen and print share these rules so the preview is the printed label. Sized like the reel label:
 * 186mm × 240mm inside a 260mm block, which fits Letter and A4 with a zero page margin.
 */
export const palletLabelCss = `
.pallet-label { position: relative; width: 100%; height: 260mm; overflow: hidden; break-inside: avoid; page-break-inside: avoid; font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; }
.pallet-label__body { box-sizing: border-box; position: absolute; top: 10mm; left: 0; right: 0; margin: 0 auto; width: 186mm; height: 240mm; display: flex; flex-direction: column; }
.pallet-label__body * { box-sizing: border-box; }
.pallet-label__top { display: grid; grid-template-columns: 1fr 38mm; column-gap: 3mm; height: 38mm; margin-bottom: 3mm; }
.pallet-label__headline { border: 0.4mm solid #000; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; }
.pallet-label__pallet { font-size: 40pt; font-weight: 700; line-height: 1; white-space: nowrap; }
.pallet-label__op { font-size: 16pt; margin-top: 2mm; }
.pallet-label__qr { display: block; width: 38mm; height: 38mm; }
.pallet-label__grid { flex: 1; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(0, auto); border-left: 0.4mm solid #000; border-top: 0.4mm solid #000; align-content: start; }
.pallet-label__cell { position: relative; min-height: 15mm; padding: 5mm 2mm 1.5mm; border-right: 0.4mm solid #000; border-bottom: 0.4mm solid #000; overflow: hidden; }
.pallet-label__cell--wide { grid-column: 1 / span 2; }
.pallet-label__cell--big { min-height: 24mm; }
.pallet-label__caption { position: absolute; top: 1mm; left: 1.5mm; font-size: 7.5pt; text-transform: uppercase; }
.pallet-label__value { display: block; font-size: 15pt; font-weight: 700; line-height: 1.15; overflow-wrap: anywhere; }
.pallet-label__cell--big .pallet-label__value { font-size: 30pt; }
.pallet-label__route { font-size: 12pt; font-weight: 700; }
.pallet-label__bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 3mm; height: 10mm; font-size: 10pt; }
.pallet-label__logo { height: 8mm; }
`;

const dateInBuenosAires = (value: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    new Date(value),
  );

const PalletLabel: React.FC<PalletLabelProps> = ({ data, fields, pallet, palletCount, quantity, printedAt, userName }) => {
  const { t, i18n } = useTranslation();
  const n = (value: number | string) =>
    value === '' ? '' : new Intl.NumberFormat(i18n.language.startsWith('es') ? 'es-AR' : 'en-US', { maximumFractionDigits: 2 }).format(Number(value));

  // The origin the label is printed from, so a label printed on dev opens dev and one printed on prod opens prod.
  const opUrl = `${window.location.origin}${TRACKING_PATH}?op=${data.productionOrder.uuid}`;
  const salesOrder = data.salesOrder
    ? [data.salesOrder.number, data.salesOrder.purchaseOrder ? t('productionTracking.label.customerPo', { po: data.salesOrder.purchaseOrder }) : null]
        .filter(Boolean)
        .join(' · ')
    : '';
  const route = data.route.map((s) => `${s.name}${s.status === 'done' ? ' ✓' : ''}`).join('  →  ');

  const cells: { caption: string; value: React.ReactNode; modifier?: string }[] = [
    { caption: t('productionTracking.label.customer'), value: data.customer?.name ?? '', modifier: 'pallet-label__cell--wide' },
    { caption: t('productionTracking.label.deliveryAddress'), value: data.deliveryAddress ?? '', modifier: 'pallet-label__cell--wide' },
    { caption: t('productionTracking.label.op'), value: data.productionOrder.number },
    { caption: t('productionTracking.label.salesOrder'), value: salesOrder },
    { caption: t('productionTracking.label.code'), value: data.product.code },
    { caption: t('productionTracking.label.orderedQuantity'), value: n(data.orderedQuantity) },
    { caption: t('productionTracking.label.description'), value: data.product.description ?? '', modifier: 'pallet-label__cell--wide' },
    {
      caption: t('productionTracking.label.route'),
      value: <span className="pallet-label__route">{route}</span>,
      modifier: 'pallet-label__cell--wide',
    },
    { caption: t('productionTracking.label.boxesPerPackage'), value: n(fields.boxesPerPackage) },
    { caption: t('productionTracking.label.packagesPerLevel'), value: n(fields.packagesPerLevel) },
    { caption: t('productionTracking.label.levelsPerPallet'), value: n(fields.levelsPerPallet) },
    { caption: t('productionTracking.label.boxesPerPallet'), value: n(fields.boxesPerPallet) },
    { caption: t('productionTracking.label.palletQuantity'), value: n(quantity), modifier: 'pallet-label__cell--big' },
    {
      caption: t('productionTracking.label.pallet'),
      value: t('productionTracking.label.palletOf', { pallet, total: palletCount }),
      modifier: 'pallet-label__cell--big',
    },
    { caption: t('productionTracking.label.notes'), value: fields.notes, modifier: 'pallet-label__cell--wide' },
  ];

  return (
    <section className="pallet-label" data-testid={`pallet-label-${pallet}`}>
      <div className="pallet-label__body">
        <div className="pallet-label__top">
          <div className="pallet-label__headline">
            <span className="pallet-label__pallet">{t('productionTracking.label.palletOf', { pallet, total: palletCount })}</span>
            <span className="pallet-label__op">{t('productionTracking.label.opHeadline', { number: data.productionOrder.number })}</span>
          </div>
          <QRCodeSVG value={opUrl} level="M" marginSize={2} className="pallet-label__qr" />
        </div>
        <div className="pallet-label__grid">
          {cells.map((cell) => (
            <div className={`pallet-label__cell ${cell.modifier ?? ''}`} key={cell.caption}>
              <span className="pallet-label__caption">{cell.caption}</span>
              <span className="pallet-label__value">{cell.value}</span>
            </div>
          ))}
        </div>
        <div className="pallet-label__bottom">
          <span>
            {t('productionTracking.label.date')}: <strong>{dateInBuenosAires(printedAt)}</strong>
          </span>
          <span>
            {t('productionTracking.label.user')}: <strong>{userName}</strong>
          </span>
          <img className="pallet-label__logo" src={mobiusLogo} alt="Mobius" />
        </div>
      </div>
    </section>
  );
};

export default PalletLabel;
