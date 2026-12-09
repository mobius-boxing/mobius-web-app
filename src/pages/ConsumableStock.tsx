import React, { useState, useCallback, useEffect , useMemo } from 'react';
import { Plus, Trash2, Edit, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ConsumableStock } from '../types';
import { consumableStockApi } from '../services/api';
import useEffectiveCompany from '../hooks/useEffectiveCompany';
import Layout from '../components/layout/Layout';
import Button from '../components/ui/Button';
import ActionButton from '../components/ui/ActionButton';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import { FilterBar, searchFilter } from '../components/ui/filters';
import { columnFilterDefs } from '../filters/columnFilters';
import { useEntityList } from '../hooks/useEntityList';
import { usePermissions } from '../hooks/usePermissions';
import { useConfirmModal } from '../hooks/useConfirmModal';
import CreateConsumableStockModal from '../components/modals/CreateConsumableStockModal';
import EditConsumableStockModal from '../components/modals/EditConsumableStockModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';

const ConsumableStockPage: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('consumable-stock.edit');
  const { effectiveCompanyId } = useEffectiveCompany();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedConsumableStock, setSelectedConsumableStock] = useState<ConsumableStock | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const confirmModal = useConfirmModal();

  const fetchConsumableStock = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return consumableStockApi.getConsumableStock(fetchParams);
  }, [effectiveCompanyId]);


  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleEdit = (stock: ConsumableStock) => {
    setSelectedConsumableStock(stock);
    setShowEditModal(true);
  };

  const handleDelete = (stockId: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('consumableStock.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(stockId);
          await consumableStockApi.deleteConsumableStock(stockId);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting consumable stock:', error);
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const handleCreateSuccess = () => {
    setShowCreateModal(false);
    refresh();
  };

  const handleEditSuccess = () => {
    setShowEditModal(false);
    setSelectedConsumableStock(null);
    refresh();
  };

  const columns = [
    {
      key: 'consumableSupply',
      header: t('consumableStock.columns.consumableSupply'),
      hideable: false,
      card: 'title' as const,
      render: (value: any, stock: ConsumableStock) => (
        <span className="text-sm font-medium text-secondary-900">
          {stock.consumableSupply?.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'warehouse',
      header: t('consumableStock.columns.warehouse'),
      render: (value: any, stock: ConsumableStock) => (
        <span className="text-sm text-secondary-900">
          {stock.warehouse?.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: t('consumableStock.columns.supplier'),
      render: (value: any, stock: ConsumableStock) => (
        <span className="text-sm text-secondary-900">
          {stock.supplier?.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'manufacturer',
      header: t('consumableStock.columns.manufacturer'),
      render: (value: any, stock: ConsumableStock) => (
        <span className="text-sm text-secondary-900">
          {stock.manufacturer?.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: t('consumableStock.columns.quantity'),
      render: (value: any, stock: ConsumableStock) => (
        <span className="text-sm text-secondary-500">
          {stock.quantity != null ? stock.quantity : t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'price',
      header: t('consumableStock.columns.price'),
      render: (value: any, stock: ConsumableStock) => (
        <span className="text-sm text-secondary-500">
          {stock.price != null ? `$${stock.price.toFixed(2)}` : t('common.notAvailable')}
        </span>
      ),
    },
    withHistory('consumable_stock', t, {
      key: 'actions',
      header: t('consumableStock.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, stock: ConsumableStock) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('common.edit')}
              onClick={() => handleEdit(stock)}
              disabled={actionLoading === stock?.uuid || !stock}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('common.delete')}
              tone="danger"
              onClick={() => handleDelete(stock?.uuid)}
              disabled={actionLoading === stock?.uuid || !stock}
            >
              <Trash2 className="h-4 w-4" />
            </ActionButton>
          )}
        </div>
      ),
    }),
  ];

  const filterDefs = useMemo(
    () => [
      searchFilter(t('consumableStock.searchPlaceholder')),
      ...columnFilterDefs('consumable-stock', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    filteredData: consumableStock,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    paginationProps,
  } = useEntityList<ConsumableStock>({
    fetchFn: fetchConsumableStock,
    searchFields: ['comments'],
    filterDefs,
  });


  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('consumableStock.title')}</h1>
            <p className="text-secondary-600">{t('consumableStock.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('consumableStock.addConsumableStock')}
            </Button>
          )}
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-secondary-200">
          <FilterBar {...filterBarProps} />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-secondary-200">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-secondary-900">
                {t('consumableStock.allConsumableStock')} ({consumableStock.length})
              </h2>
            </div>

            {!loading && consumableStock.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <Package className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('consumableStock.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('consumableStock.empty.description') : t('consumableStock.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('consumableStock.addConsumableStock')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('consumableStock.empty.title')}
                  columns={columns}
                  data={consumableStock}
                  loading={loading}
                  listId="consumable-stock"
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreateConsumableStockModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditConsumableStockModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedConsumableStock(null);
        }}
        onSuccess={handleEditSuccess}
        consumableStock={selectedConsumableStock}
      />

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

export default ConsumableStockPage;
