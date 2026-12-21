import type { OrderId, OrdersPort } from '../domain/orders/order';

export const showOrder = (deps: { orders: OrdersPort }, id: OrderId) => deps.orders.find(id);
