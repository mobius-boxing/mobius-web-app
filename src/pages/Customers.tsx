import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Plus, Trash2, Edit, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Customer } from '../types';
import { customersApi } from '../services/api';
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
import CreateCustomerModal from '../components/modals/CreateCustomerModal';
import CustomerAvatar from '../components/ui/CustomerAvatar';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { logger } from '../utils/logger';
import { withHistory } from '../components/audit/historyColumn';
import { columnFilterDefs } from '../filters/columnFilters';

const Customers: React.FC = () => {
  const { t } = useTranslation();
  const { has } = usePermissions();
  const canEdit = has('customers.edit');
  const { effectiveCompanyId } = useEffectiveCompany();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const confirmModal = useConfirmModal();

  const fetchCustomers = useCallback((params: Record<string, unknown>) => {
    const fetchParams = effectiveCompanyId ? { ...params, companyId: effectiveCompanyId } : params;
    return customersApi.getCustomers(fetchParams);
  }, [effectiveCompanyId]);

  const getStatusBadgeColor = (isActive: boolean) => {
    return isActive
      ? 'gd-badge-positive'
      : 'gd-badge-negative';
  };

  // Declared ahead of filterDefs/useEntityList so `columnFilterDefs` can read
  // column headers for its labels; the `render` closures reference
  // `handleEdit`/`handleDelete`/`actionLoading`, which only run once Table
  // invokes them — well after those consts are initialized (page-filters lesson).
  const columns = [
    {
      key: 'name',
      header: t('customers.columns.customerName'),
      hideable: false,
      card: 'title' as const,
      render: (value: any, customer: Customer) => (
        <div className="flex items-center">
          <div className="flex-shrink-0 h-10 w-10">
            <CustomerAvatar
              customer={customer}
              className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center"
              textClassName="text-sm font-medium text-primary-600"
            />
          </div>
          <div className="ml-4">
            <div className="font-medium text-secondary-900">{customer.name || t('common.unknownCustomer')}</div>
            {customer.legalName && (
              <div className="text-sm text-secondary-500">{customer.legalName}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'supplierCode',
      header: t('customers.columns.supplierCode'),
      render: (value: any, customer: Customer) => (
        <span className="text-sm text-secondary-900">
          {customer.supplierCode || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'category',
      header: t('customers.columns.category'),
      render: (value: any, customer: Customer) => (
        <span className="text-sm text-secondary-900">
          {customer.categoryName || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'salesPerson',
      header: t('customers.columns.salesPerson'),
      render: (value: any, customer: Customer) => (
        <span className="text-sm text-secondary-900">
          {customer.salesPersonName || t('common.notAvailable')}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('customers.columns.status'),
      render: (value: any, customer: Customer) => (
        <span className={`gd-badge ${getStatusBadgeColor(customer?.active ?? false)}`}>
          {customer?.active ? t('customers.status.active') : t('customers.status.inactive')}
        </span>
      ),
    },
    withHistory('customers', t, {
      key: 'actions',
      header: t('customers.columns.actions'),
      pinned: true,
      card: 'actions' as const,
      render: (value: any, customer: Customer) => (
        <div className="flex items-center space-x-2">
          {canEdit && (
            <ActionButton
              label={t('common.edit')}
              onClick={() => handleEdit(customer)}
              disabled={actionLoading === customer?.uuid || !customer}
            >
              <Edit className="h-4 w-4" />
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton
              label={t('common.delete')}
              tone="danger"
              onClick={() => handleDelete(customer?.uuid)}
              disabled={actionLoading === customer?.uuid || !customer}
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
      searchFilter(t('customers.searchPlaceholder')),
      ...columnFilterDefs('customers', columns, t, { companyId: effectiveCompanyId }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, effectiveCompanyId]
  );

  const {
    filteredData: customers,
    loading,
    hasActiveQuery,
    search,
    filterBarProps,
    refresh,
    paginationProps,
  } = useEntityList<Customer>({
    fetchFn: fetchCustomers,
    searchFields: ['name', 'supplierCode', 'legalName', 'tradeName'],
    filterDefs,
  });

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowEditModal(true);
  };

  const handleDelete = (customerId: string) => {
    confirmModal.showConfirm({
      title: t('confirmModal.deleteTitle'),
      message: t('customers.deleteConfirm'),
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(customerId);
          await customersApi.deleteCustomer(customerId);
          await refresh();
        } catch (error: any) {
          logger.error('Error deleting customer:', error);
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
    setSelectedCustomer(null);
    refresh();
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="gd-page-title">{t('customers.title')}</h1>
            <p className="text-secondary-600">{t('customers.subtitle')}</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('customers.addCustomer')}
            </Button>
          )}
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-secondary-200">
          <FilterBar {...filterBarProps} />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-secondary-200">
          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-medium text-secondary-900">
                {t('customers.allCustomers')} ({customers.length})
              </h2>
            </div>

            {!loading && customers.length === 0 && !hasActiveQuery ? (
              <div className="text-center py-12">
                <UserIcon className="mx-auto h-12 w-12 text-secondary-400" />
                <h3 className="mt-2 text-sm font-medium text-secondary-900">{t('customers.empty.title')}</h3>
                <p className="gd-page-sub">
                  {search ? t('customers.empty.description') : t('customers.empty.noData')}
                </p>
                {!search && canEdit && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      {t('customers.addCustomer')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Table
                 emptyMessage={t('customers.empty.title')}
                  columns={columns}
                  data={customers}
                  loading={loading}
                  listId="customers"
                />
                <Pagination {...paginationProps} />
              </>
            )}
          </div>
        </div>
      </div>

      <CreateCustomerModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />

      <EditCustomerModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedCustomer(null);
        }}
        onSuccess={handleEditSuccess}
        onAvatarChanged={refresh}
        customer={selectedCustomer}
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

export default Customers;
