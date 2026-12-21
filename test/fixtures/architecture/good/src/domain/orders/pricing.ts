import type { Money } from '../shared/money';
import type { Order } from './order';

export type PricedOrder = { readonly order: Order; readonly total: Money };
