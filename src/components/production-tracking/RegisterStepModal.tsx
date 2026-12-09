import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Skeleton } from '../ui/Skeleton';
import { ErrorMessage } from '../ui/ErrorMessage';
import { ModalFooter } from '../ui/ModalFooter';
import FinishedWarehouseField from './FinishedWarehouseField';
import { productionOrdersApi } from '../../services/api';
import { useAuthUser } from '../../contexts/AuthContext';
import { TrackingOrder, TrackingOrderDetail, TrackingStepDetail } from '../../types';
import { logger } from '../../utils/logger';
import {
  apiErrorCode,
  currentStepOf,
  formatQuantity,
  nextPendingStep,
  trackingErrorMessage,
  unitLabel,
  userDisplayName,
} from './trackingFormat';

interface Props {
  isOpen: boolean;
  order: TrackingOrder | null;
  onClose: () => void;
  onSuccess: (detail: TrackingOrderDetail) => void;
}

const OPERATOR_MAX = 100;

/** Waste follows produced against the whole-unit input (the same floor the produced prefill uses). */
const autoWaste = (inputQuantity: number, producedText: string): string => {
  const produced = Number(producedText);
  return producedText.trim() === '' || !Number.isFinite(produced) ? '' : String(Math.max(0, Math.floor(inputQuantity) - produced));
};

/**
 * "Registrar en <máquina>": one report closes the current machine step (P1 = B). When produced + waste
 * exceeds the step's input the user confirms in-page and the request goes out with `confirmMismatch` (I-7).
 */
const RegisterStepModal: React.FC<Props> = ({ isOpen, order, onClose, onSuccess }) => {
  const { t, i18n } = useTranslation();
  const user = useAuthUser();
  // A renewed session re-creates `user`; the form resets only when it opens for an order.
  const userRef = useRef(user);
  userRef.current = user;
  const [detail, setDetail] = useState<TrackingOrderDetail | null>(null);
  const [produced, setProduced] = useState('');
  const [waste, setWaste] = useState('');
  const [machineUuid, setMachineUuid] = useState('');
  const [operator, setOperator] = useState('');
  const [notes, setNotes] = useState('');
  const [warehouseUuid, setWarehouseUuid] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const wasteEdited = useRef(false);

  useEffect(() => {
    if (!isOpen || !order) return;
    setDetail(null);
    setProduced('');
    setWaste('');
    wasteEdited.current = false;
    setMachineUuid('');
    setOperator(userDisplayName(userRef.current).slice(0, OPERATOR_MAX));
    setNotes('');
    setWarehouseUuid('');
    setConfirming(false);
    setError(null);
    setFieldError(null);
    productionOrdersApi
      .getSteps(order.uuid)
      .then((d) => {
        setDetail(d);
        const step = currentStepOf(d);
        if (step?.inputQuantity !== null && step?.inputQuantity !== undefined) {
          setProduced(String(Math.floor(step.inputQuantity)));
          setWaste('0');
        }
        setMachineUuid(step?.candidateMachines.find((m) => m.isPrimary)?.uuid ?? step?.candidateMachines[0]?.uuid ?? '');
      })
      .catch((err) => {
        logger.error('Error loading the OP steps:', err);
        setError(trackingErrorMessage(t, err, 'productionTracking.loadFailed'));
      });
  }, [isOpen, order, t]);

  if (!order) return null;

  const step: TrackingStepDetail | null = detail ? currentStepOf(detail) : null;
  const next = detail && step ? nextPendingStep(detail.steps, step) : null;
  const previous = detail && step ? [...detail.steps].reverse().find((s) => s.number < step.number) ?? null : null;
  // The step that converts sheets into boxes takes sheets in, though it records boxes (I-8 keeps the input in units).
  const sheetsGoingIn =
    detail && step?.unit === 'units' && previous?.unit === 'sheets' && step.inputQuantity !== null
      ? step.inputQuantity * detail.sheetsPerUnit
      : null;
  const producedNumber = Number(produced);
  const wasteNumber = waste.trim() === '' ? 0 : Number(waste);
  const unit = step ? unitLabel(t, step.unit) : '';
  const exceedsInput =
    step?.inputQuantity !== null && step?.inputQuantity !== undefined && producedNumber + wasteNumber > step.inputQuantity;

  const submit = async (confirmMismatch: boolean) => {
    if (!step) return;
    setSaving(true);
    setError(null);
    try {
      const result = await productionOrdersApi.createReport(order.uuid, step.uuid, {
        producedQuantity: producedNumber,
        wasteQuantity: wasteNumber,
        machineUuid: machineUuid || null,
        ...(operator.trim() ? { operator: operator.trim() } : {}),
        notes: notes.trim() || null,
        ...(confirmMismatch ? { confirmMismatch: true } : {}),
        ...(step.closesRoute ? { warehouseUuid } : {}),
      });
      onSuccess(result);
    } catch (err) {
      if (apiErrorCode(err) === 'QUANTITY_MISMATCH') {
        setConfirming(true);
      } else {
        logger.error('Error registering the production report:', err);
        setConfirming(false);
        setError(trackingErrorMessage(t, err, 'productionTracking.register.failed'));
      }
    } finally {
      setSaving(false);
    }
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    if (produced.trim() === '' || !Number.isInteger(producedNumber) || producedNumber < 0) {
      setFieldError(t('productionTracking.register.producedInvalid'));
      return;
    }
    if (!Number.isInteger(wasteNumber) || wasteNumber < 0) {
      setFieldError(t('productionTracking.register.wasteInvalid'));
      return;
    }
    if (step?.closesRoute && !warehouseUuid) {
      setFieldError(t('productionTracking.register.warehouseRequired'));
      return;
    }
    if (exceedsInput) {
      setConfirming(true);
      return;
    }
    submit(false);
  };

  const title = step ? t('productionTracking.register.title', { step: step.name }) : t('productionTracking.register.titleGeneric');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="lg">
      <form onSubmit={onFormSubmit} className="space-y-4" noValidate data-testid="register-step-form">
        <ErrorMessage message={error} />
        {!detail && !error && <Skeleton lines={4} data-testid="register-step-loading" />}
        {detail && !step && <p className="text-sm text-secondary-700">{t('productionTracking.register.noCurrentStep')}</p>}
        {step && (
          <>
            <div className="rounded-md bg-secondary-50 p-3 text-sm text-secondary-700" data-testid="register-step-summary">
              <p>
                <strong>{t('productionTracking.opNumber', { number: order.number })}</strong> · {order.product.code}
                {order.product.description ? ` · ${order.product.description}` : ''}
              </p>
              <p data-testid="register-step-input">
                {step.inputQuantity === null
                  ? t('productionTracking.register.inputUnknown', { unit })
                  : sheetsGoingIn !== null
                    ? t('productionTracking.register.inputConverting', { quantity: formatQuantity(sheetsGoingIn, i18n.language) })
                    : t('productionTracking.register.input', { quantity: formatQuantity(step.inputQuantity, i18n.language), unit })}
              </p>
              <p>{t('productionTracking.register.unit', { unit })}</p>
              <p className="font-medium" data-testid="register-step-next">
                {step.closesRoute || !next
                  ? t('productionTracking.register.lastStep')
                  : t('productionTracking.register.next', { step: next.name })}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                type="number"
                min={0}
                step={1}
                label={`${t('productionTracking.register.produced', { unit })} *`}
                value={produced}
                onChange={(e) => {
                  setProduced(e.target.value);
                  if (!wasteEdited.current && step.inputQuantity !== null) setWaste(autoWaste(step.inputQuantity, e.target.value));
                  setConfirming(false);
                }}
                disabled={saving}
                name="producedQuantity"
                data-testid="register-step-produced"
              />
              <Input
                type="number"
                min={0}
                step={1}
                label={t('productionTracking.register.waste', { unit })}
                value={waste}
                onChange={(e) => {
                  wasteEdited.current = true;
                  setWaste(e.target.value);
                  setConfirming(false);
                }}
                disabled={saving}
                name="wasteQuantity"
                data-testid="register-step-waste"
              />
            </div>

            {step.candidateMachines.length > 0 && (
              <div>
                <label className="gd-label">{t('productionTracking.register.machine')}</label>
                <select
                  className="input-field w-full"
                  value={machineUuid}
                  onChange={(e) => setMachineUuid(e.target.value)}
                  disabled={saving}
                  name="machineUuid"
                  data-testid="register-step-machine"
                >
                  <option value="">{t('productionTracking.register.noMachine')}</option>
                  {step.candidateMachines.map((m) => (
                    <option key={m.uuid} value={m.uuid}>
                      {[m.code, m.description].filter(Boolean).join(' · ') || m.uuid}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Input
              label={t('productionTracking.register.operator')}
              value={operator}
              maxLength={OPERATOR_MAX}
              onChange={(e) => setOperator(e.target.value)}
              disabled={saving}
              name="operator"
              data-testid="register-step-operator"
            />

            <div>
              <label className="gd-label">{t('productionTracking.register.notes')}</label>
              <textarea
                className="input-field w-full"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={saving}
                name="notes"
                data-testid="register-step-notes"
              />
            </div>

            {step.closesRoute && <FinishedWarehouseField value={warehouseUuid} onChange={setWarehouseUuid} disabled={saving} />}

            {fieldError && (
              <p className="text-sm text-red-600" data-testid="register-step-field-error">
                {fieldError}
              </p>
            )}

            {confirming && (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert" data-testid="register-step-mismatch">
                <div className="mb-1 flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4" />
                  {t('productionTracking.register.mismatchTitle')}
                </div>
                <p>
                  {t('productionTracking.register.mismatchBody', {
                    input: formatQuantity(step.inputQuantity, i18n.language),
                    produced: formatQuantity(producedNumber, i18n.language),
                    waste: formatQuantity(wasteNumber, i18n.language),
                    unit,
                  })}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => submit(true)} loading={saving} disabled={saving} data-testid="register-step-confirm-mismatch">
                    {t('productionTracking.register.confirmMismatch')}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setConfirming(false)} disabled={saving}>
                    {t('productionTracking.register.editQuantity')}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        <ModalFooter
          onCancel={onClose}
          loading={saving}
          submitText={t('productionTracking.register.submit')}
          submitDisabled={confirming || !step}
        />
      </form>
    </Modal>
  );
};

export default RegisterStepModal;
