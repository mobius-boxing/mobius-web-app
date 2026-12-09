import React, { useState, useCallback, useEffect , useMemo } from 'react';
import { Plus, Trash2, Edit, Cog } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MachineType } from '../types';
import { machineTypesApi } from '../services/api';
import { useEffectiveCompany } from '../hooks/useEffectiveCompany';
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
import CreateMachineTypeModal from '../components/modals/CreateMachineTypeModal';
import EditMachineTypeModal from '../components/modals/EditMachineTypeModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';

const MachineTypes: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('machines.edit');
  const { effectiveCompanyId } = useEffectiveCompany();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selected, setSelected] = useState<MachineType | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const confirmModal = useConfirmModal();

  const fetchMachineTypes = useCallback(
    (params: Record<string, unknown>) =>
      machineTypesApi.getMachineTypes(
        effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params,
      ),
    [effectiveCompanyId],
  );


  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleDelete = (uuid: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('machineTypes.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(uuid);
          await machineTypesApi.deleteMachineType(uuid);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting machine type:', error);
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const columns = [
    {
      key: 'name',
      header: t('machineTypes.columns.name'),
      hideable: false,
      card: 'title' as const,
      render: (_: any, mt: MachineType) => (
        <span className="text-sm font-medium text-secondary-900">{mt.name}</span>
      ),
    },
    {
      key: 'flags',
      header: t('machineTypes.columns.flags'),
      render: (_: any, mt: MachineType) => (
        <span className="text-sm text-secondary-500">
          {[
            mt.corrugated ? t('machineTypes.corrugated') : null,
            mt.requiresDie ? t('machineTypes.requiresDie') : null,
            mt.requiresPlate ? t('machineTypes.requiresPlate') : null,
            mt.generatesSheets ? t('machineTypes.generatesSheets') : null,
          ]
            .filter(Boolean)
            .join(' · ') || '-'}
        </span>
      ),
    },
    {
      key: 'convertsToUnits',
      header: t('machineTypes.columns.convertsToUnits'),
      render: (_: any, mt: MachineType) => (
        <span className="text-sm text-secondary-500" data-testid={`machine-type-converts-${mt.uuid}`}>
          {mt.convertsToUnits ? t('common.yes') : t('common.no')}
        </span>
      ),
    },
    withHistory('machine_types', t, {
      key: 'actions',
      header: t('machineTypes.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (_: any, mt: MachineType) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('machineTypes.editTitle')}
              onClick={() => {
                setSelected(mt);
                setShowEditModal(true);
              }}
              disabled={actionLoading === mt.uuid}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('machineTypes.deleteTitle')}
              tone="danger"
              onClick={() => handleDelete(mt.uuid)}
              disabled={actionLoading === mt.uuid}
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
      searchFilter(t('machineTypes.searchPlaceholder')),
      ...columnFilterDefs('machine-types', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const { filteredData: machineTypes, loading,
  hasActiveQuery,
    filterBarProps, refresh, paginationProps } =
    useEntityList<MachineType>({ fetchFn: fetchMachineTypes, searchFields: ['name', 'attribute'],
    filterDefs, });


  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('machineTypes.title')}</h1>
            <p className="text-secondary-600">{t('machineTypes.subtitle')}</p>
          </div>
          {canEdit && (
            <Button onClick={() => setShowCreateModal(true)} className="inline-flex items-center">
              <Plus className="h-4 w-4 mr-2" />
              {t('machineTypes.add')}
            </Button>
          )}
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-secondary-200">
          <FilterBar {...filterBarProps} />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-secondary-200">
          <div className="p-6">
            {!loading && machineTypes.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <Cog className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('machineTypes.empty.title')}</h3>
                <p className="gd-page-sub">{t('machineTypes.empty.description')}</p>
              </div>
            ) : (
              <>
                <Table columns={columns} data={machineTypes} loading={loading} listId="machine-types" emptyMessage={t('machineTypes.empty.title')} />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreateMachineTypeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          refresh();
        }}
      />
      <EditMachineTypeModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelected(null);
        }}
        onSuccess={() => {
          setShowEditModal(false);
          setSelected(null);
          refresh();
        }}
        machineType={selected}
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

export default MachineTypes;
