import type { Invoice } from './invoice';

export type Ledger = { readonly invoices: readonly Invoice[] };
