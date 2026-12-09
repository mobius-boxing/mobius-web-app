import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { TrackingStep } from '../../types';
import { cn } from '../../utils/cn';
import { formatQuantity, unitLabel } from './trackingFormat';

interface Props {
  steps: TrackingStep[];
  currentStepUuid: string | null;
  testId?: string;
}

type Visual = 'done' | 'current' | 'pending' | 'skipped';

const visualOf = (step: TrackingStep, currentStepUuid: string | null): Visual => {
  if (step.status === 'done') return 'done';
  if (step.status === 'skipped') return 'skipped';
  return step.uuid === currentStepUuid ? 'current' : 'pending';
};

const BADGE: Record<Visual, string> = {
  done: 'bg-green-600 text-white border-green-600',
  current: 'bg-white text-primary-700 border-primary-600 ring-4 ring-primary-100',
  pending: 'bg-secondary-100 text-secondary-500 border-secondary-300',
  skipped: 'bg-white text-secondary-400 border-dashed border-secondary-400',
};

const NAME: Record<Visual, string> = {
  done: 'text-green-700',
  current: 'text-primary-700 font-semibold',
  pending: 'text-secondary-500',
  skipped: 'text-secondary-400 line-through',
};

/** The OP's route snapshot: one node per step, the quantity it produced (or expects) underneath. */
const RouteStepper: React.FC<Props> = ({ steps, currentStepUuid, testId }) => {
  const { t, i18n } = useTranslation();

  if (steps.length === 0) {
    return <span className="text-sm text-secondary-500">{t('productionTracking.noRoute')}</span>;
  }

  const quantityLine = (step: TrackingStep, visual: Visual): React.ReactNode => {
    if (visual === 'skipped') return t('productionTracking.stepper.skipped');
    const unit = unitLabel(t, step.unit);
    if (visual === 'done') {
      const produced = step.producedQuantity === null ? '-' : `${formatQuantity(step.producedQuantity, i18n.language)} ${unit}`;
      return step.wasteQuantity
        ? t('productionTracking.stepper.producedWithWaste', { produced, waste: formatQuantity(step.wasteQuantity, i18n.language) })
        : produced;
    }
    if (visual === 'current' && step.inputQuantity !== null) {
      return t('productionTracking.stepper.expected', { quantity: formatQuantity(step.inputQuantity, i18n.language), unit });
    }
    return '—';
  };

  return (
    <ol className="flex items-start whitespace-normal" data-testid={testId}>
      {steps.map((step, index) => {
        const visual = visualOf(step, currentStepUuid);
        return (
          <li key={step.uuid} className="flex items-start" data-testid={`${testId ?? 'route'}-step-${step.number}`} data-state={visual}>
            {index > 0 && (
              <span
                aria-hidden
                className={cn('mt-3 h-0.5 w-6 shrink-0', steps[index - 1].status === 'pending' ? 'bg-secondary-200' : 'bg-green-500')}
              />
            )}
            <div className="flex min-w-[5.5rem] max-w-[8rem] flex-col items-center px-1 text-center">
              <span className={cn('flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-semibold', BADGE[visual])}>
                {visual === 'done' ? <Check className="h-3.5 w-3.5" /> : step.number}
              </span>
              <span className={cn('mt-1 w-full break-words text-xs leading-tight', NAME[visual])} title={step.skipReason ?? undefined}>
                {step.name}
              </span>
              <span className="text-[11px] leading-tight text-secondary-500">{quantityLine(step, visual)}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default RouteStepper;
