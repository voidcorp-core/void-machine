import { showOrder } from '../services/show-order';
import { ordersAdapter } from './orders';

export const handle = (id: Parameters<typeof showOrder>[1]) => showOrder({ orders: ordersAdapter }, id);
