import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../ui/Modal';
import { ErrorMessage } from '../ui/ErrorMessage';
import { ModalFooter } from '../ui/ModalFooter';
import FinishedWarehouseField from './FinishedWarehouseField';
import { productionOrdersApi } from '../../services/api';
import { TrackingOrderDetail, TrackingStep } from '../../types';
import { logger } from '../../utils/logger';
import { trackingErrorMessage } from './trackingFormat';

interface Props {
  isOpen: boolean;
  orderUuid: string;
  step: TrackingStep | null;
  onClose: () => void;
  onSuccess: (detail: TrackingOrderDetail) => void;
}

const REASON_MAX = 500;

/** "Saltar etapa": permanent, reason required; skipping the last machine step finishes the OP with its expected input (D-26). */
const SkipStepModal: React.FC<Props> = ({ isOpen, orderUuid, step, onClose, onSuccess }) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [warehouseUuid, setWarehouseUuid] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setWarehouseUuid('');
    setError(null);
    setFieldError(null);
  }, [isOpen, step]);

  if (!step) return null;

  const needsWarehouse = step.closesRoute && !step.isSupplier;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    if (!reason.trim()) {
      setFieldError(t('productionTracking.skip.reasonRequired'));
      return;
    }
    if (needsWarehouse && !warehouseUuid) {
      setFieldError(t('productionTracking.register.warehouseRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const detail = await productionOrdersApi.skipStep(orderUuid, step.uuid, {
        reason: reason.trim(),
        ...(needsWarehouse ? { warehouseUuid } : {}),
      });
      onSuccess(detail);
    } catch (err) {
      logger.error('Error skipping the step:', err);
      setError(trackingErrorMessage(t, err, 'productionTracking.skip.failed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('productionTracking.skip.title', { step: step.name })}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate data-testid="skip-step-form">
        <ErrorMessage message={error} />
        <p className="text-sm text-secondary-700">
          {step.closesRoute ? t('productionTracking.skip.closesRoute') : t('productionTracking.skip.permanent')}
        </p>
        <div>
          <label className="gd-label">{t('productionTracking.skip.reason')} *</label>
          <textarea
            className="input-field w-full"
            rows={3}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('productionTracking.skip.reasonPlaceholder')}
            disabled={saving}
            name="reason"
            data-testid="skip-step-reason"
          />
        </div>
        {needsWarehouse && <FinishedWarehouseField value={warehouseUuid} onChange={setWarehouseUuid} disabled={saving} />}
        {fieldError && <p className="text-sm text-red-600">{fieldError}</p>}
        <ModalFooter onCancel={onClose} loading={saving} submitText={t('productionTracking.skip.submit')} />
      </form>
    </Modal>
  );
};

export default SkipStepModal;
