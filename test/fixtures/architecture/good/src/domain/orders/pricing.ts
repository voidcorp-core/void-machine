import type { Order } from './order';

export type PricedOrder = { readonly order: Order; readonly cents: number };
