/**
 * Money helpers. All arithmetic is done in integer cents so that
 * 0.1 + 0.2 style floating point errors cannot make a total assertion flaky.
 */

/** "$29.99" | "Item total: $29.99" -> 29.99 */
export function parsePrice(text: string): number {
  const match = text.match(/\$?(\d+(?:\.\d{1,2})?)/);
  if (!match) throw new Error(`Could not parse a price from "${text}"`);
  return Number(match[1]);
}

export const toCents = (amount: number): number => Math.round(amount * 100);

export const fromCents = (cents: number): number => cents / 100;

/** 29.99 -> "$29.99" */
export const formatPrice = (amount: number): string => `$${amount.toFixed(2)}`;

export interface OrderSummary {
  itemTotal: number;
  tax: number;
  total: number;
}

export function calculateOrder(prices: number[], taxRate: number): OrderSummary {
  const itemTotalCents = prices.reduce((sum, p) => sum + toCents(p), 0);
  const taxCents = Math.round(itemTotalCents * taxRate);
  return {
    itemTotal: fromCents(itemTotalCents),
    tax: fromCents(taxCents),
    total: fromCents(itemTotalCents + taxCents),
  };
}
