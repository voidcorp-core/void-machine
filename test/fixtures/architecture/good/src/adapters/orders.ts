import type { OrdersPort } from '../domain/orders/order';
import { connection } from '../infrastructure/db';

export const ordersAdapter: OrdersPort = {
  find: async () => (connection.url === '' ? undefined : undefined),
};
