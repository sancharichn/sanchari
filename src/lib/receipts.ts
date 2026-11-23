/** Expense receipt photos: limits shared by the upload form and the server. */
export const RECEIPT_MAX_SIDE = 1800;
export const RECEIPT_MAX_BYTES = 3_000_000;
export const receiptPath = (id: string) => `/api/receipts/${id}`;
