export interface User {
  id: string;
  uuid: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'member' | 'admin' | 'superAdmin';
  roleUuid: string | null;
  roleName: string | null;
  companyId?: string;
  companyName?: string;
  companyIsTerminadora?: boolean;
  companyProduct?: 'full' | 'lite';
  avatarUuid?: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  uuid: string;
  name: string;
  description?: string;
  isActive: boolean;
  product?: 'full' | 'lite';
  isTerminadora?: boolean;
  slug?: string;
  /** `{}` when the company never set branding. */
  branding?: { displayName?: string | null; logoFileUuid?: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface Invitation {
  id: string;
  email: string;
  role: 'member' | 'admin';
  roleUuid?: string | null;
  roleName?: string | null;
  companyId: string;
  companyName?: string;
  inviterName?: string;
  inviterEmail?: string;
  expiresAt: string;
  isUsed: boolean;
  createdAt: string;
}

export interface PendingInvitation {
  uuid: string;
  email: string;
  role: 'member' | 'admin' | 'superAdmin';
  roleUuid: string | null;
  roleName: string | null;
  expiresAt: string;
  createdAt: string;
  isExpired: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  uuid: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'member' | 'admin' | 'superAdmin';
  companyId?: string;
  companyName?: string;
  /** From `companies.isTerminadora`; drives the Cotizaciones / Programas / Seguimiento nav (D-72). */
  companyIsTerminadora?: boolean;
  companyProduct?: 'full' | 'lite';
  avatarUuid?: string | null;
  /** Assigned role identity returned by `/api/auth/me`; null for superAdmins and legacy users. */
  roleUuid: string | null;
  /** Assigned role name returned by `/api/auth/me`; null while the API has no role assignment. */
  roleName: string | null;
  /** RBAC permission codes granted via the user's role (empty when no role assigned). */
  permissions?: string[];
  /** This browser's device approval, as reported by `GET /auth/me`. Always null for admin/superAdmin. */
  device?: DeviceSession | null;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
  device: DeviceSession | null;
}

export type DeviceStatus = 'pending' | 'approved' | 'revoked';

/**
 * What a user learns about their own device. `token` is the raw device secret
 * and arrives exactly once, in the login/accept-invitation response that issued
 * it.
 */
export interface DeviceSession {
  uuid: string;
  status: DeviceStatus;
  requestedAt: string;
  approvedAt: string | null;
  revokedAt: string | null;
  token?: string;
}

export interface UserRef {
  uuid: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface UserDevice {
  uuid: string;
  status: DeviceStatus;
  userAgent: string | null;
  requestIp: string | null;
  requestedAt: string;
  approvedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: UserRef;
  approvedBy: UserRef | null;
  revokedBy: UserRef | null;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code?: string;
  statusCode: number;
  details?: Array<{ field: string; message: string }>;
}

export interface CreateCompanyForm {
  name: string;
  description?: string;
}

export interface InviteUserForm {
  email: string;
  role: 'member' | 'admin';
  companyId?: string;
}

export interface InviteUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  role: 'member' | 'admin' | 'superAdmin';
  companyId?: string;
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  role: 'member' | 'admin' | 'superAdmin';
  isActive: boolean;
  companyId?: string;
  password?: string;
}

export interface InviteCompanyUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  roleUuid: string;
  /** superAdmin only: the API takes the company from the JWT for everyone else. */
  companyId?: string;
}

export interface CreateCompanyUserRequest extends InviteCompanyUserRequest {
  password: string;
}

export interface AcceptInvitationForm {
  firstName: string;
  lastName: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface NavItem {
  id: string;
  label: string;
  path?: string;
  externalUrl?: string;
  icon: string;
  permission?: string | string[];
  allowReadOnly?: boolean;
  roles?: string[];
  children?: NavItem[];
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  usersByRole: { role: string; count: number }[];
  recentInvitations: number;
}

export interface CompanyStats {
  totalCompanies: number;
  activeCompanies: number;
  companiesWithUsers: number;
  averageUsersPerCompany: number;
}

export interface InvitationStats {
  totalInvitations: number;
  pendingInvitations: number;
  acceptedInvitations: number;
  expiredInvitations: number;
}

export interface CustomerCategory {
  id: string;
  uuid: string;
  name: string;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInfo {
  role: string;
  name: string;
  phone: string;
  altPhone?: string;
  mobile?: string;
  email?: string;
  notes?: string;
}

/** @deprecated legacy jsonb shape — delivery locations are a real resource now (DeliveryLocationRecord). */
export interface DeliveryLocation {
  code: string;
  address: string;
  availableTimes?: string;
  lat?: string;
  lon?: string;
  deliveryZone?: string;
}

export interface DeliveryZone {
  uuid: string;
  code?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateDeliveryZoneForm {
  code?: string;
  description?: string;
}

/** A delivery location row from /api/delivery-locations (module 16). */
export interface DeliveryLocationRecord {
  uuid: string;
  address?: string;
  schedule?: string;
  latitude?: number | null;
  longitude?: number | null;
  externalSystemCode?: string;
  deliveryZone?: { uuid: string; code?: string; description?: string } | null;
  customer?: { uuid: string; name?: string } | null;
  createdAt?: string;
  updatedAt?: string;
  isCustomerAddress?: boolean;
}

export interface CreateDeliveryLocationForm {
  customerUuid: string;
  address?: string;
  schedule?: string;
  latitude?: number;
  longitude?: number;
  externalSystemCode?: string;
  deliveryZoneUuid: string;
}

export type CustomerDeliveryLocationInput = Omit<CreateDeliveryLocationForm, 'customerUuid'>;

export interface DeliveryDay {
  day: string;
  from: string;
  to: string;
}

export interface Customer {
  id: string;
  uuid: string;
  companyId: string;
  name: string;
  supplierCode?: string;
  salesPersonId?: string;
  salesPersonName?: string;
  categoryId?: string;
  categoryName?: string;
  active: boolean;
  legalName?: string;
  legalCode?: string;
  address?: string;
  tradeName?: string;
  code?: string;
  dispatchable?: boolean;
  notes?: string;
  excludeLogoOnLabels?: boolean;
  requiresQualityCertificate?: boolean;
  avatarUuid?: string | null;
  contacts: ContactInfo[];
  createdAt: string;
  updatedAt: string;
  // Related objects with UUIDs (from getCustomerWithDetails)
  category?: CustomerCategory;
  salesPerson?: User;
  company?: Company;
}

export interface CreateCustomerCategoryForm {
  name: string;
  companyId?: string;
}

export interface CreateCustomerForm {
  name: string;
  supplierCode?: string;
  salesPersonId?: string;
  categoryId?: string;
  active?: boolean;
  legalName?: string;
  legalCode?: string;
  address?: string;
  tradeName?: string;
  code?: string;
  dispatchable?: boolean;
  notes?: string;
  excludeLogoOnLabels?: boolean;
  requiresQualityCertificate?: boolean;
  contacts?: ContactInfo[];
  companyId?: string;
  deliveryLocations?: CustomerDeliveryLocationInput[];
}

export interface PaperType {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaperTypeForm {
  code: string;
  description?: string;
}

export interface FluteType {
  uuid: string;
  code: string;
  description?: string;
  fluteFactor?: number;
  length?: number;
  width?: number;
  height?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFluteTypeForm {
  code: string;
  description?: string;
  fluteFactor?: number;
  length?: number;
  width?: number;
  height?: number;
}

export interface FlapType {
  uuid: string;
  code: string;
  description?: string;
  companyId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFlapTypeForm {
  code: string;
  description?: string;
  companyId?: string;
}

export interface ProductType {
  uuid: string;
  code: string;
  name: string;
  companyId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductTypeForm {
  code: string;
  name: string;
  companyId?: string;
}

export interface BoxType {
  uuid: string;
  code: string;
  name: string;
  companyId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBoxTypeForm {
  code: string;
  name: string;
  companyId?: string;
}

export interface PaperClass {
  uuid: string;
  code: string;
  name: string;
  papers?: string[]; // Array of paper supply UUIDs
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaperClassForm {
  code: string;
  name: string;
  papers?: string[]; // Array of paper supply UUIDs
}

// SECURITY: No numeric IDs - only UUIDs exposed to frontend
export interface CorrugationClass {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCorrugationClassForm {
  code: string;
  description?: string;
}

// SECURITY: No numeric IDs - only UUIDs exposed to frontend
/** One Capa row of a Corrugation (as returned by GET /corrugation/:uuid). */
export interface CorrugationLayer {
  uuid?: string;
  position: number;
  isLiner: boolean;
  paperClass?: { uuid: string; code?: string; name?: string; description?: string } | null;
  fluteType?: { uuid: string; code?: string; description?: string } | null;
}

/** One Capa row as sent on create/update. */
export interface CorrugationLayerInput {
  /** Server-assigned; present only on layers loaded from the API. Sent back on
   * save so the backend diffs the collection instead of rewriting it. */
  uuid?: string;
  position: number;
  isLiner: boolean;
  paperClassUuid?: string;
  fluteTypeUuid?: string;
}

export interface Corrugation {
  uuid: string;
  code: string;
  description?: string;
  theoreticalGrammage?: number;
  suggestedWidth?: number;
  caliper?: number;
  // Related object with UUID (not numeric foreign key)
  corrugationClass?: CorrugationClass;
  layers?: CorrugationLayer[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCorrugationForm {
  code: string;
  description?: string;
  theoreticalGrammage?: number;
  suggestedWidth?: number;
  caliper?: number;
  // Use UUID to reference corrugation class, not numeric ID
  corrugationClassUuid?: string;
  layers?: CorrugationLayerInput[];
}

export interface FinishedGood {
  uuid: string;
  code?: string;
  name: string;
  description?: string;
  minimumStock?: number | null;
  supplier?: { uuid: string; name?: string; code?: string } | null;
  manufacturer?: { uuid: string; name?: string; code?: string } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateFinishedGoodForm {
  code?: string;
  name: string;
  description?: string;
  supplierUuid?: string;
  manufacturerUuid?: string;
  minimumStock?: number;
}

export const PRODUCT_APPROVAL_STATUSES = ['pending', 'approved', 'cancelled'] as const;
export type ProductApprovalStatus = (typeof PRODUCT_APPROVAL_STATUSES)[number];

/** Nested reference shapes the way `GET /product/:uuid` embeds them. */
export interface ProductCorrugationRef {
  uuid: string;
  code?: string;
  theoreticalGrammage?: number | null;
}
export interface ProductRouteRef {
  uuid: string;
  name?: string;
  isGlobal?: boolean;
}
export interface ProductCodedRef {
  uuid: string;
  code?: string | null;
  name?: string | null;
}
export interface ProductModelRef {
  uuid: string;
  code?: string | null;
  description?: string;
}

/**
 * 1:1 projection of `GET /product/:uuid` `data` (model.md §API contracts).
 * `parts` folded onto `products` (D-1): every production-recipe column that
 * used to live on a part is now a scalar or nested ref here.
 */
export interface Product {
  uuid: string;
  code: string;
  clientCode?: string | null;
  description?: string | null;
  revision: number;
  vip: boolean;
  technicalSheetFileUuid?: string | null;
  blueprintFileUuid?: string | null;
  sketchFileUuid?: string | null;
  imageFileUuid?: string | null;
  productApprovalAt?: string | null;
  productApprovalBy?: string | null;
  productCancellationAt?: string | null;
  productCancellationBy?: string | null;
  approvalStatus: ProductApprovalStatus;

  boxLength?: number | null;
  boxWidth?: number | null;
  boxHeight?: number | null;
  externalLength?: number | null;
  externalWidth?: number | null;
  externalHeight?: number | null;
  sheetLength?: number | null;
  sheetWidth?: number | null;
  additionalSheetLength?: number | null;
  preferredWidth?: number | null;
  flap?: number | null;
  lowerFlap?: number | null;
  upperFlap?: number | null;
  flapOverlap?: number | null;
  corrugationScoreLines?: string | null;
  printScoreLines?: string | null;
  symmetricScoreLines: boolean;
  colorCount?: number | null;
  printSides?: number | null;
  inks?: string | null;
  labelsPerPallet?: number | null;
  labelText?: string | null;
  boxesPerPackage?: number | null;
  packagesPerPallet?: number | null;
  packagesPerLevel?: number | null;
  levelsPerPallet?: number | null;
  printCode: boolean;
  printDate: boolean;
  printRecyclable: boolean;
  printWarranty: boolean;
  printLogo: boolean;
  printNationalIndustry: boolean;
  printExport: boolean;
  compressionTest?: number | null;
  burstTest?: number | null;
  cobbTest?: number | null;
  ect?: number | null;
  grammage?: number | null;
  lengthUpperTolerance?: number | null;
  lengthLowerTolerance?: number | null;
  widthUpperTolerance?: number | null;
  widthLowerTolerance?: number | null;
  overrunPercentage?: number | null;
  underrunPercentage?: number | null;
  corrugationOverproduction?: number | null;
  allowsRotation: boolean;
  allowsPartialRotation: boolean;
  mandatoryRotation: boolean;
  boxSurface?: number | null;
  boxWeight?: number | null;
  averageWeight?: number | null;
  allowsGluing: boolean;
  claspClosure?: string | null;
  associatedQuantity?: number | null;
  foodSafetyNumber?: string | null;
  blueprintRef?: string | null;
  notes?: string | null;
  quotingNotes?: string | null;
  registeredAt?: string | null;
  partLegacyId?: number | null;

  /** Computed, never persisted (I-8). */
  effectiveGrammage?: number | null;
  sheetSurface?: number | null;

  customer?: { uuid: string; name?: string | null; code?: string | null } | null;
  productType?: ProductType | null;
  boxType?: BoxType | null;
  corrugation?: ProductCorrugationRef | null;
  productionRoute?: ProductRouteRef | null;
  palletization?: ProductCodedRef | null;
  model?: ProductModelRef | null;
  flapType?: ProductCodedRef | null;
  glueType?: ProductCodedRef | null;
  strappingType?: ProductCodedRef | null;
  traceType?: ProductCodedRef | null;
  complement?: ProductCodedRef | null;

  createdAt: string;
  updatedAt: string;
}

/**
 * `POST`/`PUT /product` flat body (model.md §API contracts): every key maps
 * 1:1 to a `products` column of the same name. Read-only keys (`boxWeight`,
 * `approvalStatus`, `effectiveGrammage`, `sheetSurface`, nested refs, …) are
 * never part of this type — the form never round-trips them into a save.
 */
export interface CreateProductForm {
  code: string;
  clientCode?: string;
  customerId: string;
  description?: string;
  revision?: number;
  vip?: boolean;
  productTypeId?: string | null;
  boxTypeId?: string | null;
  technicalSheetFileUuid?: string | null;
  blueprintFileUuid?: string | null;
  sketchFileUuid?: string | null;
  imageFileUuid?: string | null;
  // superAdmin operating-as: resolved by the backend; ignored for regular users.
  companyId?: string;

  corrugationUuid?: string | null;
  modelUuid?: string | null;
  productionRouteUuid?: string | null;
  palletizationUuid?: string | null;
  flapTypeUuid?: string | null;
  glueTypeUuid?: string | null;
  strappingTypeUuid?: string | null;
  traceTypeUuid?: string | null;
  complementUuid?: string | null;

  externalLength?: number;
  externalWidth?: number;
  externalHeight?: number;
  boxLength?: number;
  boxWidth?: number;
  boxHeight?: number;
  sheetLength?: number;
  sheetWidth?: number;
  additionalSheetLength?: number;
  preferredWidth?: number;
  flap?: number;
  lowerFlap?: number;
  upperFlap?: number;
  flapOverlap?: number;
  corrugationScoreLines?: string;
  printScoreLines?: string;
  symmetricScoreLines?: boolean;
  colorCount?: number;
  printSides?: number;
  inks?: string;
  labelsPerPallet?: number;
  labelText?: string;
  /** Integer >= 1, or null to clear (model.md §API contracts 2). */
  boxesPerPackage?: number | null;
  packagesPerPallet?: number | null;
  packagesPerLevel?: number | null;
  levelsPerPallet?: number | null;
  printCode?: boolean;
  printDate?: boolean;
  printRecyclable?: boolean;
  printWarranty?: boolean;
  printLogo?: boolean;
  printNationalIndustry?: boolean;
  printExport?: boolean;
  compressionTest?: number;
  burstTest?: number;
  cobbTest?: number;
  ect?: number;
  grammage?: number;
  lengthUpperTolerance?: number;
  lengthLowerTolerance?: number;
  widthUpperTolerance?: number;
  widthLowerTolerance?: number;
  overrunPercentage?: number;
  underrunPercentage?: number;
  corrugationOverproduction?: number;
  allowsRotation?: boolean;
  allowsPartialRotation?: boolean;
  mandatoryRotation?: boolean;
  boxSurface?: number;
  averageWeight?: number;
  allowsGluing?: boolean;
  claspClosure?: string;
  associatedQuantity?: number;
  foodSafetyNumber?: string;
  blueprintRef?: string;
  notes?: string;
  quotingNotes?: string;
  registeredAt?: string | null;
}

/**
 * The fields `POST /product/calculate` accepts (D-19, D-11 + fefco-sheet-calculation):
 * the 8 cascade fields plus the model-driven trio (`flap`/Chapetón,
 * `mandatoryRotation`, `model` — the model select changed, `value` ignored).
 */
export type ProductCalculateField =
  | 'boxLength'
  | 'boxWidth'
  | 'boxHeight'
  | 'externalLength'
  | 'externalWidth'
  | 'externalHeight'
  | 'boxSurface'
  | 'grammage'
  | 'flap'
  | 'lowerFlap'
  | 'upperFlap'
  | 'flapOverlap'
  | 'additionalSheetLength'
  | 'mandatoryRotation'
  | 'model';

/** The calculable keys the endpoint reads (`ICalculableProduct` context, `values`). */
export interface ProductCalculableValues {
  boxLength?: number | null;
  boxWidth?: number | null;
  boxHeight?: number | null;
  externalLength?: number | null;
  externalWidth?: number | null;
  externalHeight?: number | null;
  boxSurface?: number | null;
  boxWeight?: number | null;
  grammage?: number | null;
  sheetLength?: number | null;
  sheetWidth?: number | null;
  additionalSheetLength?: number | null;
  flap?: number | null;
  lowerFlap?: number | null;
  upperFlap?: number | null;
  flapOverlap?: number | null;
  corrugationScoreLines?: string | null;
  printScoreLines?: string | null;
  mandatoryRotation?: boolean;
}

export interface ProductCalculateRequest {
  corrugationUuid: string;
  /** Company-scoped (404 for another tenant's); absent/null → flute-only cascade. */
  modelUuid?: string | null;
  field: ProductCalculateField;
  value: number | boolean | null;
  values: ProductCalculableValues;
}

/** Exactly what the endpoint returns — today's 10 keys + the 6 sheet/flap/score-line additions. */
export interface ProductCalculateResult {
  boxLength?: number | null;
  boxWidth?: number | null;
  boxHeight?: number | null;
  externalLength?: number | null;
  externalWidth?: number | null;
  externalHeight?: number | null;
  boxSurface?: number | null;
  boxWeight?: number | null;
  grammage?: number | null;
  effectiveGrammage?: number | null;
  sheetLength?: number | null;
  sheetWidth?: number | null;
  lowerFlap?: number | null;
  upperFlap?: number | null;
  corrugationScoreLines?: string | null;
  printScoreLines?: string | null;
}

export interface Manufacturer {
  id: string;
  uuid: string;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateManufacturerForm {
  code: string;
  name: string;
}

export interface Supplier {
  id: string;
  uuid: string;
  code: string;
  suppliesSheets: boolean;
  suppliesElaborated: boolean;
  suppliesConsumables: boolean;
  suppliesPaper: boolean;
  suppliesTooling: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierForm {
  code: string;
  suppliesSheets?: boolean;
  suppliesElaborated?: boolean;
  suppliesConsumables?: boolean;
  suppliesPaper?: boolean;
  suppliesTooling?: boolean;
}

export interface Warehouse {
  id: string;
  uuid: string;
  name: string;
  gridRows?: number;
  gridCols?: number;
  companyId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWarehouseForm {
  name: string;
  gridRows?: number;
  gridCols?: number;
  companyId?: string;
}

export interface WarehouseLocation {
  uuid: string;
  warehouseUuid: string;
  row: number;
  col: number;
  status: 'active' | 'inactive';
  locationType: 'storage' | 'receiving' | 'shipping' | 'quarantine' | 'wip';
  locationCode: string;
  capacity?: {
    maxWeight?: number;
    maxVolume?: number;
    maxPallets?: number;
    unit?: string;
  };
  metadata?: any;
  createdAt: string;
  updatedAt: string;
}

export interface BatchUpdateLocation {
  row: number;
  col: number;
  status?: string;
  locationType?: string;
  locationCode?: string;
  capacity?: any;
  metadata?: any;
}

export interface PaperSupply {
  uuid: string;
  code: string;
  description?: string;
  name: string;
  manufacturerId?: string;
  manufacturerName?: string; // Deprecated: use manufacturer.name instead
  manufacturer?: Manufacturer;
  supplierId?: string;
  supplierCode?: string; // Deprecated: use supplier.code instead
  supplier?: Supplier;
  paperTypeId?: string;
  paperType?: PaperType;
  grammage?: number;
  price?: number;
  color?: string;
  fscTypeId?: number | null;
  /** Nested FSC type (uuid-keyed) — the edit form preselects from this. */
  fscType?: { uuid: string; code?: string | null; description?: string | null } | null;
  /** Corrected shape: Procusto paper min-stock is one roll spec (kg + mm). */
  minimumStock?: {
    weightKg?: number | null;
    diameterMm?: number | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaperSupplyForm {
  code: string;
  description?: string;
  name: string;
  manufacturerId?: string;
  supplierId?: string;
  paperTypeId?: string;
  grammage?: number;
  price?: number;
  color?: string;
  /** FSC type uuid — resolved to a numeric id by the API (manufacturerId convention). */
  fscTypeId?: string;
  minimumStockWeightKg?: number;
  minimumStockDiameterMm?: number;
}

export interface PaperSheet {
  uuid: string;
  code: string;
  name: string;
  description?: string;
  minimumStock?: number;
  length?: number;
  width?: number;
  supplier?: Supplier;
  manufacturer?: Manufacturer;
  corrugation?: Corrugation;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaperSheetForm {
  code: string;
  name: string;
  description?: string;
  supplierId?: string;
  manufacturerId?: string;
  corrugationId?: string;
  minimumStock?: number;
  length?: number;
  width?: number;
}

export interface PaperStock {
  uuid: string;
  code?: string;
  barcode?: string;
  deliveryNote?: string | null;
  warehouseLocationId?: number;
  comments?: string;
  price?: number;
  weight?: number;
  diameter?: number;
  width?: number;
  warehouse?: Warehouse;
  warehouseLocation?: WarehouseLocation;
  supplier?: Supplier;
  manufacturer?: Manufacturer;
  paperSupply?: PaperSupply;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaperStockForm {
  warehouseId: string;
  warehouseLocationId?: string;
  supplierId?: string;
  manufacturerId?: string;
  paperSupplyId: string;
  comments?: string;
  price?: number;
  weight?: number;
  diameter?: number;
  width?: number;
  barcode?: string;
  deliveryNote?: string;
}

export interface SheetStock {
  uuid: string;
  comments?: string;
  price?: number;
  quantity: number;
  warehouse?: Warehouse;
  warehouseLocation?: WarehouseLocation;
  supplier?: Supplier;
  manufacturer?: Manufacturer;
  paperSheet?: PaperSheet;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSheetStockForm {
  warehouseId: string;
  warehouseLocationId?: string;
  supplierId?: string;
  manufacturerId?: string;
  paperSheetId: string;
  comments?: string;
  price?: number;
  quantity: number;
}

export interface LocationStock {
  locationUuid: string;
  locationCode: string;
  row: number;
  col: number;
  locationType: string;
  paperStock: PaperStock[];
  sheetStock: SheetStock[];
  consumableStock: ConsumableStock[];
  toolingStock: ToolingStock[];
  totalItems: number;
}

export interface WarehouseStockResponse {
  warehouse: Warehouse;
  locations: LocationStock[];
  unassignedPaperStock: PaperStock[];
  unassignedSheetStock: SheetStock[];
  unassignedConsumableStock: ConsumableStock[];
  unassignedToolingStock: ToolingStock[];
  totalPaperStock: number;
  totalSheetStock: number;
  totalConsumableStock: number;
  totalToolingStock: number;
}

export interface ToolingType {
  uuid: string;
  code: string;
  name: string;
  description?: string;
  automaticConsumption?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateToolingTypeForm {
  code: string;
  name: string;
  description?: string;
  automaticConsumption?: boolean;
}

export interface Tooling {
  uuid: string;
  code?: string;
  name: string;
  description?: string;
  minimumStock?: number;
  manufacturer?: Manufacturer;
  supplier?: Supplier;
  toolingType?: ToolingType;
  createdAt: string;
  updatedAt: string;
}

export interface CreateToolingForm {
  code?: string;
  name: string;
  description?: string;
  manufacturerUuid?: string;
  supplierUuid?: string;
  minimumStock?: number;
  toolingTypeUuid: string;
}

export interface ConsumableType {
  uuid: string;
  code: string;
  name: string;
  autoConsumption?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateConsumableTypeForm {
  code: string;
  name: string;
  autoConsumption?: boolean;
}

export interface ConsumableSupply {
  uuid: string;
  code: string;
  name: string;
  description?: string;
  supplier?: Supplier;
  manufacturer?: Manufacturer;
  consumableType?: ConsumableType;
  location?: string;
  /** Free text by design (Procusto stores strings like "15-07-22"). */
  expiry?: string;
  minimumStock?: number | null;
  colorId?: number | null;
  /** Nested color (uuid-keyed) — the edit form preselects from this. */
  color?: { uuid: string; code?: string | null; name?: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateConsumableSupplyForm {
  code: string;
  name: string;
  description?: string;
  supplierUuid?: string;
  manufacturerUuid?: string;
  consumableTypeUuid: string;
  location?: string;
  expiry?: string;
  minimumStock?: number;
  colorUuid?: string;
}

export interface ToolingStock {
  uuid: string;
  comments?: string;
  price?: number;
  quantity: number;
  warehouse?: Warehouse;
  warehouseLocation?: WarehouseLocation;
  supplier?: Supplier;
  manufacturer?: Manufacturer;
  tooling?: Tooling;
  createdAt: string;
  updatedAt: string;
}

export interface CreateToolingStockForm {
  warehouseUuid: string;
  warehouseLocationUuid?: string;
  supplierUuid?: string;
  manufacturerUuid?: string;
  toolingUuid: string;
  comments?: string;
  price?: number;
  quantity: number;
}

export interface GlueType {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGlueTypeForm {
  code: string;
  description?: string;
  companyId?: string;
}

export interface ColorType {
  uuid: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateColorTypeForm {
  name: string;
  description?: string;
  companyId?: string;
}

export interface Color {
  uuid: string;
  code: string;
  name?: string;
  description?: string;
  observations?: string;
  tonality?: number | null;
  colorTypeId?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateColorForm {
  code: string;
  name?: string;
  description?: string;
  observations?: string;
  tonality?: number;
  colorTypeUuid?: string;
  companyId?: string;
}

export interface FscType {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFscTypeForm {
  code: string;
  description?: string;
  companyId?: string;
}

export interface StrappingType {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStrappingTypeForm {
  code: string;
  description?: string;
  companyId?: string;
}

export interface Complement {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateComplementForm {
  code: string;
  description?: string;
  companyId?: string;
}

export interface TraceType {
  uuid: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTraceTypeForm {
  code: string;
  description?: string;
  companyId?: string;
}

export interface ConsumableStock {
  uuid: string;
  comments?: string;
  price?: number;
  quantity: number;
  warehouse?: Warehouse;
  warehouseLocation?: WarehouseLocation;
  supplier?: Supplier;
  manufacturer?: Manufacturer;
  consumableSupply?: ConsumableSupply;
  createdAt: string;
  updatedAt: string;
}

export interface CreateConsumableStockForm {
  warehouseUuid: string;
  warehouseLocationUuid?: string;
  supplierUuid?: string;
  manufacturerUuid?: string;
  consumableSupplyUuid: string;
  comments?: string;
  price?: number;
  quantity: number;
}
// ── RBAC (module 02) ──────────────────────────────────────────────────────────

export interface Role {
  uuid: string;
  name: string;
  /** 'admin' | 'member' for the two system roles, null for a custom role. */
  systemKey: 'admin' | 'member' | null;
  /** Admin's grants are locked (no rename, no grant edits, no delete). */
  isProtected: boolean;
  /** Computed by the API: users with this roleId. */
  userCount: number;
  /** Populated by GET /roles/:uuid only. */
  permissionCodes?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoleForm {
  name: string;
}

export interface Permission {
  uuid: string;
  code: string;
  /** Legacy Spanish gate-key name (display). */
  name: string;
  description?: string;
  readOnly: boolean;
  area?: string;
  deprecated?: boolean;
}

// ── Files (module 01) ─────────────────────────────────────────────────────────

export interface FileRecord {
  uuid: string;
  originalName: string;
  description?: string | null;
  contentType?: string | null;
  sizeBytes?: number | null;
  createdAt?: string;
}

export interface PalletType {
  uuid: string;
  code?: string | null;
  description?: string | null;
  length?: number | null;
  width?: number | null;
  weight?: number | null;
  height?: number | null;
  createdAt?: string;
}

export interface CreatePalletTypeForm {
  code?: string;
  description?: string;
  length?: number;
  width?: number;
  weight?: number;
  height?: number;
}

export interface Palletization {
  uuid: string;
  code?: string | null;
  name: string;
  description?: string | null;
  boxesPerPackage: number;
  packagesPerLevel: number;
  levelsPerPallet: number;
  additionalPackages: number;
  sheetsPerPallet: number;
  maxPalletHeight?: number | null;
  surface?: number | null;
  stackingType?: string | null;
  observations?: string | null;
  technicalFileUuid?: string | null;
  imageFileUuid?: string | null;
  boxesPerPallet?: number;
  palletType?: PalletType | null;
  createdAt?: string;
}

export interface CreatePalletizationForm {
  code?: string;
  name: string;
  description?: string;
  boxesPerPackage?: number;
  packagesPerLevel?: number;
  levelsPerPallet?: number;
  additionalPackages?: number;
  sheetsPerPallet?: number;
  maxPalletHeight?: number;
  surface?: number;
  stackingType?: string;
  observations?: string;
  technicalFileUuid?: string | null;
  imageFileUuid?: string | null;
  palletTypeUuid?: string;
}

// ── Models (module 08 — box models + formula engine) ─────────────────────────

export interface ModelTextOnImage {
  x: number;
  y: number;
  texto: string;
  campo: string;
}

export interface Model {
  uuid: string;
  code?: string | null;
  description: string;
  sheetLengthFormula?: string | null;
  sheetWidthFormula?: string | null;
  corrugationScoreLineFormulas?: string | null;
  printScoreLineFormulas?: string | null;
  lowerFlapFormula?: string | null;
  upperFlapFormula?: string | null;
  externalLengthDeltaFormula?: string | null;
  externalWidthDeltaFormula?: string | null;
  externalHeightDeltaFormula?: string | null;
  boxSurfaceFormula?: string | null;
  imageFileUuid?: string | null;
  textsOnImage?: ModelTextOnImage[];
  flapTypeUuid?: string | null;
  complementUuid?: string | null;
  flapType?: { uuid: string; code?: string | null; description?: string | null } | null;
  complement?: { uuid: string; code?: string | null; description?: string | null } | null;
  createdAt?: string;
}

export interface CreateModelForm {
  code: string;
  description: string;
  sheetLengthFormula?: string | null;
  sheetWidthFormula?: string | null;
  corrugationScoreLineFormulas?: string | null;
  printScoreLineFormulas?: string | null;
  lowerFlapFormula?: string | null;
  upperFlapFormula?: string | null;
  externalLengthDeltaFormula?: string | null;
  externalWidthDeltaFormula?: string | null;
  externalHeightDeltaFormula?: string | null;
  boxSurfaceFormula?: string | null;
  imageFileUuid?: string | null;
  textsOnImage?: ModelTextOnImage[];
  flapTypeUuid?: string | null;
  complementUuid?: string | null;
  companyId?: string;
}

export interface FormulaReference {
  parameters: { name: string; label: string; example: number }[];
  functions: { name: string; signature: string; description: string }[];
  operators: { symbol: string; description: string }[];
}

export interface FormulaTestResult {
  ok: boolean;
  error?: string;
  exampleValue?: number | null;
  exampleValueText?: string;
}

// ── Machines (module 14 lite) ────────────────────────────────────────────────

export interface MachineType {
  uuid: string;
  name: string;
  location?: number | null;
  requiresDie: boolean;
  requiresPlate: boolean;
  attribute?: string | null;
  corrugated: boolean;
  generatesSheets?: boolean | null;
  isSupplier: boolean;
  convertsToUnits: boolean;
  createdAt?: string;
}

export interface CreateMachineTypeForm {
  name: string;
  location?: number;
  requiresDie?: boolean;
  requiresPlate?: boolean;
  attribute?: string;
  corrugated?: boolean;
  generatesSheets?: boolean;
  isSupplier?: boolean;
  convertsToUnits?: boolean;
  companyId?: string;
}

export interface Machine {
  uuid: string;
  code?: string | null;
  description?: string | null;
  setupTime?: number;
  sheetWidthMin?: number | null;
  sheetWidthMax?: number | null;
  sheetLengthMin?: number | null;
  sheetLengthMax?: number | null;
  width?: number | null;
  maxScoreLines?: number | null;
  linearMeters?: number | null;
  // Corrugator planning (model.md D-5 revised) — mm/count, 0 = sin límite.
  trim?: number | null;
  maxElements?: number | null;
  tableCount?: number | null;
  formatsPerTable?: number | null;
  ordersPerFormat?: number | null;
  ordersPerTable?: number | null;
  machineType?: { uuid: string; name?: string; corrugated?: boolean; isSupplier?: boolean } | null;
  sourceWarehouse?: { uuid: string; name?: string } | null;
  destinationWarehouse?: { uuid: string; name?: string } | null;
  supplier?: { uuid: string; code: string } | null;
  createdAt?: string;
}

export interface CreateMachineForm {
  code?: string;
  description?: string;
  machineTypeUuid: string;
  setupTime?: number;
  width?: number;
  sheetWidthMin?: number;
  sheetWidthMax?: number;
  sheetLengthMin?: number;
  sheetLengthMax?: number;
  sourceWarehouseUuid?: string;
  destinationWarehouseUuid?: string;
  trim?: number;
  maxElements?: number;
  tableCount?: number;
  formatsPerTable?: number;
  ordersPerFormat?: number;
  ordersPerTable?: number;
  maxScoreLines?: number;
  supplierUuid?: string | null;
  companyId?: string;
}

// ── Corrugator planning ("Programa de corrugado", tier 1) ───────────────────
// 1:1 projections of the API interfaces (docs/dev/corrugator-planning/model.md
// §API contracts + Amendments D-5/D-23). Dates travel as ISO strings.

export const CORRUGATOR_PLAN_STATUSES = ['draft', 'solving', 'solved', 'failed', 'registered'] as const;
export type CorrugatorPlanStatus = (typeof CORRUGATOR_PLAN_STATUSES)[number];

export const CORRUGATOR_SOLVE_STATUSES = [
  'ok', 'no-combinations', 'too-many-combinations', 'too-large', 'infeasible', 'time-limit', 'cancelled', 'error',
] as const;
export type CorrugatorSolveStatus = (typeof CORRUGATOR_SOLVE_STATUSES)[number];

export type CorrugatorPriority = 'normal' | 'mandatory' | 'optional';
export type CorrugatorSheetsSource = 'route' | 'quantity' | 'manual';
export type CorrugatorFulfillment = 'empty' | 'partial' | 'complete' | 'exceeded';
export type CorrugatorNotPlannableReason = 'no-sheet-dimensions' | 'no-corrugation' | 'within-tolerance' | 'fully-allocated';

export interface CorrugatorBoard {
  key: string;
  corrugations: { uuid: string; code: string }[];
  fluteTypes: string[];
  paperClasses: { code: string; name: string }[];
  theoreticalGrammage: number | null;
}

/** One physical corrugator on a plan; `widths` are the reel/format widths offered (D-23). */
export interface CorrugatorMachineSnapshot {
  machineUuid: string;
  code: string | null;
  description: string | null;
  width: number;
  widths: number[];
  trim: number;
  maxElements: number;
  tableCount: number;
  formatsPerTable: number;
  ordersPerFormat: number;
  ordersPerTable: number;
  sheetLengthMin: number;
  sheetLengthMax: number;
  maxScoreLines: number;
}

export interface CorrugatorConstraintFlags {
  violationLower: boolean;
  violationUpper: boolean;
  minRun: boolean;
  conditionalProduction: boolean;
  minFormat: boolean;
}

export interface CorrugatorParameters {
  scrapAbsolute: number;
  scrapPercentage: number;
  excessFactor: number;
  toleranceQuantities: boolean;
  rotation: boolean;
  minRunLength: number;
  minMeters: number;
  minFormatLength: number;
  limitCombinations: number;
  costViolationLower: number;
  costViolationUpper: number;
  costViolationLowerMandatory: number;
  costViolationUpperMandatory: number;
  costFormatChange: number;
  averageGrammage: number;
  roundingFactor: number;
  maxGap: number;
  timeLimitSeconds: number;
  constraints: CorrugatorConstraintFlags;
}

/** D-44: `minRun` is now on by default and `minMeters` (post-solve discard) defaults to 0. */
export const CORRUGATOR_PARAMETER_DEFAULTS: CorrugatorParameters = {
  scrapAbsolute: 80,
  scrapPercentage: 100,
  excessFactor: 0,
  toleranceQuantities: true,
  rotation: true,
  minRunLength: 500,
  minMeters: 0,
  minFormatLength: 0,
  limitCombinations: 0,
  costViolationLower: 10,
  costViolationUpper: 100,
  costViolationLowerMandatory: 100,
  costViolationUpperMandatory: 1000,
  costFormatChange: 5,
  averageGrammage: 0,
  roundingFactor: 0,
  maxGap: 10,
  timeLimitSeconds: 120,
  constraints: {
    violationLower: true,
    violationUpper: false,
    minRun: true,
    conditionalProduction: false,
    minFormat: false,
  },
};

export interface CorrugatorPlanOrder {
  uuid: string;
  position: number;
  productionOrder: { uuid: string; number: string };
  customerName: string | null;
  productCode: string | null;
  productDescription: string | null;
  deliveryDate: string | null;
  sheetLength: number;
  sheetWidth: number;
  allowsRotation: boolean;
  scoreLineCount: number;
  orderQuantity: number;
  sheetsPerUnit: number;
  sheetsSource: CorrugatorSheetsSource;
  requiredSheets: number;
  pendingSheets: number;
  requestedSheets: number;
  underrunPercentage: number;
  overrunPercentage: number;
  priority: CorrugatorPriority;
  partialProduction: boolean;
  allocatedSheets: number | null;
  // Present once the plan has been solved (`evaluate`/`loadSolution`).
  lowerBound?: number;
  upperBound?: number;
  plannedSheets?: number;
  fulfillment?: number;
  state?: CorrugatorFulfillment;
}

export interface CorrugatorPlanItem {
  uuid: string;
  position: number;
  order: { uuid: string; number: string; customerName: string | null; productCode: string | null };
  count: number;
  rotated: boolean;
  runLength: number;
  runWidth: number;
  plannedSheets: number;
  strokes: number;
  linearProduction: number;
}

export interface CorrugatorPlanCombination {
  uuid: string;
  machineKey: string; // `${machineUuid}:${width}` (D-23)
  sequence: number; // per physical machine, from 1
  meters: number;
  width: number;
  trim: number;
  transversalRefile: number;
  refile: number;
  fullRefile: number;
  wasteLinear: number | null;
  scrapKg: number | null;
  elements: number;
  tables: number;
  scoreLines: number;
  items: CorrugatorPlanItem[];
}

export interface CorrugatorSummary {
  totalMeters: number;
  averageRefile: number;
  averageFullRefile: number;
  averageTrim: number;
  scrapKg: number | null;
  complete: number;
  partial: number;
  empty: number;
  exceeded: number;
  averageFulfillment: number;
}

export interface CorrugatorPlan {
  uuid: string;
  number: number;
  name: string | null;
  notes: string | null;
  status: CorrugatorPlanStatus;
  board: CorrugatorBoard;
  machines: CorrugatorMachineSnapshot[];
  parameters: CorrugatorParameters;
  solve: {
    status: CorrugatorSolveStatus | null;
    startedAt: string | null;
    finishedAt: string | null;
    combinationsGenerated: number | null;
    log: string | null;
  } | null;
  registeredAt: string | null;
  registeredByUser: string | null;
  createdByUser: string | null;
  createdAt: string;
  updatedAt: string;
  orders?: CorrugatorPlanOrder[];
  combinations?: CorrugatorPlanCombination[];
  summary?: CorrugatorSummary | null;
  // List rows only (`GET /corrugator-plans`) — computed, no `orders`/`combinations` payload.
  orderCount?: number;
  combinationCount?: number;
}

export interface CorrugatorPoolOrder {
  productionOrder: { uuid: string; number: string };
  customer: { uuid: string; name: string } | null;
  product: { uuid: string; code: string; description: string };
  deliveryDate: string | null;
  sheetLength: number;
  sheetWidth: number;
  allowsRotation: boolean;
  orderQuantity: number;
  sheetsPerUnit: number;
  sheetsSource: CorrugatorSheetsSource;
  requiredSheets: number;
  allocatedSheets: number;
  pendingSheets: number;
  corrugators: { uuid: string; code: string | null }[];
  inPlans: { uuid: string; number: number; status: CorrugatorPlanStatus }[];
}

export interface CorrugatorPoolGroup {
  board: CorrugatorBoard;
  orders: CorrugatorPoolOrder[];
}

export interface CorrugatorPoolNotPlannable {
  productionOrder: { uuid: string; number: string };
  reason: CorrugatorNotPlannableReason;
  detail: string;
}

export interface CorrugatorPool {
  groups: CorrugatorPoolGroup[];
  notPlannable: CorrugatorPoolNotPlannable[];
}

export interface CorrugatorCandidateItem {
  orderUuid: string;
  count: number;
  rotated: boolean;
}

export interface CorrugatorCandidate {
  machineKey: string;
  items: CorrugatorCandidateItem[];
  trim: number;
  transversalRefile: number;
  refile: number;
  fullRefile: number;
  suggestedMeters: number;
}

export interface CorrugatorPlanListFilters {
  status?: CorrugatorPlanStatus;
  number?: number;
  createdByUser?: string;
}

export interface CorrugatorMachineSelection {
  machineUuid: string;
  widths?: number[];
}

export interface CorrugatorPlanCreatePayload {
  name?: string;
  notes?: string;
  productionOrderUuids: string[];
  machines: CorrugatorMachineSelection[];
  parameters?: Partial<CorrugatorParameters>;
}

export interface CorrugatorPlanUpdatePayload {
  name?: string;
  notes?: string;
  parameters?: Partial<CorrugatorParameters>;
  machines?: CorrugatorMachineSelection[];
}

export interface CorrugatorPlanOrderUpdatePayload {
  requestedSheets?: number;
  sheetsPerUnit?: number;
  underrunPercentage?: number;
  overrunPercentage?: number;
  priority?: CorrugatorPriority;
  partialProduction?: boolean;
  allowsRotation?: boolean;
  position?: number;
}

export interface CorrugatorRegisterConflictOrder {
  uuid: string;
  number: string;
  [key: string]: unknown;
}

/** `ICorrugatorOrderState` (model.md), the derived block on production-order detail. */
export interface CorrugatorOrderState {
  sheetsPerUnit: number;
  sheetsSource: CorrugatorSheetsSource;
  requiredSheets: number;
  allocatedSheets: number;
  pendingSheets: number;
  state: 'none' | 'partial' | 'programada';
  plans: { uuid: string; number: number; status: CorrugatorPlanStatus; registeredAt: string | null }[];
}

// ── Production routes (module 12) ────────────────────────────────────────────

export type StageSupplyDirection = 'input' | 'output';
export type StageSupplyType = 'paper' | 'sheet' | 'consumable' | 'tooling' | 'finishedGood';

export interface RouteStageSupply {
  /** Stable client-side identity for React keys (never sent to the API). */
  clientId?: string;
  uuid?: string;
  direction: StageSupplyDirection;
  supplyType: StageSupplyType;
  supplyUuid?: string;
  quantity?: number | null;
  repetitionsWidth?: number;
  repetitionsLength?: number;
  allowsSimilar?: boolean;
  notes?: string | null;
  supply?: { uuid: string; code?: string | null; name?: string | null } | null;
}

export interface RouteStageMachine {
  /** Stable client-side identity for React keys (never sent to the API). */
  clientId?: string;
  machineUuid?: string;
  isPrimary: boolean;
  machine?: { uuid: string; code?: string | null; description?: string | null } | null;
}

export interface RouteStage {
  uuid?: string;
  /** Stable client-side identity for React keys/radio groups (never sent to the API). */
  clientId?: string;
  number: number;
  description?: string | null;
  isCorrugation?: boolean | null;
  setupTimeMinutes?: number;
  machineTypeUuid?: string;
  machineType?: { uuid: string; name?: string; corrugated?: boolean } | null;
  machines: RouteStageMachine[];
  supplies: RouteStageSupply[];
}

export interface ProductionRoute {
  uuid: string;
  name: string;
  isGlobal: boolean;
  active: boolean;
  isDefault: boolean;
  stageCount?: number;
  stages?: RouteStage[];
  createdAt?: string;
}

export interface RouteProblem {
  code: string;
  message: string;
  stageNumber?: number;
}

/**
 * Pedido (module 18 sub-area D). Derived server-side, never stored: first
 * match wins in this order (see the API's sales-order.interfaces.ts).
 */
export type SalesOrderStatus =
  | 'voided'
  | 'fulfilled'
  | 'approved'
  | 'financially-approved'
  | 'commercially-approved'
  | 'pending';

/** The two permission-gated approval machines of a pedido. */
export type SalesOrderApprovalMachine = 'commercial' | 'financial';

/** DatosPedido — the 1:1 production-side header of a pedido. */
export interface SalesOrderOrderData {
  uuid: string;
  number?: string | null;
  quantity?: number;
  notes?: string | null;
  dispatchNotes?: string | null;
  conversionNotes?: string | null;
  deliveryLocation?: { uuid: string; address?: string | null } | null;
  createdAt?: string;
  updatedAt?: string;
}

/** SECURITY: uuid-only — the API never returns a numeric id. */
export interface SalesOrder {
  uuid: string;
  number: string;
  quotation?: { uuid: string; number: number } | null;
  quantity: number;
  price?: number | null;
  paid?: number | null;
  /** Derived: price × quantity, null without a price. */
  priceTotal?: number | null;
  deliveryDate?: string | null;
  deliveries?: OrderDelivery[];
  deliveriesTotal?: number;
  deliveriesMatch?: boolean;
  purchaseOrder?: string | null;
  supplierCode?: string | null;
  /** Present only for callers holding orders.view-sales-sector. */
  salesSector?: string | null;
  needsAdvanceInvoice?: boolean | null;
  invoiceSent?: boolean | null;
  stockOrder?: boolean;
  specialOrder?: boolean;
  createdBy?: string | null;
  createdAt?: string;
  updatedAt?: string;

  customer?: { uuid: string; name?: string | null; code?: string | null } | null;
  product?: {
    uuid: string;
    code?: string | null;
    description?: string | null;
  } | null;
  salesUser?: {
    uuid: string;
    name?: string | null;
    email?: string | null;
  } | null;
  orderData?: SalesOrderOrderData | null;

  // Approval lifecycle pairs, as the API returns them (ISO strings).
  commercialApprovedAt?: string | null;
  commercialApprovedBy?: string | null;
  commercialCancelledAt?: string | null;
  commercialCancelledBy?: string | null;
  financialApprovedAt?: string | null;
  financialApprovedBy?: string | null;
  financialCancelledAt?: string | null;
  financialCancelledBy?: string | null;
  /** Written by the credit engine only — read-only here. */
  creditLimitOverrideAt?: string | null;
  creditLimitOverrideBy?: string | null;

  // Cumplimiento and anulación pairs, as the API returns them (ISO strings).
  fulfilledAt?: string | null;
  fulfilledBy?: string | null;
  fulfillmentCancelledAt?: string | null;
  fulfillmentCancelledBy?: string | null;
  voidedAt?: string | null;
  voidedBy?: string | null;
  voidCancelledAt?: string | null;
  voidCancelledBy?: string | null;

  /**
   * Grid column 6, built server-side from the pedido's producto / parte /
   * plancha (`Producto: <code> - <description> - Revisión: <rev>`).
   */
  itemDescription?: string;

  // Derived lifecycle read-outs.
  status?: SalesOrderStatus;
  commerciallyApproved?: boolean;
  financiallyApproved?: boolean;
  fulfilled?: boolean;
  voided?: boolean;
  creditLimitOverridden?: boolean;
}

/** One row of `GET /sales-orders/:uuid/production-orders` (uuid-only). */
export interface SalesOrderProductionOrder {
  uuid: string;
  number: string;
  orderDate?: string | null;
  deliveryDate?: string | null;
  quantity: number;
  product?: { uuid: string; code?: string | null; description?: string | null } | null;
  customer?: { uuid: string; name?: string | null } | null;
  schedulingApprovedAt?: string | null;
  completedAt?: string | null;
  voidedAt?: string | null;
}

/**
 * The pedido grid's filter bar, as the API receives it: flat `?field=value`,
 * booleans as the strings `'true'` / `'false'` (the API rejects anything else),
 * and AT MOST ONE of productUuid / sheetSupplyUuid (the exclusive radio pair).
 */
export interface SalesOrderListFilters {
  number?: string;
  customerUuid?: string;
  productUuid?: string;
  sheetSupplyUuid?: string;
  deliveryDateFrom?: string;
  deliveryDateTo?: string;
  fulfilled?: 'true' | 'false';
  voided?: 'true' | 'false';
  onlyApproved?: 'true' | 'false';
  withoutProductionOrders?: 'true' | 'false';
  allProductionOrdersFulfilled?: 'true' | 'false';
  // column-filters rich-bars: the advanced panel's own extra columns.
  createdAtFrom?: string;
  createdAtTo?: string;
  purchaseOrder?: string;
  quantityFrom?: string;
  quantityTo?: string;
  supplierCode?: string;
  salesUserUuid?: string;
  needsAdvanceInvoice?: 'true' | 'false';
  invoiceSent?: 'true' | 'false';
  priceFrom?: string;
  priceTo?: string;
}

/**
 * The órdenes de producción list filters, exactly the tri-state/range params
 * `GET /production-orders` documents. Held as ONE object so the whole set
 * flows through `useEntityList.setFilters`, which resets the page — filters
 * kept as separate `useState` silently refetched page N with a narrower set.
 *
 * A `type` and not an `interface` on purpose: only a type alias gets the
 * implicit index signature that makes it assignable to the hook's
 * `Record<string, unknown>` filter slot.
 */
export type ProductionOrderListFilters = {
  schedulingState?: 'enabled' | 'disabled';
  completionState?: 'open' | 'completed';
  voidState?: 'active' | 'voided';
  deliveryDateFrom?: string;
  deliveryDateTo?: string;
  // column-filters rich-bars: the advanced panel's own extra columns.
  number?: string;
  salesOrderUuid?: string;
  customerUuid?: string;
  productUuid?: string;
  quantityFrom?: string;
  quantityTo?: string;
  orderDateFrom?: string;
  orderDateTo?: string;
};

export type DeliveryAmountType = 'quantity' | 'percentage';

/** A delivery as the API returns it on a quotation or sales order. */
export interface OrderDelivery {
  uuid: string;
  position: number;
  deliveryDate: string;
  deliveryLocation: { uuid: string; address: string | null } | null;
  amountType: DeliveryAmountType;
  amount: number;
  /** Resolved: `amount`, or parent quantity x amount / 100. */
  quantity: number;
}

/** One entry of the `deliveries` array sent in a quotation / sales-order body (full replace). */
export interface DeliveryInput {
  deliveryDate: string;
  deliveryLocationUuid: string | null;
  amountType: DeliveryAmountType;
  amount: number;
}

/** What the "Alta de Pedido" form POSTs / PUTs. `number` is server-generated. */
export interface SalesOrderFormPayload {
  customerUuid?: string;
  productUuid?: string;
  quantity?: number;
  deliveryLocationUuid?: string | null;
  salesUserUuid?: string | null;
  deliveryDate?: string | null;
  deliveries?: DeliveryInput[];
  purchaseOrder?: string | null;
  supplierCode?: string | null;
  price?: number;
  paid?: number;
  salesSector?: string | null;
  needsAdvanceInvoice?: boolean;
  invoiceSent?: boolean;
  notes?: string | null;
  dispatchNotes?: string | null;
  conversionNotes?: string | null;
}

// ── Órdenes de producción (module 13) ────────────────────────────────────────

/** The three orthogonal lifecycle machines of a production order. */
export type ProductionOrderLifecycleMachine =
  | 'enable'
  | 'disable'
  | 'complete'
  | 'complete/cancel'
  | 'void'
  | 'void/cancel';

/** Nested reference on the API surface: uuid plus a label field or two. */
export interface ProductionOrderRef {
  uuid: string;
  code?: string | null;
  name?: string | null;
  number?: string | null;
  description?: string | null;
}

/** One `CantidadPrometida` row of the generate dialog. */
export interface PromisedQuantityRow {
  quantity: number;
  deliveryDate: string | null;
}

/** `GET /production-orders/generation-eligibility` payload. */
export interface GenerationEligibility {
  canGenerate: boolean;
  alreadyHasOrders: boolean;
  blockingReasons: Array<{ code: string; message: string }>;
  /** The pedido is voided: `Sí` must confirm before posting with `force`. */
  requiresForce: boolean;
  oneOrderPerSalesOrder: boolean;
  defaultRow: { quantity: number; deliveryDate: string | null };
  /** One row per delivery when the pedido has them (and `oneOrderPerSalesOrder` is off); else `[defaultRow]`. */
  defaultRows?: Array<{ quantity: number; deliveryDate: string | null }>;
  product: { uuid: string; code: string; approved: boolean } | null;
}

export interface ProductionOrder {
  uuid: string;
  number: string;
  orderDate?: string | null;
  quantity: number;
  deliveryDate?: string | null;
  notes?: string | null;

  newPlate?: boolean;
  newPlateReady?: boolean;
  newDie?: boolean;
  newDieReady?: boolean;
  isSample?: boolean;
  dispatchable?: boolean | null;

  // The three lifecycle machines, as the API returns them (ISO strings).
  schedulingApprovedAt?: string | null;
  schedulingApprovedByUser?: string | null;
  schedulingCancelledAt?: string | null;
  schedulingCancelledByUser?: string | null;
  completedAt?: string | null;
  completedByUser?: string | null;
  completionCancelledAt?: string | null;
  completionCancelledByUser?: string | null;
  voidedAt?: string | null;
  voidedByUser?: string | null;
  voidCancelledAt?: string | null;
  voidCancelledByUser?: string | null;

  createdAt?: string;
  createdByUser?: string | null;
  updatedAt?: string | null;

  product?: ProductionOrderRef | null;
  customer?: ProductionOrderRef | null;
  orderData?: ProductionOrderRef | null;
  salesOrder?: ProductionOrderRef | null;
  route?: ProductionOrderRef | null;
  palletization?: ProductionOrderRef | null;

  // Derived server-side, never stored.
  habilitada?: boolean;
  cumplida?: boolean;
  anulada?: boolean;
  clisePendiente?: boolean;
  troquelPendiente?: boolean;

  // Derived, detail endpoint only (D-9) — null when the order is not eligible.
  corrugator?: CorrugatorOrderState | null;
}

/** What the manual create/edit path sends. `number` is server-generated. */
export interface ProductionOrderFormPayload {
  productUuid?: string;
  salesOrderUuid?: string | null;
  orderDataUuid?: string | null;
  routeUuid?: string | null;
  palletizationUuid?: string | null;
  quantity?: number;
  deliveryDate?: string | null;
  orderDate?: string | null;
  notes?: string | null;
}


// ── Terminadora order flow (docs/dev/terminadora-order-flow/model.md) ───────
// 1:1 projections of the API payloads. Dates travel as ISO strings.

export const QUOTATION_STATUSES = ['draft', 'informed', 'accepted', 'rejected'] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export interface Quotation {
  uuid: string;
  number: number;
  customer: { uuid: string; name: string };
  product: { uuid: string; code: string; description?: string | null; approved: boolean };
  quantity: number;
  price: number;
  priceTotal: number;
  deliveryDate?: string | null;
  deliveries?: OrderDelivery[];
  deliveriesTotal?: number;
  deliveriesMatch?: boolean;
  salesUser?: { uuid: string; name: string } | null;
  notes?: string | null;
  status: QuotationStatus;
  approved: boolean;
  approvedAt?: string | null;
  approvedByUser?: string | null;
  ordered: boolean;
  salesOrder: { uuid: string; number: string } | null;
  createdByUser?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationPayload {
  customerUuid?: string;
  productUuid?: string;
  quantity?: number;
  price?: number;
  deliveryDate?: string | null;
  deliveries?: DeliveryInput[];
  salesUserUuid?: string | null;
  notes?: string | null;
  status?: QuotationStatus;
  companyId?: string;
}

export interface QuotationGenerateInput {
  deliveryDate?: string;
  purchaseOrder?: string;
  deliveryLocationUuid?: string;
}

export interface QuotationGenerateResult {
  quotation: Quotation;
  salesOrder: { uuid: string; number: string };
  productionOrders: { uuid: string; number: string }[];
  /** `"CODE: message"` strings, e.g. `SALES_ORDER_NOT_APPROVED: …` (D-46, D-57). */
  warnings: string[];
}

export const SUPPLIER_PO_STATUSES = ['draft', 'sent', 'completed'] as const;
export type SupplierPurchaseOrderStatus = (typeof SUPPLIER_PO_STATUSES)[number];
export const SUPPLIER_PO_LINE_STATUSES = ['pending', 'partial', 'completed'] as const;
export type SupplierPurchaseOrderLineStatus = (typeof SUPPLIER_PO_LINE_STATUSES)[number];
export type SupplierPoolStatus = 'unassigned' | 'in-draft';

export interface SupplierMachineRef {
  uuid: string;
  code: string | null;
  supplier: { uuid: string; code: string };
}

export interface SupplierPoolRow {
  productionOrder: { uuid: string; number: string };
  customer: { uuid: string; name: string } | null;
  product: { uuid: string; code: string; description?: string | null };
  orderQuantity: number;
  requiredSheets: number;
  deliveryDate?: string | null;
  boardCode: string | null;
  sheetLength: number | null;
  sheetWidth: number | null;
  scoreLines: string | null;
  status: SupplierPoolStatus;
  purchaseOrder: { uuid: string; number: number; supplier: { uuid: string; code: string } } | null;
  suggestedMachine: SupplierMachineRef | null;
  candidateMachines: SupplierMachineRef[];
  notReady: 'no-sheet-dimensions' | 'no-corrugation' | null;
}

export interface SupplierReceipt {
  uuid: string;
  quantity: number;
  /** Product units: sheets / the line's sheetsPerUnit. */
  unitQuantity: number;
  receivedAt: string;
  receivedByUser?: string | null;
  warehouse: { uuid: string; name: string };
  productStock?: { uuid: string } | null;
  notes?: string | null;
  createdAt: string;
}

export interface SupplierPurchaseOrderLine {
  uuid: string;
  position: number;
  productionOrder: { uuid: string; number: string };
  customer: { uuid: string; name: string } | null;
  product: { uuid: string; code: string; description?: string | null };
  deliveryDate?: string | null;
  orderNumber: string;
  boardCode: string | null;
  quantity: number;
  sheetLength: number | null;
  sheetWidth: number | null;
  scoreLines: string | null;
  /** Snapshot taken when the PO is sent; null in draft. */
  sheetsPerUnit: number | null;
  receivedQuantity: number;
  /** Sum of the receipts' unitQuantity (only on `GET /lines`). */
  receivedUnits?: number;
  status: SupplierPurchaseOrderLineStatus;
  completedAt?: string | null;
  completedByUser?: string | null;
  receipts?: SupplierReceipt[];
}

/** A row of `GET /supplier-purchase-orders/lines` (Seguimiento). */
export interface SupplierTrackingLine extends SupplierPurchaseOrderLine {
  purchaseOrder: { uuid: string; number: number; status: SupplierPurchaseOrderStatus; sentAt?: string | null };
  supplier: { uuid: string; code: string };
  defaultWarehouse: { uuid: string; name: string } | null;
}

export interface SupplierPurchaseOrder {
  uuid: string;
  number: number;
  status: SupplierPurchaseOrderStatus;
  machine: {
    uuid: string;
    code: string | null;
    destinationWarehouse: { uuid: string; name: string } | null;
  };
  supplier: { uuid: string; code: string };
  notes?: string | null;
  sentAt?: string | null;
  sentByUser?: string | null;
  completedAt?: string | null;
  createdByUser?: string | null;
  createdAt: string;
  updatedAt: string;
  lines?: SupplierPurchaseOrderLine[];
  lineCount?: number;
  orderedQuantity?: number;
  receivedQuantity?: number;
}

export interface SupplierPurchaseOrderCreatePayload {
  machineUuid: string;
  productionOrderUuids: string[];
  notes?: string | null;
  companyId?: string;
}

export interface SupplierPurchaseOrderUpdatePayload {
  notes?: string | null;
  lines?: { productionOrderUuid: string; quantity?: number; deliveryDate?: string }[];
}

export interface SupplierReceiptPayload {
  quantity: number;
  warehouseUuid: string;
  receivedAt?: string;
  confirmMismatch?: boolean;
  closeLine?: boolean;
  notes?: string | null;
}

export interface SupplierReceiptResult {
  receipt: SupplierReceipt;
  line: SupplierPurchaseOrderLine;
  purchaseOrder: { uuid: string; number: number; status: SupplierPurchaseOrderStatus };
}

export interface ProductStock {
  uuid: string;
  warehouse: { uuid: string; name: string };
  product: { uuid: string; code: string; description?: string | null };
  productionOrder: { uuid: string; number: string } | null;
  quantity: number;
  comments?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Production route tracking (terminadora-route-tracking/model.md) ─────────

export const TRACKING_STEP_STATUSES = ['pending', 'done', 'skipped'] as const;
export type TrackingStepStatus = (typeof TRACKING_STEP_STATUSES)[number];
export const TRACKING_STEP_UNITS = ['sheets', 'units'] as const;
export type TrackingStepUnit = (typeof TRACKING_STEP_UNITS)[number];

export interface TrackingStep {
  uuid: string;
  number: number;
  name: string;
  machineType: { uuid: string } | null;
  isSupplier: boolean;
  convertsToUnits: boolean;
  unit: TrackingStepUnit;
  status: TrackingStepStatus;
  /** Pending and the only pending step: closing it finishes the route. */
  closesRoute: boolean;
  inputQuantity: number | null;
  producedQuantity: number | null;
  wasteQuantity: number | null;
  closedAt: string | null;
  closedByUser: string | null;
  skipReason: string | null;
}

/** A row of `GET /production-orders/tracking` (Seguimiento). */
export interface TrackingOrder {
  uuid: string;
  number: string;
  product: { uuid: string; code: string; description: string | null };
  customer: { uuid: string; name: string } | null;
  quantity: number;
  deliveryDate: string | null;
  finished: boolean;
  completedAt: string | null;
  completedByUser: string | null;
  sheetsPerUnit: number;
  currentStepUuid: string | null;
  steps: TrackingStep[];
  /** Null unless the OP's line is on a sent/completed purchase order. */
  supplierLine: SupplierTrackingLine | null;
}

export interface ProductionReport {
  uuid: string;
  unit: TrackingStepUnit;
  inputQuantity: number;
  producedQuantity: number;
  wasteQuantity: number;
  machine: { uuid: string; code: string } | null;
  operator: string;
  notes: string | null;
  reportedAt: string;
  reportedByUser: string;
  voidedAt: string | null;
  voidedByUser: string | null;
  createdAt: string;
}

export interface TrackingCandidateMachine {
  uuid: string;
  code: string | null;
  description: string | null;
  isPrimary: boolean;
}

export interface TrackingStepDetail extends TrackingStep {
  reports: ProductionReport[];
  candidateMachines: TrackingCandidateMachine[];
  receipts: SupplierReceipt[];
  finish: {
    quantity: number;
    consumedQuantity: number;
    warehouse: { uuid: string; name: string };
    productStock: { uuid: string };
  } | null;
}

/** `GET /production-orders/:uuid/steps`. */
export interface TrackingOrderDetail extends Omit<TrackingOrder, 'steps'> {
  steps: TrackingStepDetail[];
}

export interface TrackingSummary {
  open: number;
  finished: number;
  byMachineType: { machineType: { uuid: string; name: string }; isSupplier: boolean; count: number }[];
  unassigned: number;
}

/** `GET /production-orders/:uuid/label`. */
export interface PalletLabelData {
  productionOrder: { uuid: string; number: string };
  customer: { name: string } | null;
  deliveryAddress: string | null;
  salesOrder: { number: string; purchaseOrder: string | null } | null;
  orderedQuantity: number;
  finishedQuantity: number | null;
  product: {
    uuid: string;
    code: string;
    description: string | null;
    palletizing: {
      boxesPerPackage: number | null;
      packagesPerPallet: number | null;
      packagesPerLevel: number | null;
      levelsPerPallet: number | null;
    };
  };
  route: { number: number; name: string; status: TrackingStepStatus }[];
  palletization: {
    uuid: string;
    name: string;
    boxesPerPackage: number;
    packagesPerLevel: number;
    levelsPerPallet: number;
    additionalPackages: number;
    boxesPerPallet: number;
  } | null;
  labelsPerPallet: number;
  labelText: string | null;
}

export interface ProductionReportPayload {
  producedQuantity: number;
  wasteQuantity?: number;
  machineUuid?: string | null;
  operator?: string;
  notes?: string | null;
  reportedAt?: string;
  confirmMismatch?: boolean;
  warehouseUuid?: string;
}

export interface StepSkipPayload {
  reason: string;
  warehouseUuid?: string;
}
