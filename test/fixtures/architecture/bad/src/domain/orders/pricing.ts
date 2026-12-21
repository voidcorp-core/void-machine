import type { Invoice } from '../billing/invoice';

export type PricedOrder = { readonly invoice: Invoice };
