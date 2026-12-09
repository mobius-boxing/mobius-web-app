import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Plus, Trash2, Edit, Box } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BoxType } from '../types';
import { boxTypesApi } from '../services/api';
import useEffectiveCompany from '../hooks/useEffectiveCompany';
import Layout from '../components/layout/Layout';
import Button from '../components/ui/Button';
import ActionButton from '../components/ui/ActionButton';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import { FilterBar, FilterDef, searchFilter } from '../components/ui/filters';
import { useEntityList } from '../hooks/useEntityList';
import { useConfirmModal } from '../hooks/useConfirmModal';
import { usePermissions } from '../hooks/usePermissions';
import CreateBoxTypeModal from '../components/modals/CreateBoxTypeModal';
import EditBoxTypeModal from '../components/modals/EditBoxTypeModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';
import { columnFilterDefs } from '../filters/columnFilters';

const BoxTypes: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('box-types.edit');
  const { effectiveCompanyId } = useEffectiveCompany();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<BoxType | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const confirmModal = useConfirmModal();

  const fetchItems = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return boxTypesApi.getBoxTypes(fetchParams);
  }, [effectiveCompanyId]);

  // Declared ahead of useEntityList so `columnFilterDefs` can read column
  // headers for its labels; the `render` closures below reference
  // `handleEdit`/`handleDelete`/`actionLoading`, which only run once Table
  // invokes them — well after those consts are initialized (page-filters lesson).
  const columns = [
    {
      key: 'code',
      header: t('boxTypes.columns.code'),
      sortable: true,
      hideable: false,
      card: 'title' as const,
      render: (value: any, item: BoxType) => (
        <span className="text-sm font-medium text-secondary-900">
          {item.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'name',
      header: t('boxTypes.columns.name'),
      sortable: true,
      render: (value: any, item: BoxType) => (
        <span className="text-sm text-secondary-500">
          {item.name || '-'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: t('boxTypes.columns.created'),
      sortable: true,
      render: (value: any, item: BoxType) => (
        <span className="text-sm text-secondary-500">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : t('common.notAvailable')}
        </span>
      ),
    },
    withHistory('box_types', t, {
      key: 'actions',
      header: t('boxTypes.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, item: BoxType) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('boxTypes.editBoxType')}
              onClick={() => handleEdit(item)}
              disabled={actionLoading === item?.uuid || !item}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('boxTypes.deleteBoxType')}
              tone="danger"
              onClick={() => handleDelete(item?.uuid)}
              disabled={actionLoading === item?.uuid || !item}
            >
              <Trash2 className="h-4 w-4" />
            </ActionButton>
          )}
        </div>
      ),
    }),
  ];

  const filterDefs: FilterDef[] = useMemo(
    () => [
      searchFilter(t('boxTypes.searchPlaceholder')),
      ...columnFilterDefs('box-types', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    data: items,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    pagination,
    paginationProps,
    sortBy,
    sortOrder,
    setSort,
  } = useEntityList<BoxType>({
    fetchFn: fetchItems,
    searchFields: ['code', 'name'],
    filterDefs,
  });

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleEdit = (item: BoxType) => {
    setSelectedItem(item);
    setShowEditModal(true);
  };

  const handleDelete = (uuid: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('boxTypes.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(uuid);
          await boxTypesApi.deleteBoxType(uuid);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting box type:', error);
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
    setSelectedItem(null);
    refresh();
  };

  const handleSort = (field: string, order: 'asc' | 'desc') => {
    setSort(field, order);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('boxTypes.title')}</h1>
            <p className="text-secondary-600">{t('boxTypes.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('boxTypes.addBoxType')}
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
                {t('boxTypes.allBoxTypes')} ({pagination.total})
              </h2>
            </div>

            {!loading && items.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <Box className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('boxTypes.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('boxTypes.empty.description') : t('boxTypes.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('boxTypes.addBoxType')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('boxTypes.empty.title')}
                  columns={columns}
                  data={items}
                  loading={loading}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                  listId="box-types"
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreateBoxTypeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditBoxTypeModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedItem(null);
        }}
        onSuccess={handleEditSuccess}
        boxType={selectedItem}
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

export default BoxTypes;
