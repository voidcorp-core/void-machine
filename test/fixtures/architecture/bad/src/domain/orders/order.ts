import type { connection } from '../../adapters/orders';

export type Order = { readonly source: typeof connection };
