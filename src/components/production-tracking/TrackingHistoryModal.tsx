import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ban, SkipForward } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import { Skeleton } from '../ui/Skeleton';
import { ErrorMessage } from '../ui/ErrorMessage';
import RouteStepper from './RouteStepper';
import SkipStepModal from './SkipStepModal';
import { productionOrdersApi } from '../../services/api';
import { useConfirmModal } from '../../hooks/useConfirmModal';
import { ProductionReport, TrackingOrderDetail, TrackingStepDetail } from '../../types';
import { cn } from '../../utils/cn';
import { formatBusinessDate } from '../../utils/dates';
import { logger } from '../../utils/logger';
import { currentStepOf, formatQuantity, isLineDrivenStep, trackingErrorMessage, unitLabel } from './trackingFormat';

interface Props {
  isOpen: boolean;
  orderUuid: string | null;
  canWrite: boolean;
  onClose: () => void;
  /** `wasFinished`: the OP's finished state before this change, so the page can follow a flip (R2-2). */
  onChanged: (orderUuid: string, wasFinished: boolean) => void;
}

const whenFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const when = (value: string | null | undefined): string => (value ? whenFormat.format(new Date(value)) : '-');

const STATUS_TONE: Record<string, string> = {
  done: 'bg-green-100 text-green-700',
  pending: 'bg-secondary-100 text-secondary-700',
  current: 'bg-primary-100 text-primary-700',
  skipped: 'bg-amber-100 text-amber-700',
};

/**
 * Historia: the OP's steps with their reports (voided ones struck through), the receipts of the
 * line-driven supplier step and the finish. Voiding is offered only on the live report of the last
 * closed step — anything earlier answers LATER_STEP_CLOSED.
 */
const TrackingHistoryModal: React.FC<Props> = ({ isOpen, orderUuid, canWrite, onClose, onChanged }) => {
  const { t, i18n } = useTranslation();
  const confirmModal = useConfirmModal();
  const [detail, setDetail] = useState<TrackingOrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [skipping, setSkipping] = useState<TrackingStepDetail | null>(null);

  const load = useCallback(async () => {
    if (!orderUuid) return;
    try {
      setError(null);
      setDetail(await productionOrdersApi.getSteps(orderUuid));
    } catch (err) {
      logger.error('Error loading the OP history:', err);
      setError(trackingErrorMessage(t, err, 'productionTracking.loadFailed'));
    }
  }, [orderUuid, t]);

  useEffect(() => {
    if (!isOpen) return;
    setDetail(null);
    setSkipping(null);
    load();
  }, [isOpen, load]);

  const applyChange = (next: TrackingOrderDetail) => {
    const wasFinished = detail?.finished ?? next.finished;
    setDetail(next);
    onChanged(next.uuid, wasFinished);
  };

  const q = (value: number | null | undefined) => formatQuantity(value, i18n.language);

  const current = detail ? currentStepOf(detail) : null;
  const lastClosed = detail ? [...detail.steps].reverse().find((s) => s.status !== 'pending') ?? null : null;
  const voidableReport =
    lastClosed && lastClosed.status === 'done' ? lastClosed.reports.find((r) => r.voidedAt === null) ?? null : null;

  const confirmVoid = (report: ProductionReport, step: TrackingStepDetail) => {
    if (!detail) return;
    confirmModal.showConfirm({
      title: t('productionTracking.history.voidTitle'),
      message: t(step.closesRoute || detail.finished ? 'productionTracking.history.voidConfirmFinish' : 'productionTracking.history.voidConfirm', {
        step: step.name,
        produced: q(report.producedQuantity),
        unit: unitLabel(t, report.unit),
      }),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setError(null);
          applyChange(await productionOrdersApi.voidReport(detail.uuid, report.uuid));
        } catch (err) {
          logger.error('Error voiding the production report:', err);
          setError(trackingErrorMessage(t, err, 'productionTracking.history.voidFailed'));
        }
      },
    });
  };

  const stepState = (step: TrackingStepDetail): string =>
    step.status === 'pending' && step.uuid === current?.uuid ? 'current' : step.status;

  const renderReport = (report: ProductionReport, step: TrackingStepDetail) => {
    const voided = report.voidedAt !== null;
    const unit = unitLabel(t, report.unit);
    return (
      <li key={report.uuid} className="rounded border border-secondary-200 p-2 text-sm" data-testid={`history-report-${report.uuid}`}>
        <div className={cn('text-secondary-800', voided && 'text-secondary-400 line-through')}>
          {t('productionTracking.history.report', {
            input: q(report.inputQuantity),
            produced: q(report.producedQuantity),
            waste: q(report.wasteQuantity),
            unit,
          })}
          {report.machine ? ` · ${report.machine.code}` : ''}
        </div>
        <div className={cn('text-xs text-secondary-500', voided && 'line-through')}>
          {t('productionTracking.history.reportBy', { operator: report.operator, user: report.reportedByUser, date: when(report.reportedAt) })}
          {report.notes ? ` · ${report.notes}` : ''}
        </div>
        {voided && (
          <div className="text-xs text-red-600" data-testid={`history-report-voided-${report.uuid}`}>
            {t('productionTracking.history.voidedBy', { user: report.voidedByUser ?? '-', date: when(report.voidedAt) })}
          </div>
        )}
        {canWrite && voidableReport?.uuid === report.uuid && (
          <Button size="sm" variant="outline" className="mt-2" onClick={() => confirmVoid(report, step)} data-testid={`history-void-${report.uuid}`}>
            <Ban className="mr-1 h-4 w-4" />
            {t('productionTracking.history.void')}
          </Button>
        )}
      </li>
    );
  };

  const renderStep = (step: TrackingStepDetail) => {
    const state = stepState(step);
    const unit = unitLabel(t, step.unit);
    return (
      <section key={step.uuid} className="rounded-lg border border-secondary-200 p-3" data-testid={`history-step-${step.number}`}>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-secondary-900">
              {step.number}. {step.name}
            </span>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_TONE[state])}>
              {t(`productionTracking.status.${state}`)}
            </span>
            <span className="text-xs text-secondary-500">{unit}</span>
          </div>
          {canWrite && state === 'current' && !detail?.finished && (
            <Button size="sm" variant="outline" onClick={() => setSkipping(step)} data-testid={`history-skip-${step.number}`}>
              <SkipForward className="mr-1 h-4 w-4" />
              {t('productionTracking.history.skip')}
            </Button>
          )}
        </header>

        <div className="mt-1 text-xs text-secondary-600">
          {step.inputQuantity !== null && <span>{t('productionTracking.history.input', { quantity: q(step.inputQuantity), unit })}</span>}
          {step.closedAt && (
            <span className="ml-2">{t('productionTracking.history.closedBy', { user: step.closedByUser ?? '-', date: when(step.closedAt) })}</span>
          )}
        </div>
        {step.skipReason && (
          <p className="mt-1 text-sm text-amber-800" data-testid={`history-skip-reason-${step.number}`}>
            {t('productionTracking.history.skipReason', { reason: step.skipReason })}
          </p>
        )}

        {isLineDrivenStep(step) && detail?.supplierLine && (
          <p className="mt-1 text-xs text-secondary-600">
            {t('productionTracking.history.line', {
              po: detail.supplierLine.purchaseOrder.number,
              supplier: detail.supplierLine.supplier.code,
              ordered: q(detail.supplierLine.quantity),
              received: q(detail.supplierLine.receivedQuantity),
            })}
          </p>
        )}
        {step.receipts.length > 0 && (
          <ul className="mt-2 space-y-1" data-testid={`history-receipts-${step.number}`}>
            {step.receipts.map((r) => (
              <li key={r.uuid} className="text-sm text-secondary-700">
                {t('productionTracking.history.receipt', {
                  date: formatBusinessDate(r.receivedAt),
                  quantity: q(r.quantity),
                  units: q(r.unitQuantity),
                  warehouse: r.warehouse.name,
                  user: r.receivedByUser ?? '-',
                })}
              </li>
            ))}
          </ul>
        )}

        {step.reports.length > 0 && <ul className="mt-2 space-y-2">{step.reports.map((r) => renderReport(r, step))}</ul>}

        {step.finish && (
          <div className="mt-2 rounded-md bg-green-50 p-2 text-sm text-green-800" data-testid="history-finish">
            {t('productionTracking.history.finish', {
              quantity: q(step.finish.quantity),
              consumed: q(step.finish.consumedQuantity),
              warehouse: step.finish.warehouse.name,
            })}
          </div>
        )}
      </section>
    );
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={detail ? t('productionTracking.history.title', { number: detail.number }) : t('productionTracking.history.titleGeneric')}
        size="xl"
      >
        <div className="space-y-4" data-testid="tracking-history">
          <ErrorMessage message={error} />
          {!detail && !error && <Skeleton lines={6} />}
          {detail && (
            <>
              <div className="rounded-md bg-secondary-50 p-3 text-sm text-secondary-700">
                <p>
                  <strong>{detail.product.code}</strong>
                  {detail.product.description ? ` · ${detail.product.description}` : ''}
                  {detail.customer ? ` · ${detail.customer.name}` : ''}
                </p>
                <p>
                  {t('productionTracking.history.ordered', { quantity: q(detail.quantity) })}
                  {detail.deliveryDate ? ` · ${t('productionTracking.history.delivery', { date: formatBusinessDate(detail.deliveryDate) })}` : ''}
                </p>
                {detail.finished && (
                  <p className="font-medium text-green-700">
                    {t('productionTracking.history.finished', { user: detail.completedByUser ?? '-', date: when(detail.completedAt) })}
                  </p>
                )}
              </div>
              <div className="overflow-x-auto">
                <RouteStepper steps={detail.steps} currentStepUuid={detail.currentStepUuid} testId="history-route" />
              </div>
              {detail.steps.length === 0 && <p className="text-sm text-secondary-600">{t('productionTracking.history.noSteps')}</p>}
              <div className="space-y-3">{detail.steps.map(renderStep)}</div>
            </>
          )}
          <div className="gd-modal-footer flex justify-end">
            <Button variant="outline" onClick={onClose}>
              {t('common.close')}
            </Button>
          </div>
        </div>
      </Modal>

      {detail && (
        <SkipStepModal
          isOpen={Boolean(skipping)}
          orderUuid={detail.uuid}
          step={skipping}
          onClose={() => setSkipping(null)}
          onSuccess={(next) => {
            setSkipping(null);
            applyChange(next);
          }}
        />
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={confirmModal.handleClose}
        onConfirm={confirmModal.handleConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        loading={confirmModal.loading}
      />
    </>
  );
};

export default TrackingHistoryModal;
