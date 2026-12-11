import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { productsApi } from '../../services/api';
import { logger } from '../../utils/logger';

interface Props {
  productUuid: string;
  productCode: string;
  onApproved: () => void;
  onCancel: () => void;
}

const ProductApprovalPrompt: React.FC<Props> = ({ productUuid, productCode, onApproved, onCancel }) => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approve = async () => {
    setBusy(true);
    setError(null);
    try {
      await productsApi.setApproval(productUuid, 'approve');
      onApproved();
    } catch (err: any) {
      logger.error('Error approving product:', err);
      setError(err?.response?.data?.message || t('productApprovalPrompt.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="product-approval-prompt">
      <ErrorMessage message={error} />
      <p className="text-sm text-secondary-800">{t('productApprovalPrompt.message')}</p>
      <p className="text-sm font-medium text-secondary-900">{productCode}</p>
      <div className="gd-modal-footer flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} disabled={busy} data-testid="product-approval-no">
          {t('productApprovalPrompt.no')}
        </Button>
        <Button onClick={approve} loading={busy} disabled={busy} data-testid="product-approval-yes">
          {t('productApprovalPrompt.yes')}
        </Button>
      </div>
    </div>
  );
};

export default ProductApprovalPrompt;
