import React, { useState, useCallback, useEffect , useMemo } from 'react';
import { Plus, Trash2, Edit, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PaperSupply } from '../types';
import { paperSuppliesApi } from '../services/api';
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
import CreatePaperSupplyModal from '../components/modals/CreatePaperSupplyModal';
import EditPaperSupplyModal from '../components/modals/EditPaperSupplyModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';

const PaperSupplies: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('supplies.edit');
  const { effectiveCompanyId } = useEffectiveCompany();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPaperSupply, setSelectedPaperSupply] = useState<PaperSupply | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const confirmModal = useConfirmModal();

  const fetchPaperSupplies = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return paperSuppliesApi.getPaperSupplies(fetchParams);
  }, [effectiveCompanyId]);


  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleEdit = (paperSupply: PaperSupply) => {
    setSelectedPaperSupply(paperSupply);
    setShowEditModal(true);
  };

  const handleDelete = (paperSupplyId: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('paperSupplies.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(paperSupplyId);
          await paperSuppliesApi.deletePaperSupply(paperSupplyId);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting paper supply:', error);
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
    setSelectedPaperSupply(null);
    refresh();
  };

  const columns = [
    {
      key: 'code',
      header: t('paperSupplies.columns.code'),
      hideable: false,
      card: 'title' as const,
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm font-medium text-secondary-900">
          {paperSupply.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'name',
      header: t('paperSupplies.columns.name'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-900">
          {paperSupply.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'manufacturer',
      header: t('paperSupplies.columns.manufacturer'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-900">
          {paperSupply.manufacturer?.name || paperSupply.manufacturerName || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: t('paperSupplies.columns.supplier'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-900">
          {paperSupply.supplier?.code || paperSupply.supplierCode || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'paperType',
      header: t('paperSupplies.columns.paperType'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-900">
          {paperSupply.paperType?.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'grammage',
      header: t('paperSupplies.columns.grammage'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-900">
          {paperSupply.grammage != null ? `${paperSupply.grammage} g/m²` : t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'price',
      header: t('paperSupplies.columns.price'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-900">
          {paperSupply.price != null ? `$${paperSupply.price.toFixed(2)}` : t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'minimumStock',
      header: t('paperSupplies.columns.minimumStock'),
      render: (value: any, paperSupply: PaperSupply) => (
        <span className="text-sm text-secondary-500">
          {paperSupply.minimumStock && (paperSupply.minimumStock.weightKg || paperSupply.minimumStock.diameterMm)
            ? `${paperSupply.minimumStock.weightKg ?? 0} kg / ${paperSupply.minimumStock.diameterMm ?? 0} mm`
            : t('common.notAvailable')}
        </span>
      ),
    },
    withHistory('paper_supplies', t, {
      key: 'actions',
      header: t('paperSupplies.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, paperSupply: PaperSupply) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('common.edit')}
              onClick={() => handleEdit(paperSupply)}
              disabled={actionLoading === paperSupply?.uuid || !paperSupply}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('common.delete')}
              tone="danger"
              onClick={() => handleDelete(paperSupply?.uuid)}
              disabled={actionLoading === paperSupply?.uuid || !paperSupply}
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
      searchFilter(t('paperSupplies.searchPlaceholder')),
      ...columnFilterDefs('supplies', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    filteredData: paperSupplies,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    paginationProps,
  } = useEntityList<PaperSupply>({
    fetchFn: fetchPaperSupplies,
    searchFields: ['code', 'name', 'description'],
    filterDefs,
  });


  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('paperSupplies.title')}</h1>
            <p className="text-secondary-600">{t('paperSupplies.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('paperSupplies.addPaperSupply')}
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
                {t('paperSupplies.allPaperSupplies')} ({paperSupplies.length})
              </h2>
            </div>

            {!loading && paperSupplies.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <Package className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('paperSupplies.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('paperSupplies.empty.description') : t('paperSupplies.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('paperSupplies.addPaperSupply')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('paperSupplies.empty.title')}
                  columns={columns}
                  data={paperSupplies}
                  loading={loading}
                  listId="supplies"
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreatePaperSupplyModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditPaperSupplyModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedPaperSupply(null);
        }}
        onSuccess={handleEditSuccess}
        paperSupply={selectedPaperSupply}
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

export default PaperSupplies;
