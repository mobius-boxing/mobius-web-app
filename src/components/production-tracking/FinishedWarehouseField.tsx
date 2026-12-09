import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { warehousesApi } from '../../services/api';
import { Warehouse } from '../../types';
import { logger } from '../../utils/logger';

interface Props {
  value: string;
  onChange: (uuid: string) => void;
  disabled?: boolean;
  error?: string | null;
}

/** Finished-goods warehouse, asked only when the step closes the route (I-11); same list and markup as the receipt's. */
const FinishedWarehouseField: React.FC<Props> = ({ value, onChange, disabled, error }) => {
  const { t } = useTranslation();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  useEffect(() => {
    warehousesApi
      .getWarehouses({ limit: 100 })
      .then((page) => setWarehouses(page.data))
      .catch((err) => logger.error('Error loading warehouses for the route finish:', err));
  }, []);

  return (
    <div>
      <label className="gd-label">{t('productionTracking.register.warehouse')} *</label>
      <select
        className="input-field w-full"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        name="warehouseUuid"
        data-testid="tracking-finish-warehouse"
      >
        <option value="">{t('productionTracking.register.selectWarehouse')}</option>
        {warehouses.map((w) => (
          <option key={w.uuid} value={w.uuid}>
            {w.name}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-secondary-500">{t('productionTracking.register.warehouseHint')}</p>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default FinishedWarehouseField;
