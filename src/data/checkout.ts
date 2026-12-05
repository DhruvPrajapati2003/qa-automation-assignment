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

export const TAX_RATE = 0.08;
