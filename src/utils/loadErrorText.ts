/**
 * A plain Arabic reason for a page that failed to load one record (an invoice, a purchase…),
 * instead of axios' "Request failed with status code 403".
 */
export function loadErrorText(error: unknown, what: string): string {
  const e = error as { response?: { status?: number; data?: { msg?: string } }; code?: string; message?: string } | null;
  const status = e?.response?.status;
  if (status === 403 || status === 404) return `${what} غير موجودة، أو تخص محلاً آخر.`;
  if (!e?.response && (e?.code === 'ERR_NETWORK' || /network/i.test(e?.message || ''))) return 'تعذّر الاتصال بالخادم. تأكد من الإنترنت ثم حاول مرة أخرى.';
  const msg = e?.response?.data?.msg;
  if (msg && /[؀-ۿ]/.test(msg)) return msg;
  return `حدث خطأ أثناء تحميل ${what}. حاول مرة أخرى.`;
}
