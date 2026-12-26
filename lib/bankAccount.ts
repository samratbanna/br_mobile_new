import type {ToneName} from '~/lib/theme';

/**
 * Payout ka bank account — niyam wahi jo backend `referral-bank.ts` me hain
 * (web admin ka form bhi yahi check karta hai). Badlein to teeno jagah badlein.
 */

export type BankStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface BankFields {
  accountHolderName: string;
  accountNumber: string;
  ifsc: string;
  accountType: string;
  bankName: string;
  branch: string;
  currency: string;
  pan: string;
  upiId: string;
}

export interface BankAccount extends Omit<BankFields, 'ifsc' | 'upiId'> {
  ifsc: string | null;
  upiId: string | null;
  status: BankStatus;
  submittedAt: string | null;
  byAdmin: boolean;
  verifiedAt: string | null;
  rejectedAt: string | null;
  rejectReason: string | null;
  locked: boolean;
}

export type BankForm = BankFields & {confirmAccountNumber: string};

export const ACCOUNT_TYPES = [
  {value: 'SAVINGS', label: 'Savings'},
  {value: 'CURRENT', label: 'Current'},
  {value: 'SALARY', label: 'Salary'},
];

export const CURRENCIES = [
  {value: 'INR', label: 'INR — Indian Rupee'},
  {value: 'USD', label: 'USD — US Dollar'},
  {value: 'AED', label: 'AED — UAE Dirham'},
  {value: 'AUD', label: 'AUD — Australian Dollar'},
  {value: 'BDT', label: 'BDT — Bangladeshi Taka'},
  {value: 'BHD', label: 'BHD — Bahraini Dinar'},
  {value: 'CAD', label: 'CAD — Canadian Dollar'},
  {value: 'CHF', label: 'CHF — Swiss Franc'},
  {value: 'CNY', label: 'CNY — Chinese Yuan'},
  {value: 'EUR', label: 'EUR — Euro'},
  {value: 'GBP', label: 'GBP — British Pound'},
  {value: 'HKD', label: 'HKD — Hong Kong Dollar'},
  {value: 'JPY', label: 'JPY — Japanese Yen'},
  {value: 'KWD', label: 'KWD — Kuwaiti Dinar'},
  {value: 'LKR', label: 'LKR — Sri Lankan Rupee'},
  {value: 'MYR', label: 'MYR — Malaysian Ringgit'},
  {value: 'NPR', label: 'NPR — Nepalese Rupee'},
  {value: 'NZD', label: 'NZD — New Zealand Dollar'},
  {value: 'OMR', label: 'OMR — Omani Rial'},
  {value: 'QAR', label: 'QAR — Qatari Riyal'},
  {value: 'SAR', label: 'SAR — Saudi Riyal'},
  {value: 'SGD', label: 'SGD — Singapore Dollar'},
  {value: 'THB', label: 'THB — Thai Baht'},
  {value: 'ZAR', label: 'ZAR — South African Rand'},
];

export const BANK_STATUS_META: Record<BankStatus, {label: string; tone: ToneName}> = {
  PENDING: {label: 'Verifying', tone: 'warn'},
  VERIFIED: {label: 'Verified', tone: 'success'},
  REJECTED: {label: 'Not verified', tone: 'danger'},
};

const PAN_RX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_RX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_RX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,64}$/;
const ACCOUNT_RX = /^[A-Z0-9]{6,34}$/;

const text = (v: string) => v.trim().replace(/\s+/g, ' ');
const code = (v: string) => v.replace(/\s/g, '').toUpperCase();
const account = (v: string) => v.replace(/[\s-]/g, '').toUpperCase();

/** Form ka shuruaati haal — pehle se bhara ho to wahi (number dobara confirm bhara hua) */
export const toBankForm = (bank?: BankAccount | null): BankForm => ({
  accountHolderName: bank?.accountHolderName || '',
  accountNumber: bank?.accountNumber || '',
  confirmAccountNumber: bank?.accountNumber || '',
  ifsc: bank?.ifsc || '',
  accountType: bank?.accountType || 'SAVINGS',
  bankName: bank?.bankName || '',
  branch: bank?.branch || '',
  currency: bank?.currency || 'INR',
  pan: bank?.pan || '',
  upiId: bank?.upiId || '',
});

/** Space / dash / chhote akshar saaf — backend bhi yahi karta hai */
export const cleanBankForm = (f: BankForm): BankForm => ({
  accountHolderName: text(f.accountHolderName),
  accountNumber: account(f.accountNumber),
  confirmAccountNumber: account(f.confirmAccountNumber),
  ifsc: code(f.ifsc),
  accountType: f.accountType,
  bankName: text(f.bankName),
  branch: text(f.branch),
  currency: f.currency,
  pan: code(f.pan),
  upiId: f.upiId.trim(),
});

/** Galat fields → message (saaf kiye hue form pe chalao) */
export const validateBankForm = (f: BankForm) => {
  const e: Partial<Record<keyof BankForm, string>> = {};
  if (f.accountHolderName.length < 2) e.accountHolderName = 'Enter the account holder name';
  if (!ACCOUNT_RX.test(f.accountNumber)) e.accountNumber = 'Enter a valid account number';
  if (!f.confirmAccountNumber) e.confirmAccountNumber = 'Enter the account number again';
  else if (f.accountNumber !== f.confirmAccountNumber) e.confirmAccountNumber = 'Account numbers do not match';
  if (f.currency === 'INR' && !IFSC_RX.test(f.ifsc)) e.ifsc = 'Enter a valid IFSC code (like SBIN0001234)';
  if (f.bankName.length < 2) e.bankName = 'Enter the bank name';
  if (f.branch.length < 2) e.branch = 'Enter the branch';
  if (!PAN_RX.test(f.pan)) e.pan = 'Enter a valid PAN (like ABCDE1234F)';
  if (f.upiId && !UPI_RX.test(f.upiId)) e.upiId = 'Enter a valid UPI ID (like name@okhdfc)';
  return e;
};

export const accountTypeLabel = (v?: string | null) => ACCOUNT_TYPES.find(t => t.value === v)?.label || v || '—';

/** "State Bank of India •••• 1234" — jahan poora number dikhana zaroori nahi */
export const bankShortName = (bank: BankAccount) => `${bank.bankName} •••• ${bank.accountNumber.slice(-4)}`;
