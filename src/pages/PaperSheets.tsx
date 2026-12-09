import React, { useState, useCallback, useEffect , useMemo } from 'react';
import { Plus, Trash2, Edit, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PaperSheet } from '../types';
import { paperSheetsApi } from '../services/api';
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
import CreatePaperSheetModal from '../components/modals/CreatePaperSheetModal';
import EditPaperSheetModal from '../components/modals/EditPaperSheetModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';

const PaperSheets: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('papers.edit');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPaperSheet, setSelectedPaperSheet] = useState<PaperSheet | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { effectiveCompanyId } = useEffectiveCompany();
  const confirmModal = useConfirmModal();

  const fetchPaperSheets = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return paperSheetsApi.getPaperSheets(fetchParams);
  }, [effectiveCompanyId]);


  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleEdit = (paperSheet: PaperSheet) => {
    setSelectedPaperSheet(paperSheet);
    setShowEditModal(true);
  };

  const handleDelete = (paperSheetId: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('paperSheets.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(paperSheetId);
          await paperSheetsApi.deletePaperSheet(paperSheetId);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting paper sheet:', error);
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
    setSelectedPaperSheet(null);
    refresh();
  };

  const columns = [
    {
      key: 'code',
      header: t('paperSheets.columns.code'),
      hideable: false,
      card: 'title' as const,
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm font-medium text-secondary-900">
          {paperSheet.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'name',
      header: t('paperSheets.columns.name'),
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm text-secondary-900">
          {paperSheet.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: t('paperSheets.columns.supplier'),
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm text-secondary-900">
          {paperSheet.supplier?.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'manufacturer',
      header: t('paperSheets.columns.manufacturer'),
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm text-secondary-900">
          {paperSheet.manufacturer?.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'corrugation',
      header: t('paperSheets.columns.corrugation'),
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm text-secondary-900">
          {paperSheet.corrugation?.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'dimensions',
      header: t('paperSheets.columns.dimensions'),
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm text-secondary-500">
          {paperSheet.length != null && paperSheet.width != null
            ? `${paperSheet.length} x ${paperSheet.width}`
            : t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'minimumStock',
      header: t('paperSheets.columns.minimumStock'),
      render: (value: any, paperSheet: PaperSheet) => (
        <span className="text-sm text-secondary-500">
          {paperSheet.minimumStock != null ? paperSheet.minimumStock : t('common.notAvailable')}
        </span>
      ),
    },
    withHistory('paper_sheets', t, {
      key: 'actions',
      header: t('paperSheets.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, paperSheet: PaperSheet) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('common.edit')}
              onClick={() => handleEdit(paperSheet)}
              disabled={actionLoading === paperSheet?.uuid || !paperSheet}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('common.delete')}
              tone="danger"
              onClick={() => handleDelete(paperSheet?.uuid)}
              disabled={actionLoading === paperSheet?.uuid || !paperSheet}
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
      searchFilter(t('paperSheets.searchPlaceholder')),
      ...columnFilterDefs('paper-sheets', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    filteredData: paperSheets,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    paginationProps,
  } = useEntityList<PaperSheet>({
    fetchFn: fetchPaperSheets,
    searchFields: ['code', 'name', 'description'],
    filterDefs,
  });


  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('paperSheets.title')}</h1>
            <p className="text-secondary-600">{t('paperSheets.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('paperSheets.addPaperSheet')}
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
                {t('paperSheets.allPaperSheets')} ({paperSheets.length})
              </h2>
            </div>

            {!loading && paperSheets.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <FileText className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('paperSheets.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('paperSheets.empty.description') : t('paperSheets.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('paperSheets.addPaperSheet')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('paperSheets.empty.title')}
                  columns={columns}
                  data={paperSheets}
                  loading={loading}
                  listId="paper-sheets"
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreatePaperSheetModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditPaperSheetModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedPaperSheet(null);
        }}
        onSuccess={handleEditSuccess}
        paperSheet={selectedPaperSheet}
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

export default PaperSheets;
