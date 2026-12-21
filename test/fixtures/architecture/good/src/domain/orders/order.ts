export type OrderId = string & { readonly brand: 'OrderId' };
export interface Order {
  readonly id: OrderId;
}
export interface OrdersPort {
  find(id: OrderId): Promise<Order | undefined>;
}
