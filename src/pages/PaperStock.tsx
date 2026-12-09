import React, { useState, useCallback, useEffect , useMemo } from 'react';
import { Plus, Trash2, Edit, Package, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { PaperStock } from '../types';
import { paperStockApi } from '../services/api';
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
import CreatePaperStockModal from '../components/modals/CreatePaperStockModal';
import EditPaperStockModal from '../components/modals/EditPaperStockModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import ErrorMessage from '../components/ui/ErrorMessage';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';
import { useReelLabelPrint } from '../components/paper-stock/useReelLabelPrint';

const PaperStockPage: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('paper-stock.edit');
  const { effectiveCompanyId } = useEffectiveCompany();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPaperStock, setSelectedPaperStock] = useState<PaperStock | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const confirmModal = useConfirmModal();
  const printLabels = useReelLabelPrint();
  // A scanned reel label opens /paper-stock/<uuid>: that reel's form over the list.
  const { uuid: scannedReelId } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const [reelNotFound, setReelNotFound] = useState(false);

  const fetchPaperStock = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return paperStockApi.getPaperStock(fetchParams);
  }, [effectiveCompanyId]);


  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const companyParams = effectiveCompanyId ? { companyId: effectiveCompanyId } : undefined;

  useEffect(() => {
    if (!scannedReelId) return;
    let cancelled = false;
    setReelNotFound(false);
    paperStockApi
      .getPaperStockById(scannedReelId, companyParams)
      .then((stock) => {
        if (cancelled) return;
        setSelectedPaperStock(stock);
        setShowEditModal(true);
      })
      .catch((error) => {
        if (cancelled) return;
        logger.error('Error loading scanned reel:', error);
        setReelNotFound(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannedReelId, navigate, effectiveCompanyId]);

  const closeEditModal = () => {
    setShowEditModal(false);
    setSelectedPaperStock(null);
    if (scannedReelId) navigate('/paper-stock', { replace: true });
  };

  const handleEdit = (stock: PaperStock) => {
    setSelectedPaperStock(stock);
    setShowEditModal(true);
  };

  const handleDelete = (stockId: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('paperStock.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(stockId);
          await paperStockApi.deletePaperStock(stockId);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting paper stock:', error);
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const handleCreateSuccess = (created?: PaperStock, printLabel = false) => {
    setShowCreateModal(false);
    refresh();
    if (created && printLabel) {
      paperStockApi
        .getPaperStockById(created.uuid, companyParams)
        .then((reel) => printLabels([reel]))
        .catch((error) => logger.error('Error loading reel for label:', error));
    }
  };

  const handlePrint = async (stock: PaperStock) => {
    try {
      printLabels([await paperStockApi.getPaperStockById(stock.uuid, companyParams)]);
    } catch (error) {
      logger.error('Error loading reel for label:', error);
    }
  };

  const handleEditSuccess = () => {
    closeEditModal();
    refresh();
  };

  const columns = [
    {
      key: 'code',
      header: t('paperStock.columns.code'),
      sortable: true,
      render: (value: string | undefined) => <span className="text-sm font-medium text-secondary-900">{value || t('common.notAvailable')}</span>,
    },
    {
      key: 'paperSupply',
      header: t('paperStock.columns.paperSupply'),
      hideable: false,
      card: 'title' as const,
      render: (value: any, stock: PaperStock) => (
        <span className="text-sm font-medium text-secondary-900">
          {stock.paperSupply?.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'warehouse',
      header: t('paperStock.columns.warehouse'),
      render: (value: any, stock: PaperStock) => (
        <span className="text-sm text-secondary-900">
          {stock.warehouse?.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: t('paperStock.columns.supplier'),
      render: (value: any, stock: PaperStock) => (
        <span className="text-sm text-secondary-900">
          {stock.supplier?.code || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'manufacturer',
      header: t('paperStock.columns.manufacturer'),
      render: (value: any, stock: PaperStock) => (
        <span className="text-sm text-secondary-900">
          {stock.manufacturer?.name || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'dimensions',
      header: t('paperStock.columns.dimensions'),
      render: (value: any, stock: PaperStock) => (
        <span className="text-sm text-secondary-500">
          {stock.weight != null ? `${stock.weight} kg` : ''}
          {stock.diameter != null ? ` / ${stock.diameter} mm` : ''}
          {stock.width != null ? ` / ${stock.width} mm` : ''}
          {!stock.weight && !stock.diameter && !stock.width ? t('common.notAvailable') : ''}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: t('paperStock.columns.createdAt'),
      render: (value: string | undefined) => <span className="text-sm text-secondary-500">{value ? new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(value)) : t('common.notAvailable')}</span>,
    },
    {
      key: 'price',
      header: t('paperStock.columns.price'),
      render: (value: any, stock: PaperStock) => (
        <span className="text-sm text-secondary-500">
          {stock.price != null ? `$${stock.price.toFixed(2)}` : t('common.notAvailable')}
        </span>
      ),
    },
    withHistory('paper_stock', t, {
      key: 'actions',
      header: t('paperStock.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, stock: PaperStock) => (
        <div className="flex items-center space-x-2">
          <ActionButton label={t('paperStock.printLabel')} onClick={() => handlePrint(stock)} disabled={!stock}>
            <Printer className="h-4 w-4" />
          </ActionButton>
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
      searchFilter(t('paperStock.searchPlaceholder')),
      ...columnFilterDefs('paper-stock', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    filteredData: paperStock,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    paginationProps,
    sortBy,
    sortOrder,
    setSort,
  } = useEntityList<PaperStock>({
    fetchFn: fetchPaperStock,
    searchFields: ['comments', 'code', 'barcode', 'deliveryNote'],
    filterDefs,
  });


  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('paperStock.title')}</h1>
            <p className="text-secondary-600">{t('paperStock.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('paperStock.addPaperStock')}
            </Button>
          )}
        </div>

        {reelNotFound && <ErrorMessage message={t('paperStock.reelNotFound')} />}

        <div className="bg-white p-4 rounded-lg shadow-sm border border-secondary-200">
          <FilterBar {...filterBarProps} />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-secondary-200">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-secondary-900">
                {t('paperStock.allPaperStock')} ({paperStock.length})
              </h2>
              <Button variant="secondary" onClick={() => printLabels(paperStock)} disabled={paperStock.length === 0}>
                <Printer className="h-4 w-4 mr-2" />
                {t('paperStock.printLabels', { count: paperStock.length })}
              </Button>
            </div>

            {!loading && paperStock.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <Package className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('paperStock.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('paperStock.empty.description') : t('paperStock.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('paperStock.addPaperStock')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('paperStock.empty.title')}
                  columns={columns}
                  data={paperStock}
                  loading={loading}
                  listId="paper-stock"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={setSort}
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreatePaperStockModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditPaperStockModal
        isOpen={showEditModal}
        onClose={closeEditModal}
        onSuccess={handleEditSuccess}
        paperStock={selectedPaperStock}
        readOnly={!canEdit}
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

export default PaperStockPage;
