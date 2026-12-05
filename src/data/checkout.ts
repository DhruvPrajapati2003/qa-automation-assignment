export interface CustomerInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export const DEFAULT_CUSTOMER: CustomerInfo = {
  firstName: 'Jane',
  lastName: 'Tester',
  postalCode: '380015',
};

/**
 * SauceDemo applies a flat 8% tax on the item total.
 * Assumption derived from observation ($29.99 -> tax $2.40); not documented by the site.
 */
export const TAX_RATE = 0.08;
