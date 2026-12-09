import { Translate } from '../../validation/fields';
import { AuthUser, TrackingOrder, TrackingStep, TrackingStepUnit } from '../../types';

export const formatQuantity = (value: number | null | undefined, language: string): string =>
  value === null || value === undefined
    ? '-'
    : new Intl.NumberFormat(language.startsWith('es') ? 'es-AR' : 'en-US', { maximumFractionDigits: 2 }).format(value);

export const unitLabel = (t: Translate, unit: TrackingStepUnit): string => t(`productionTracking.unit.${unit}`);

export const currentStepOf = <S extends TrackingStep>(order: { currentStepUuid: string | null; steps: S[] }): S | null =>
  order.steps.find((s) => s.uuid === order.currentStepUuid) ?? null;

export const nextPendingStep = <S extends TrackingStep>(steps: S[], after: TrackingStep): S | null =>
  steps.find((s) => s.number > after.number && s.status === 'pending') ?? null;

/** Only step 1 follows the purchase-order line; a supplier step anywhere else can only be skipped (A1-4). */
export const isLineDrivenStep = (step: TrackingStep): boolean => step.isSupplier && step.number === 1;

export const hasSentLine = (order: TrackingOrder): boolean => order.supplierLine !== null;

export const userDisplayName = (user: AuthUser | null): string => {
  if (!user) return '';
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return name || user.email;
};

const KNOWN_CODES = [
  'STEP_NOT_CURRENT',
  'STEP_IS_SUPPLIER',
  'ORDER_VOIDED',
  'ORDER_COMPLETED',
  'QUANTITY_MISMATCH',
  'MACHINE_NOT_CANDIDATE',
  'WAREHOUSE_REQUIRED',
  'WAREHOUSE_NOT_ALLOWED',
  'REPORT_ALREADY_VOIDED',
  'LATER_STEP_CLOSED',
  'FINISHED_STOCK_CHANGED',
  'ORDER_ROUTE_FINISHED',
  'FILTER_CONFLICT',
  'ROUTE_IN_PROGRESS',
  'ROUTE_FINISHED_USE_VOID',
  'SUPPLIER_CANNOT_CONVERT',
  'REPORTED_BEFORE_PREVIOUS_STEP',
] as const;

type ApiError = { response?: { status?: number; data?: { code?: string; message?: string } } };

export const apiErrorCode = (err: unknown): string | undefined => (err as ApiError)?.response?.data?.code;

/** The localized line for a route-tracking error code, or undefined when the code is not one of them. */
export const knownErrorMessage = (t: Translate, err: unknown): string | undefined => {
  const code = apiErrorCode(err);
  return code && (KNOWN_CODES as readonly string[]).includes(code) ? t(`productionTracking.errors.${code}`) : undefined;
};

/**
 * For callers whose shared error path prints `response.data.message` (useModalForm): swaps in the
 * localized line for a known code and rethrows.
 */
export const localizeApiError = (t: Translate, err: unknown): never => {
  const message = knownErrorMessage(t, err);
  const data = (err as ApiError)?.response?.data;
  if (message && data) data.message = message;
  throw err;
};

/** The API's messages are written for developers; the floor reads the Spanish line keyed by `code`. */
export const trackingErrorMessage = (t: Translate, err: unknown, fallbackKey: string): string => {
  const known = knownErrorMessage(t, err);
  if (known) return known;
  if ((err as ApiError)?.response?.status === 404) return t('productionTracking.errors.NOT_FOUND');
  return t(fallbackKey);
};
