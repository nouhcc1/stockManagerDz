export function formatDA(val: number | null | undefined): string {
  const n = Number(val ?? 0);
  return (
    n.toLocaleString('fr-DZ', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' DA'
  );
}

export function formatNum(val: number | null | undefined): string {
  return Number(val ?? 0).toLocaleString('fr-DZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

// Algerian Timbre Fiscal (1% for cash invoices, min 5 DA, max 2500 DA or 10000 DA)
export function calculateTimbre(ttc: number, modeRg: string, enabled: boolean): number {
  if (!enabled || modeRg !== 'ESPECE' || ttc <= 0) return 0;
  const raw = Math.ceil(ttc * 0.01);
  return Math.max(5, Math.min(2500, raw));
}
