import type { report } from '../services/report';

export type Wiring = { readonly report: typeof report };
