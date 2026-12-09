import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Printer } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Skeleton } from '../ui/Skeleton';
import { ErrorMessage } from '../ui/ErrorMessage';
import { EntityAutocomplete, FilterOption } from '../ui/filters';
import PalletLabel, { palletLabelCss, PalletLabelFields, PalletLabelProps } from './PalletLabel';
import { usePalletLabelPrint } from './usePalletLabelPrint';
import { palletizationsApi, productionOrdersApi } from '../../services/api';
import { useAuthUser } from '../../contexts/AuthContext';
import { useElementWidth } from '../../hooks/useElementWidth';
import { Palletization, PalletLabelData } from '../../types';
import { logger } from '../../utils/logger';
import { trackingErrorMessage, userDisplayName } from './trackingFormat';

interface Props {
  isOpen: boolean;
  order: { uuid: string; number: string } | null;
  onClose: () => void;
}

const EMPTY_FIELDS: PalletLabelFields = {
  boxesPerPackage: '',
  packagesPerLevel: '',
  levelsPerPallet: '',
  boxesPerPallet: '',
  totalQuantity: '',
  notes: '',
};

const str = (value: number | null | undefined): string => (value === null || value === undefined ? '' : String(value));
const positive = (value: string): number => {
  const n = Number(value);
  return value.trim() !== '' && Number.isFinite(n) && n > 0 ? n : 0;
};
// Every page is a DOM node in the print frame; past this the browser stalls while building them.
const MAX_PRINT_PAGES = 300;

const wholeAtLeastOne = (value: string): number => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 ? n : 1;
};

// CSS fixes 1mm at 96/25.4 px, so the real label block (216mm × 260mm) has a known pixel size.
const LABEL_WIDTH_PX = (216 * 96) / 25.4;
const LABEL_HEIGHT_PX = (260 * 96) / 25.4;

const palletizationLabel = (p: Palletization): string => (p.code ? `${p.name} (${p.code})` : p.name);
const palletizationHint = (p: Palletization | undefined): string | null =>
  p?.stackingType?.trim() || p?.observations?.trim() || p?.description?.trim() || null;

/** The real label scaled down to its column's width, never above real size. */
const LabelPreview: React.FC<{ label: PalletLabelProps }> = ({ label }) => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref);
  const scale = width === null ? 1 : Math.min(1, width / LABEL_WIDTH_PX);
  return (
    <div ref={ref} className="w-full">
      <div
        className="overflow-hidden rounded border border-secondary-300 shadow-sm"
        style={{ width: LABEL_WIDTH_PX * scale, height: LABEL_HEIGHT_PX * scale }}
      >
        <div style={{ width: '216mm', transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <PalletLabel {...label} />
        </div>
      </div>
    </div>
  );
};

/**
 * Marbete: one label per pallet, N = ceil(total / cajas por pallet), the last pallet carries the
 * remainder, `copies` pages per pallet, printable by range (I-14). The edited fields are print-only.
 */
const PalletLabelModal: React.FC<Props> = ({ isOpen, order, onClose }) => {
  const { t } = useTranslation();
  const user = useAuthUser();
  const print = usePalletLabelPrint();
  const [data, setData] = useState<PalletLabelData | null>(null);
  const [fields, setFields] = useState<PalletLabelFields>(EMPTY_FIELDS);
  const [additionalPackages, setAdditionalPackages] = useState(0);
  const [from, setFrom] = useState('1');
  const [to, setTo] = useState('1');
  // Once the user types a range it is kept (clamped to 1..N); until then it follows N.
  const rangeEdited = useRef(false);
  const [copies, setCopies] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [palletization, setPalletization] = useState<FilterOption | undefined>();
  const [knownPalletizations, setKnownPalletizations] = useState<Record<string, Palletization>>({});

  const remember = useCallback(
    (list: Palletization[]) =>
      setKnownPalletizations((prev) => ({ ...prev, ...Object.fromEntries(list.map((p) => [p.uuid, p])) })),
    [],
  );

  const loadPalletizations = useCallback(
    async (search: string): Promise<FilterOption[]> => {
      const page = await palletizationsApi.getPalletizations({ search, limit: 20 });
      remember(page.data);
      return page.data.map((p) => ({ value: p.uuid, label: palletizationLabel(p) }));
    },
    [remember],
  );

  useEffect(() => {
    if (!isOpen || !order) return;
    setData(null);
    setError(null);
    setPalletization(undefined);
    productionOrdersApi
      .getLabel(order.uuid)
      .then((d) => {
        const p = d.palletization;
        if (p) {
          setPalletization({ value: p.uuid, label: p.name });
          palletizationsApi
            .getPalletization(p.uuid)
            .then((full) => remember([full]))
            .catch((err) => logger.error('Error loading the palletization hint:', err));
        }
        const total = d.finishedQuantity ?? d.orderedQuantity;
        const perPallet = p && p.boxesPerPallet > 0 ? p.boxesPerPallet : 0;
        setData(d);
        setAdditionalPackages(p?.additionalPackages ?? 0);
        setFields({
          boxesPerPackage: p?.boxesPerPackage ? str(p.boxesPerPackage) : '',
          packagesPerLevel: p?.packagesPerLevel ? str(p.packagesPerLevel) : '',
          levelsPerPallet: p?.levelsPerPallet ? str(p.levelsPerPallet) : '',
          boxesPerPallet: perPallet ? str(perPallet) : '',
          totalQuantity: str(total),
          notes: d.labelText ?? '',
        });
        rangeEdited.current = false;
        setFrom('1');
        setTo(String(perPallet > 0 && total > 0 ? Math.ceil(total / perPallet) : 1));
        setCopies(String(Math.max(1, d.labelsPerPallet)));
      })
      .catch((err) => {
        logger.error('Error loading the label data:', err);
        setError(trackingErrorMessage(t, err, 'productionTracking.loadFailed'));
      });
  }, [isOpen, order, t, remember]);

  const total = positive(fields.totalQuantity);
  const perPallet = positive(fields.boxesPerPallet);
  // Without cajas por pallet the whole quantity goes on one pallet.
  const palletCount = total > 0 ? (perPallet > 0 ? Math.ceil(total / perPallet) : 1) : 0;
  const rangeFrom = Math.min(wholeAtLeastOne(from), Math.max(palletCount, 1));
  const rangeTo = Math.max(rangeFrom, Math.min(wholeAtLeastOne(to), Math.max(palletCount, 1)));
  const copyCount = wholeAtLeastOne(copies);
  const pageCount = palletCount > 0 ? (rangeTo - rangeFrom + 1) * copyCount : 0;
  const tooManyPages = pageCount > MAX_PRINT_PAGES;

  useEffect(() => {
    if (rangeEdited.current) return;
    setFrom('1');
    setTo(String(Math.max(palletCount, 1)));
  }, [palletCount]);

  const quantityOf = (pallet: number): number => (pallet < palletCount ? perPallet : total - perPallet * (palletCount - 1));

  const labelFor = (pallet: number): PalletLabelProps | null =>
    data
      ? { data, fields, pallet, palletCount, quantity: quantityOf(pallet), printedAt: new Date().toISOString(), userName: userDisplayName(user) }
      : null;

  /** Editing a palletization factor recomputes cajas por pallet; editing cajas por pallet directly overrides it. */
  const setField = (key: keyof PalletLabelFields, value: string) => {
    setFields((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'boxesPerPackage' || key === 'packagesPerLevel' || key === 'levelsPerPallet') {
        const [bpp, ppl, lpp] = [positive(next.boxesPerPackage), positive(next.packagesPerLevel), positive(next.levelsPerPallet)];
        if (bpp && ppl && lpp) next.boxesPerPallet = String(bpp * (ppl * lpp + additionalPackages));
      }
      return next;
    });
  };

  /** Fills the four palletization numbers; clearing the picker keeps whatever is in the fields. */
  const choosePalletization = (option: FilterOption | undefined) => {
    setPalletization(option);
    const p = option ? knownPalletizations[option.value] : undefined;
    if (!p) return;
    const perPallet = p.boxesPerPackage * (p.packagesPerLevel * p.levelsPerPallet + p.additionalPackages);
    setAdditionalPackages(p.additionalPackages);
    setFields((prev) => ({
      ...prev,
      boxesPerPackage: p.boxesPerPackage ? str(p.boxesPerPackage) : '',
      packagesPerLevel: p.packagesPerLevel ? str(p.packagesPerLevel) : '',
      levelsPerPallet: p.levelsPerPallet ? str(p.levelsPerPallet) : '',
      boxesPerPallet: perPallet > 0 ? str(perPallet) : '',
    }));
  };

  const hint = palletization ? palletizationHint(knownPalletizations[palletization.value]) : null;

  const onPrint = () => {
    const labels: PalletLabelProps[] = [];
    for (let pallet = rangeFrom; pallet <= rangeTo; pallet += 1) {
      const label = labelFor(pallet);
      if (!label) return;
      for (let copy = 0; copy < copyCount; copy += 1) labels.push(label);
    }
    print(labels);
  };

  const preview = palletCount > 0 ? labelFor(rangeFrom) : null;

  const numberInput = (key: keyof PalletLabelFields, label: string) => (
    <Input type="number" min={0} label={label} value={fields[key]} onChange={(e) => setField(key, e.target.value)} name={key} data-testid={`label-field-${key}`} />
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('productionTracking.label.title', { number: order?.number ?? '' })} size="full">
      <div className="space-y-4" data-testid="pallet-label-modal">
        <ErrorMessage message={error} />
        {!data && !error && <Skeleton lines={8} />}
        {data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[26rem_minmax(0,1fr)]">
            <div className="space-y-3">
              <div>
                <label className="gd-label" htmlFor="label-palletization">
                  {t('productionTracking.label.palletization')}
                </label>
                <EntityAutocomplete
                  id="label-palletization"
                  data-testid="label-palletization"
                  value={palletization}
                  onChange={choosePalletization}
                  loadOptions={loadPalletizations}
                  placeholder={t('productionTracking.label.palletizationPlaceholder')}
                />
                {hint && (
                  <p className="mt-1 text-xs text-secondary-500" data-testid="label-palletization-hint">
                    {hint}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {numberInput('boxesPerPackage', t('productionTracking.label.boxesPerPackage'))}
                {numberInput('packagesPerLevel', t('productionTracking.label.packagesPerLevel'))}
                {numberInput('levelsPerPallet', t('productionTracking.label.levelsPerPallet'))}
                {numberInput('boxesPerPallet', t('productionTracking.label.boxesPerPallet'))}
                {numberInput('totalQuantity', t('productionTracking.label.totalQuantity'))}
              </div>
              <div>
                <label className="gd-label">{t('productionTracking.label.notes')}</label>
                <textarea
                  className="input-field w-full"
                  rows={2}
                  value={fields.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                  name="notes"
                  data-testid="label-field-notes"
                />
              </div>
              <p className="text-sm font-medium text-secondary-800" data-testid="label-pallet-count">
                {palletCount > 0 ? t('productionTracking.label.palletCount', { count: palletCount }) : t('productionTracking.label.needsTotal')}
              </p>
              {palletCount > 0 && perPallet === 0 && (
                <p className="text-xs text-amber-700" data-testid="label-needs-per-pallet">
                  {t('productionTracking.label.needsPerPallet')}
                </p>
              )}
              <div className="grid grid-cols-3 gap-3">
                <Input
                  type="number"
                  min={1}
                  max={palletCount || 1}
                  label={t('productionTracking.label.rangeFrom')}
                  value={from}
                  onChange={(e) => {
                    rangeEdited.current = true;
                    setFrom(e.target.value);
                  }}
                  disabled={palletCount === 0}
                  name="rangeFrom"
                  data-testid="label-range-from"
                />
                <Input
                  type="number"
                  min={1}
                  max={palletCount || 1}
                  label={t('productionTracking.label.rangeTo')}
                  value={to}
                  onChange={(e) => {
                    rangeEdited.current = true;
                    setTo(e.target.value);
                  }}
                  disabled={palletCount === 0}
                  name="rangeTo"
                  data-testid="label-range-to"
                />
                <Input
                  type="number"
                  min={1}
                  label={t('productionTracking.label.copies')}
                  value={copies}
                  onChange={(e) => setCopies(e.target.value)}
                  name="copies"
                  data-testid="label-copies"
                />
              </div>
              {palletCount > 0 && (
                <p className="text-xs text-secondary-600" data-testid="label-print-summary">
                  {t('productionTracking.label.printSummary', {
                    from: rangeFrom,
                    to: rangeTo,
                    copies: copyCount,
                    pages: pageCount,
                  })}
                </p>
              )}
              {tooManyPages && (
                <p className="text-xs text-red-600" role="alert" data-testid="label-too-many-pages">
                  {t('productionTracking.label.tooManyPages', { max: MAX_PRINT_PAGES })}
                </p>
              )}
            </div>

            <div data-testid="pallet-label-preview">
              <style>{palletLabelCss}</style>
              {preview ? (
                <LabelPreview label={preview} />
              ) : (
                <p className="text-sm text-secondary-500">{t('productionTracking.label.noPreview')}</p>
              )}
            </div>
          </div>
        )}

        <div className="gd-modal-footer flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button onClick={onPrint} disabled={!data || palletCount === 0 || tooManyPages} data-testid="label-print">
            <Printer className="mr-1 h-4 w-4" />
            {t('productionTracking.label.print')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default PalletLabelModal;
