import React, { useState, useCallback, useEffect , useMemo } from 'react';
import { Plus, Trash2, Edit, Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Manufacturer } from '../types';
import { manufacturersApi } from '../services/api';
import useEffectiveCompany from '../hooks/useEffectiveCompany';
import Layout from '../components/layout/Layout';
import Button from '../components/ui/Button';
import ActionButton from '../components/ui/ActionButton';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import { FilterBar, searchFilter } from '../components/ui/filters';
import { columnFilterDefs } from '../filters/columnFilters';
import { useEntityList } from '../hooks/useEntityList';
import { useConfirmModal } from '../hooks/useConfirmModal';
import { usePermissions } from '../hooks/usePermissions';
import CreateManufacturerModal from '../components/modals/CreateManufacturerModal';
import EditManufacturerModal from '../components/modals/EditManufacturerModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';

const Manufacturers: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('manufacturers.edit');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedManufacturer, setSelectedManufacturer] = useState<Manufacturer | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { effectiveCompanyId } = useEffectiveCompany();
  const confirmModal = useConfirmModal();

  const fetchManufacturers = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return manufacturersApi.getManufacturers(fetchParams);
  }, [effectiveCompanyId]);


  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleEdit = (manufacturer: Manufacturer) => {
    setSelectedManufacturer(manufacturer);
    setShowEditModal(true);
  };

  const handleDelete = (manufacturerId: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('manufacturers.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(manufacturerId);
          await manufacturersApi.deleteManufacturer(manufacturerId);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting manufacturer:', error);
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
    setSelectedManufacturer(null);
    refresh();
  };

  const columns = [
    {
      key: 'code',
      header: t('manufacturers.columns.code'),
      hideable: false,
      card: 'title' as const,
      render: (value: any, manufacturer: Manufacturer) => (
        <span className="text-sm font-medium text-secondary-900">
          {manufacturer.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'name',
      header: t('manufacturers.columns.name'),
      render: (value: any, manufacturer: Manufacturer) => (
        <span className="text-sm text-secondary-900">
          {manufacturer.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: t('manufacturers.columns.created'),
      render: (value: any, manufacturer: Manufacturer) => (
        <span className="text-sm text-secondary-500">
          {manufacturer.createdAt ? new Date(manufacturer.createdAt).toLocaleDateString() : t('common.notAvailable')}
        </span>
      ),
    },
    withHistory('manufacturers', t, {
      key: 'actions',
      header: t('manufacturers.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, manufacturer: Manufacturer) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('common.edit')}
              onClick={() => handleEdit(manufacturer)}
              disabled={actionLoading === manufacturer?.uuid || !manufacturer}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('common.delete')}
              tone="danger"
              onClick={() => handleDelete(manufacturer?.uuid)}
              disabled={actionLoading === manufacturer?.uuid || !manufacturer}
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
      searchFilter(t('manufacturers.searchPlaceholder')),
      ...columnFilterDefs('manufacturers', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    filteredData: manufacturers,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    paginationProps,
  } = useEntityList<Manufacturer>({
    fetchFn: fetchManufacturers,
    searchFields: ['code', 'name'],
    filterDefs,
  });


  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('manufacturers.title')}</h1>
            <p className="text-secondary-600">{t('manufacturers.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('manufacturers.addManufacturer')}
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
                {t('manufacturers.allManufacturers')} ({manufacturers.length})
              </h2>
            </div>

            {!loading && manufacturers.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <Wrench className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('manufacturers.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('manufacturers.empty.description') : t('manufacturers.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('manufacturers.addManufacturer')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('manufacturers.empty.title')}
                  columns={columns}
                  data={manufacturers}
                  loading={loading}
                  listId="manufacturers"
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreateManufacturerModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditManufacturerModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedManufacturer(null);
        }}
        onSuccess={handleEditSuccess}
        manufacturer={selectedManufacturer}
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

export default Manufacturers;
