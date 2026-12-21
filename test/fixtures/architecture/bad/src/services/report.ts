import { connection } from '../infrastructure/client';

export const report = () => connection.url;
