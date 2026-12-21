import type { checkout } from '../../services/checkout';
import type { connection } from '@/infrastructure/client';

export type Totals = { readonly run: typeof checkout; readonly source: typeof connection };
