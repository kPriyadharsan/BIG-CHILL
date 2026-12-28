export type FlavorId = 'yuzu-coast' | 'blood-orange' | 'glacier-mint' | 'midnight-fig';

export interface FlavorPalette {
  backdrop: string;
  liquidTop: string;
  liquidDeep: string;
  liquidCrest: string;
  wordmark: string;
  ink: string;
  mutedInk: string;
  canPrimary: string;
  canSecondary: string;
  canAccent: string;
  pillBg: string;
  pillText: string;
}

export interface BeverageNutrition {
  volumeMl: number;
  calories: number;
  caffeineMg: number;
  sugarG: number;
  fizzLevel: 'Crisp' | 'Brisk' | 'Fine' | 'Velvet';
  serveTempC: number;
}

export interface BeverageProduct {
  id: FlavorId;
  sku: string;
  name: string;
  wordLeft: string;
  wordRight: string;
  tagline: string;
  description: string;
  tastingNotes: string[];
  botanicals: string[];
  priceCents: number;
  inStock: boolean;
  isLimited: boolean;
  accentLabel: string;
  nutrition: BeverageNutrition;
  palette: FlavorPalette;
  garnishType: 'citrus-yuzu' | 'blood-orange' | 'mint-lime' | 'sliced-fig';
}

export interface SixPackBundlePolicy {
  size: number;
  bundlePriceCents: number;
  label: string;
  description: string;
}

export interface ProductCatalogResponse {
  currency: string;
  products: BeverageProduct[];
  sixPackPolicy: SixPackBundlePolicy;
  mode: 'mock-catalog';
  updatedAt: string;
}

export interface OrderSingleItemInput {
  kind: 'single';
  flavorId: FlavorId;
  quantity: number;
}

export interface OrderSixPackItemInput {
  kind: 'six-pack';
  quantity: number;
  slots: FlavorId[];
}

export type OrderLineInput = OrderSingleItemInput | OrderSixPackItemInput;

export interface CreateOrderRequest {
  customer?: {
    name: string;
    email: string;
    note?: string;
  };
  items: OrderLineInput[];
}

export interface PricedOrderLine {
  kind: 'single' | 'six-pack';
  label: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  breakdown: Record<string, number>;
}

export interface OrderRecord {
  orderId: string;
  status: 'accepted_mock';
  persistenceMode: 'in-memory-mock';
  paymentMode: 'not-charged-demo';
  currency: string;
  totalCents: number;
  discountCents: number;
  subtotalBeforeDiscountCents: number;
  totalCans: number;
  lines: PricedOrderLine[];
  customer: {
    name: string;
    email: string;
    note?: string;
  } | null;
  notice: string;
  createdAt: string;
}

export interface ApiSuccessEnvelope<T> {
  ok: true;
  data: T;
  requestId: string;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
}
