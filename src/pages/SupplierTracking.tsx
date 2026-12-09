import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, History, Lock, PackageCheck, Printer } from 'lucide-react';
import Layout from '../components/layout/Layout';
import ActionButton from '../components/ui/ActionButton';
import Button from '../components/ui/Button';
import ConfirmModal from '../components/ui/ConfirmModal';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { EntityAutocomplete, FilterBar, FilterOption, searchFilter } from '../components/ui/filters';
import { FilterDef } from '../components/ui/filters/types';
import ReceiptModal from '../components/supplier-orders/ReceiptModal';
import RouteStepper from '../components/production-tracking/RouteStepper';
import RegisterStepModal from '../components/production-tracking/RegisterStepModal';
import TrackingHistoryModal from '../components/production-tracking/TrackingHistoryModal';
import PalletLabelModal from '../components/production-tracking/PalletLabelModal';
import {
  currentStepOf,
  formatQuantity,
  isLineDrivenStep,
  trackingErrorMessage,
} from '../components/production-tracking/trackingFormat';
import { useEntityList } from '../hooks/useEntityList';
import { useConfirmModal } from '../hooks/useConfirmModal';
import { usePermissions } from '../hooks/usePermissions';
import { productionOrdersApi, supplierPurchaseOrdersApi } from '../services/api';
import { SupplierTrackingLine, TrackingOrder, TrackingSummary } from '../types';
import { cn } from '../utils/cn';
import { formatBusinessDate } from '../utils/dates';
import { logger } from '../utils/logger';

const CHIP_STORAGE_KEY = 'mobius.tracking.machineType';
const ALL = 'all';
const FINISHED = 'finished';
const HIGHLIGHT_MS = 2000;

const readStoredChip = (): string => {
  try {
    return window.localStorage.getItem(CHIP_STORAGE_KEY) || ALL;
  } catch {
    return ALL;
  }
};

/** "Todas" is every open OP (the sum of the machine options plus the unassigned ones); finished OPs live under "Terminadas". */
const filtersForChip = (chip: string): Record<string, string> => {
  if (chip === FINISHED) return { finished: 'true' };
  if (chip === ALL) return { finished: 'false' };
  return { machineTypeUuid: chip };
};

const fold = (value: string): string => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Seguimiento: production orders with their route snapshot. The current step decides the row action —
 * receipt on the line-driven supplier step, a report on a machine step, the pallet label once finished.
 */
const SupplierTracking: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { has } = usePermissions();
  const confirmModal = useConfirmModal();
  const canWrite = has('supplier-orders.receive');
  const [searchParams, setSearchParams] = useSearchParams();

  const [chip, setChip] = useState<string>(readStoredChip);
  const [summary, setSummary] = useState<TrackingSummary | null>(null);
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [receipt, setReceipt] = useState<{ line: SupplierTrackingLine; order: TrackingOrder } | null>(null);
  const [registering, setRegistering] = useState<TrackingOrder | null>(null);
  const [labelOrder, setLabelOrder] = useState<TrackingOrder | null>(null);
  const [historyUuid, setHistoryUuid] = useState<string | null>(() => searchParams.get('op'));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingHighlight, setPendingHighlight] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const highlightFetchSeen = useRef(false);

  const filterDefs = useMemo<FilterDef[]>(() => [searchFilter(t('productionTracking.searchPlaceholder'))], [t]);
  const fetchOrders = useCallback((params: Record<string, unknown>) => productionOrdersApi.getTracking(params), []);
  const list = useEntityList<TrackingOrder>({
    fetchFn: fetchOrders,
    filterDefs,
    enabled: summary !== null || summaryFailed,
  });

  const [summarySearch, setSummarySearch] = useState('');
  useEffect(() => {
    const handle = setTimeout(() => setSummarySearch(list.search.trim()), 300);
    return () => clearTimeout(handle);
  }, [list.search]);

  const loadSummary = useCallback(async (): Promise<TrackingSummary | null> => {
    try {
      const next = await productionOrdersApi.getTrackingSummary(summarySearch ? { search: summarySearch } : {});
      setSummary(next);
      setSummaryFailed(false);
      return next;
    } catch (err) {
      logger.error('Error loading the tracking summary:', err);
      setSummary(null);
      setSummaryFailed(true);
      return null;
    }
  }, [summarySearch]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  // A remembered machine type with nothing pending is not among the options; show "Todas" but keep the
  // stored choice so it comes back selected once orders reach that machine again.
  const activeChip =
    summary && chip !== ALL && chip !== FINISHED && !summary.byMachineType.some((m) => m.machineType.uuid === chip) ? ALL : chip;

  const { setFilters } = list;
  useEffect(() => {
    setFilters(filtersForChip(activeChip));
  }, [activeChip, setFilters]);

  const selectChip = (next: string) => {
    setChip(next);
    try {
      window.localStorage.setItem(CHIP_STORAGE_KEY, next);
    } catch {
      // Private mode / quota: the choice just isn't remembered.
    }
  };

  const machineOptions = useMemo<FilterOption[]>(
    () => [
      { value: ALL, label: t('productionTracking.chips.all'), count: summary?.open },
      ...(summary?.byMachineType.map((m) => ({ value: m.machineType.uuid, label: m.machineType.name, count: m.count })) ?? []),
      { value: FINISHED, label: t('productionTracking.chips.finished'), count: summary?.finished },
    ],
    [summary, t],
  );
  // "Todas" is the empty field, so typing a search from it never clears a selection mid-word.
  const selectedMachine = activeChip === ALL ? undefined : machineOptions.find((o) => o.value === activeChip);
  const loadMachineOptions = useCallback(
    async (search: string): Promise<FilterOption[]> => {
      // The input still holds the selected label when it reopens; list everything then, not just that one.
      if (selectedMachine && search === selectedMachine.label) return machineOptions;
      const term = fold(search.trim());
      return term ? machineOptions.filter((o) => fold(o.label).includes(term)) : machineOptions;
    },
    [machineOptions, selectedMachine],
  );

  const refreshAll = async (): Promise<TrackingSummary | null> => {
    const [, fresh] = await Promise.all([list.refresh(), loadSummary()]);
    return fresh;
  };

  /**
   * R2-2: an action that finishes or reopens the OP moves it out of the selected filter, so the filter
   * follows it: to Terminadas, or back to the machine of its new current step (Todas when that machine
   * has no count in the refreshed summary).
   */
  const afterOrderAction = async (orderUuid: string, wasFinished: boolean) => {
    const [fresh, detail] = await Promise.all([
      refreshAll(),
      productionOrdersApi.getSteps(orderUuid).catch((err) => {
        logger.error('Error reading the OP after the action:', err);
        return null;
      }),
    ]);
    if (!detail || detail.finished === wasFinished) return;
    let next: string | null = null;
    if (detail.finished && activeChip !== FINISHED) {
      next = FINISHED;
    } else if (!detail.finished && activeChip === FINISHED) {
      const typeUuid = currentStepOf(detail)?.machineType?.uuid;
      next = typeUuid && fresh?.byMachineType.some((m) => m.machineType.uuid === typeUuid) ? typeUuid : ALL;
    }
    if (!next) return;
    selectChip(next);
    setPendingHighlight(orderUuid);
  };

  // The switch refetches the list; the highlight waits for that fetch so it only lands on the new page.
  useEffect(() => {
    if (!pendingHighlight) return;
    if (list.loading) {
      highlightFetchSeen.current = true;
      return;
    }
    if (!highlightFetchSeen.current) return;
    highlightFetchSeen.current = false;
    setPendingHighlight(null);
    if (list.data.some((o) => o.uuid === pendingHighlight)) setHighlighted(pendingHighlight);
  }, [pendingHighlight, list.loading, list.data]);

  useEffect(() => {
    if (!highlighted) return;
    const handle = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(handle);
  }, [highlighted]);

  const closeHistory = () => {
    setHistoryUuid(null);
    if (searchParams.has('op')) {
      const next = new URLSearchParams(searchParams);
      next.delete('op');
      setSearchParams(next, { replace: true });
    }
  };

  const closeShort = (order: TrackingOrder, line: SupplierTrackingLine) => {
    confirmModal.showConfirm({
      title: t('supplierTracking.closeTitle'),
      message: t('supplierTracking.closeConfirm', { number: line.orderNumber, received: line.receivedQuantity, ordered: line.quantity }),
      variant: 'warning',
      onConfirm: async () => {
        try {
          setError(null);
          await supplierPurchaseOrdersApi.closeLine(line.uuid);
          await afterOrderAction(order.uuid, order.finished);
        } catch (err) {
          logger.error('Error closing supplier line:', err);
          setError(trackingErrorMessage(t, err, 'supplierTracking.closeFailed'));
        }
      },
    });
  };

  const q = (value: number | null | undefined) => formatQuantity(value, i18n.language);

  const renderActions = (order: TrackingOrder) => {
    const step = currentStepOf(order);
    const line = order.supplierLine;
    const actions: React.ReactNode[] = [];
    let hint: string | null = null;

    // A late receipt is accepted while the route is open (A1-2), whichever step is current — also on
    // routeless OPs and when step 1 was skipped; only the finished route refuses it.
    const receivable = canWrite && !order.finished && line !== null && line.status !== 'completed';
    if (receivable && line) {
      actions.push(
        <ActionButton key="receipt" label={t('supplierTracking.registerReceipt')} onClick={() => setReceipt({ line, order })} data-testid={`register-receipt-${order.uuid}`}>
          <PackageCheck className="h-4 w-4" />
        </ActionButton>,
      );
      if (line.status === 'partial') {
        actions.push(
          <ActionButton key="close" label={t('supplierTracking.closeShort')} onClick={() => closeShort(order, line)} data-testid={`close-line-${order.uuid}`}>
            <Lock className="h-4 w-4" />
          </ActionButton>,
        );
      }
    }

    if (order.finished) {
      actions.push(
        <ActionButton key="label" label={t('productionTracking.printLabel')} onClick={() => setLabelOrder(order)} data-testid={`print-label-${order.uuid}`}>
          <Printer className="h-4 w-4" />
        </ActionButton>,
      );
    } else if (step?.isSupplier) {
      if (!isLineDrivenStep(step)) hint = t('productionTracking.hint.supplierSkipOnly');
      else if (!line) hint = t('productionTracking.hint.noPurchaseOrder');
    } else if (step && canWrite) {
      actions.push(
        <ActionButton key="register" label={t('productionTracking.registerAt', { step: step.name })} onClick={() => setRegistering(order)} data-testid={`register-step-${order.uuid}`}>
          <ClipboardCheck className="h-4 w-4" />
        </ActionButton>,
      );
    } else if (!step && !receivable) {
      hint = t('productionTracking.hint.unassigned');
    }

    actions.push(
      <ActionButton key="history" label={t('productionTracking.history.open')} onClick={() => setHistoryUuid(order.uuid)} data-testid={`history-${order.uuid}`}>
        <History className="h-4 w-4" />
      </ActionButton>,
    );

    return (
      <div className="flex flex-col items-start gap-1">
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
        {hint && <span className="text-xs text-secondary-500">{hint}</span>}
      </div>
    );
  };

  const columns = [
    {
      key: 'number',
      header: t('productionTracking.columns.op'),
      sortable: true,
      hideable: false,
      card: 'title' as const,
      render: (_: unknown, o: TrackingOrder) => (
        <span
          data-highlighted={o.uuid === highlighted ? 'true' : undefined}
          className={cn('rounded text-sm font-medium text-secondary-900 transition-colors', o.uuid === highlighted && 'bg-amber-100')}
        >
          {o.number}
        </span>
      ),
    },
    {
      key: 'productCode',
      header: t('productionTracking.columns.product'),
      sortable: true,
      render: (_: unknown, o: TrackingOrder) => (
        <span className="text-sm text-secondary-700">
          {o.product.code}
          {o.product.description && <span className="block text-xs text-secondary-500">{o.product.description}</span>}
        </span>
      ),
    },
    {
      key: 'customerName',
      header: t('productionTracking.columns.customer'),
      sortable: true,
      render: (_: unknown, o: TrackingOrder) => <span className="text-sm text-secondary-700">{o.customer?.name ?? '-'}</span>,
    },
    {
      key: 'quantity',
      header: t('productionTracking.columns.quantity'),
      render: (_: unknown, o: TrackingOrder) => (
        <span className="text-sm text-secondary-700">{t('productionTracking.boxes', { quantity: q(o.quantity) })}</span>
      ),
    },
    {
      key: 'deliveryDate',
      header: t('productionTracking.columns.deliveryDate'),
      sortable: true,
      render: (_: unknown, o: TrackingOrder) => <span className="text-sm text-secondary-500">{formatBusinessDate(o.deliveryDate)}</span>,
    },
    {
      key: 'route',
      header: t('productionTracking.columns.route'),
      hideable: false,
      render: (_: unknown, o: TrackingOrder) => (
        <div className="overflow-x-auto">
          <RouteStepper steps={o.steps} currentStepUuid={o.currentStepUuid} testId={`route-${o.uuid}`} />
          {o.finished && (
            <span className="mt-1 inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
              {t('productionTracking.finishedBadge')}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('productionTracking.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (_: unknown, o: TrackingOrder) => renderActions(o),
    },
  ];

  return (
    <Layout>
      <div className="space-y-6" data-testid="supplier-tracking">
        <div>
          <h1 className="gd-page-title">{t('supplierTracking.title')}</h1>
          <p className="text-secondary-600">{t('productionTracking.subtitle')}</p>
        </div>

        <ErrorMessage message={error || list.error} />
        {notice && (
          <p className="text-sm text-green-700" data-testid="supplier-tracking-notice">
            {notice}
          </p>
        )}

        <div className="space-y-3 rounded-lg border border-secondary-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-3" data-testid="tracking-chips">
            <div className="w-full sm:w-72">
              <label className="gd-label" htmlFor="tracking-machine-filter">
                {t('productionTracking.chips.machine')}
              </label>
              <EntityAutocomplete
                id="tracking-machine-filter"
                data-testid="tracking-machine-filter"
                value={selectedMachine}
                onChange={(option) => selectChip(option?.value ?? ALL)}
                loadOptions={loadMachineOptions}
                placeholder={t('productionTracking.chips.all')}
                keepValueWhileTyping
              />
            </div>
            {summary && summary.unassigned > 0 && (
              <span
                className="pb-2.5 text-sm text-secondary-500"
                title={t('productionTracking.chips.unassignedHint')}
                data-testid="tracking-chip-unassigned"
              >
                {t('productionTracking.chips.unassigned', { n: summary.unassigned })}
              </span>
            )}
            {summaryFailed && (
              <span className="inline-flex items-center gap-2 text-sm text-red-600" role="alert" data-testid="tracking-summary-error">
                {t('productionTracking.chips.summaryFailed')}
                <Button size="sm" variant="outline" onClick={() => loadSummary()} data-testid="tracking-summary-retry">
                  {t('productionTracking.chips.retry')}
                </Button>
              </span>
            )}
          </div>
          <FilterBar {...list.filterBarProps} />
        </div>

        {/* Table has no per-row hook: the OP cell's data-highlighted marker paints its whole row. */}
        <div className="rounded-lg border border-secondary-200 bg-white shadow-sm [&_tr:has([data-highlighted=true])]:bg-amber-50">
          <div className="p-6">
            <Table
              columns={columns}
              data={list.data}
              loading={list.loading || (summary === null && !summaryFailed)}
              emptyMessage={t('productionTracking.empty')}
              sortBy={list.sortBy}
              sortOrder={list.sortOrder}
              onSort={list.setSort}
              listId="production-tracking"
            />
            <Pagination {...list.paginationProps} />
          </div>
        </div>
      </div>

      <ReceiptModal
        isOpen={Boolean(receipt)}
        line={receipt?.line ?? null}
        onClose={() => setReceipt(null)}
        onSuccess={async () => {
          const target = receipt;
          setReceipt(null);
          setNotice(t('supplierTracking.receipt.saved'));
          if (target) await afterOrderAction(target.order.uuid, target.order.finished);
        }}
      />

      <RegisterStepModal
        isOpen={Boolean(registering)}
        order={registering}
        onClose={() => setRegistering(null)}
        onSuccess={async (detail) => {
          const wasFinished = registering?.finished ?? false;
          setRegistering(null);
          setNotice(
            detail.finished
              ? t('productionTracking.register.savedFinished', { number: detail.number })
              : t('productionTracking.register.saved', { number: detail.number }),
          );
          await afterOrderAction(detail.uuid, wasFinished);
        }}
      />

      <TrackingHistoryModal isOpen={Boolean(historyUuid)} orderUuid={historyUuid} canWrite={canWrite} onClose={closeHistory} onChanged={afterOrderAction} />

      <PalletLabelModal isOpen={Boolean(labelOrder)} order={labelOrder} onClose={() => setLabelOrder(null)} />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={confirmModal.handleClose}
        onConfirm={confirmModal.handleConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        loading={confirmModal.loading}
      />
    </Layout>
  );
};

export default SupplierTracking;
