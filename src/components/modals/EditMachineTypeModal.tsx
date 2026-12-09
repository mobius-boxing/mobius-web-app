import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { MachineType, CreateMachineTypeForm } from '../../types';
import { machineTypesApi } from '../../services/api';
import { useModalForm } from '../../hooks/useModalForm';
import { editMachineTypeSchema } from '../../validation/schemas/machineType';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import { ErrorMessage } from '../ui/ErrorMessage';
import { ModalFooter } from '../ui/ModalFooter';
import { localizeApiError } from '../production-tracking/trackingFormat';

/**
 * A disabled checkbox drops out of the submitted values, so a type switched to supplier would keep
 * its stored `convertsToUnits: true` and the API would answer 400 SUPPLIER_CANNOT_CONVERT.
 */
export const supplierSafeConversion = (data: CreateMachineTypeForm): Pick<CreateMachineTypeForm, 'convertsToUnits'> =>
  data.isSupplier ? { convertsToUnits: false } : {};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  machineType: MachineType | null;
}

const EditMachineTypeModal: React.FC<Props> = ({ isOpen, onClose, onSuccess, machineType }) => {
  const { t } = useTranslation();

  const {
    form: { register, handleSubmit: formSubmit, formState: { errors }, reset, watch, setValue },
    loading,
    error,
    handleSubmit,
    handleClose,
  } = useModalForm<CreateMachineTypeForm>({ defaultValues: {}, onSuccess, onClose, schema: editMachineTypeSchema(t) });

  useEffect(() => {
    if (isOpen && machineType) {
      reset({
        name: machineType.name,
        attribute: machineType.attribute ?? '',
        corrugated: machineType.corrugated,
        generatesSheets: machineType.generatesSheets ?? false,
        requiresDie: machineType.requiresDie,
        requiresPlate: machineType.requiresPlate,
        isSupplier: machineType.isSupplier ?? false,
        convertsToUnits: machineType.convertsToUnits ?? false,
      });
    }
  }, [isOpen, machineType, reset]);

  const isSupplier = watch('isSupplier');
  useEffect(() => {
    if (isSupplier) setValue('convertsToUnits', false);
  }, [isSupplier, setValue]);

  const onSubmit = handleSubmit((data) =>
    machineTypesApi
      .updateMachineType(machineType!.uuid, { ...data, ...supplierSafeConversion(data) })
      .catch((err) => localizeApiError(t, err))
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={t('machineTypes.editTitle')}>
      <form onSubmit={formSubmit(onSubmit)} className="space-y-4">
        <ErrorMessage message={error} />
        <div>
          <label className="gd-label">
            {t('machineTypes.name')} *
          </label>
          <Input
            {...register('name')}
            error={errors.name?.message}
          />
        </div>
        <div>
          <label className="gd-label">
            {t('machineTypes.attribute')}
          </label>
          <Input {...register('attribute')} error={errors.attribute?.message as string} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center gap-2 text-sm text-secondary-700">
            <input type="checkbox" {...register('corrugated')} />
            {t('machineTypes.corrugated')}
          </label>
          <label className="flex items-center gap-2 text-sm text-secondary-700">
            <input type="checkbox" {...register('generatesSheets')} />
            {t('machineTypes.generatesSheets')}
          </label>
          <label className="flex items-center gap-2 text-sm text-secondary-700">
            <input type="checkbox" {...register('requiresDie')} />
            {t('machineTypes.requiresDie')}
          </label>
          <label className="flex items-center gap-2 text-sm text-secondary-700">
            <input type="checkbox" {...register('requiresPlate')} />
            {t('machineTypes.requiresPlate')}
          </label>
          <label className="flex items-center gap-2 text-sm text-secondary-700">
            <input type="checkbox" data-testid="machine-type-is-supplier" {...register('isSupplier')} />
            {t('machineTypes.isSupplier')}
          </label>
          <label className={`flex items-center gap-2 text-sm ${isSupplier ? 'text-secondary-400' : 'text-secondary-700'}`}>
            <input type="checkbox" data-testid="machine-type-converts-to-units" disabled={Boolean(isSupplier)} {...register('convertsToUnits')} />
            {t('machineTypes.convertsToUnits')}
          </label>
        </div>
        <ModalFooter onCancel={handleClose} loading={loading} submitText={t('machineTypes.editButton')} />
      </form>
    </Modal>
  );
};

export default EditMachineTypeModal;
