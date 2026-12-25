import {useInfiniteQuery, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {BankAccount, BankFields} from '~/lib/bankAccount';
import {apiClient} from './api';

/**
 * Refer & Earn — referral partner (seller / refer user) ka apna panel.
 * Backend `referral/me/*` (web admin ka "My wallet" bhi yahi APIs padhta hai).
 *
 * Org pe `revenue_share` add-on band ho to backend 403 deta hai, aur staff
 * referral na ho to `enabled: false` — dono me app ye menu chhupa deta hai.
 */

export const REFERRAL_QUERY_KEY = 'referral-me';

const unwrap = (res: any) => {
  if (res.ok) return res.data;
  throw {...(res?.data || {}), status: res?.status, message: res?.data?.message || res?.problem};
};

export type RangeKey = 'month' | '30d' | '90d' | 'year' | 'all';

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Wallet ki date range — backend IST din ("YYYY-MM-DD") leta hai */
export const rangeParams = (key: RangeKey): {from?: string; to?: string} => {
  const today = new Date();
  const to = ymd(today);
  switch (key) {
    case 'month':
      return {from: ymd(new Date(today.getFullYear(), today.getMonth(), 1)), to};
    case '30d':
      return {from: ymd(new Date(today.getTime() - 29 * 86400000)), to};
    case '90d':
      return {from: ymd(new Date(today.getTime() - 89 * 86400000)), to};
    case 'year':
      return {from: ymd(new Date(today.getFullYear(), 0, 1)), to};
    default:
      return {};
  }
};

export const RANGE_OPTIONS: {key: RangeKey; label: string}[] = [
  {key: 'month', label: 'This month'},
  {key: '30d', label: '30 days'},
  {key: '90d', label: '90 days'},
  {key: 'year', label: 'This year'},
  {key: 'all', label: 'All time'},
];

/**
 * Main gate — `enabled` false / 403 (add-on off) / trainer = Refer & Earn nahi.
 * Error pe retry nahi, taaki band org pe baar-baar call na jaye.
 */
export const useReferralMe = (enabled = true) =>
  useQuery({
    queryKey: [REFERRAL_QUERY_KEY, 'me'],
    queryFn: async () => {
      const res: any = await apiClient.get('referral/me');
      if (res.ok) return res.data;
      // add-on band / referral nahi — error nahi, bas "off"
      if (res.status === 403 || res.status === 404) return {enabled: false};
      throw res?.data || {message: res?.problem};
    },
    enabled,
    retry: false,
    staleTime: 60 * 1000,
  });

export const useMyWallet = (range: RangeKey, enabled = true) =>
  useQuery({
    enabled,
    queryKey: [REFERRAL_QUERY_KEY, 'wallet', range],
    queryFn: async () => unwrap(await apiClient.get('referral/me/wallet', rangeParams(range))),
    retry: false,
  });

const PAGE = 15;

const pagedQuery = (url: string, params: Record<string, any>) => ({
  initialPageParam: 1,
  queryFn: async ({pageParam}: {pageParam: number}) =>
    unwrap(await apiClient.get(url, {...params, page: pageParam, limit: PAGE})),
  getNextPageParam: (last: any, all: any[]) =>
    last && all.length < (Number(last.totalPages) || 1) ? all.length + 1 : undefined,
  retry: false,
});

/** Kamaai / payout / refund ki entries — type = EARNING | PAYOUT | REFUND | '' (sab) */
export const useMyTransactions = (type: string) =>
  useInfiniteQuery({
    queryKey: [REFERRAL_QUERY_KEY, 'transactions', type],
    ...pagedQuery('referral/me/wallet/transactions', type ? {type} : {}),
  });

/** EMI pe aane wala hissa — status OPEN (Due + Overdue) | RECEIVED | CANCELLED */
export const useMyDues = (status: string) =>
  useInfiniteQuery({
    queryKey: [REFERRAL_QUERY_KEY, 'dues', status],
    ...pagedQuery('referral/me/wallet/dues', {status}),
  });

/** Meri leads — status ALL | OPEN | CONVERTED | LOST */
export const useMyLeads = (status: string, search: string, enabled = true) =>
  useInfiniteQuery({
    enabled,
    queryKey: [REFERRAL_QUERY_KEY, 'leads', status, search],
    ...pagedQuery('referral/me/leads', {
      ...(status && status !== 'ALL' ? {status} : {}),
      ...(search ? {search} : {}),
    }),
  });

/** Mere students (link / lead se jude) — kitna kharida, kitna share bana */
export const useMyStudents = (search: string) =>
  useInfiniteQuery({
    queryKey: [REFERRAL_QUERY_KEY, 'students', search],
    ...pagedQuery('referral/me/students', search ? {search} : {}),
  });

/* ------------------------------------------------ Add lead ka form */

export interface LeadFormField {
  key: string;
  label: string;
  fieldType: string;
  required?: boolean;
  order?: number;
  isActive?: boolean;
  maxLength?: number;
  options?: {name: string; order?: number}[];
  standardField?: string;
}

export interface LeadForm {
  name: string;
  description?: string;
  fields: LeadFormField[];
}

/**
 * Partner ko mila hua form — wahi jo uski lead link (`links.leadForm`) kholti hai:
 *   `/admin/f/<token>?ref=CODE` → admin ka chuna "Referral form"
 *   `/contact?ref=CODE`         → website ka Contact Us form
 */
export const leadFormPath = (leadForm?: string): string | null => {
  if (!leadForm) return null;
  const token = leadForm.match(/\/f\/([^/?#]+)/)?.[1];
  return token ? `public/forms/${token}` : 'public/website-form';
};

/** Form ke fields — koi form na mila / band ho to `null` (error nahi) */
export const useMyLeadForm = (path: string | null, organizationId: string, enabled = true) =>
  useQuery({
    enabled: enabled && !!path,
    queryKey: [REFERRAL_QUERY_KEY, 'lead-form', path, organizationId],
    queryFn: async (): Promise<LeadForm | null> => {
      const res: any = await apiClient.get(path as string, {organizationId});
      if (res.status === 404) return null;
      return unwrap(res)?.data || null;
    },
    retry: false,
  });

/** Form ke State / District / Area — org ke apne jode hue bhi */
export const useLeadFormGeo = (
  path: string | null,
  kind: 'states' | 'districts' | 'areas',
  params: Record<string, string>,
  enabled: boolean,
) =>
  useQuery({
    enabled: enabled && !!path,
    queryKey: [REFERRAL_QUERY_KEY, 'lead-form', path, kind, params],
    queryFn: async (): Promise<{_id: string; name: string}[]> => {
      const data: any = unwrap(await apiClient.get(`${path}/${kind}`, params));
      return Array.isArray(data) ? data : data?.docs || [];
    },
    retry: false,
    staleTime: 10 * 60 * 1000,
  });

/** Form bhar ke lead — `referralCode` se lead isi partner ki banti hai */
export const useSubmitLeadForm = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      path,
      ...body
    }: {
      path: string;
      organizationId: string;
      referralCode: string;
      values: {fieldKey: string; value: any}[];
    }) => unwrap(await apiClient.post(`${path}/submit`, body)),
    onSuccess: () => qc.invalidateQueries({queryKey: [REFERRAL_QUERY_KEY, 'leads']}),
  });
};

export const useRequestPayout = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {amount: number; note?: string}) =>
      unwrap(await apiClient.post('referral/me/payout-request', body)),
    onSuccess: () => qc.invalidateQueries({queryKey: [REFERRAL_QUERY_KEY]}),
  });
};

/* ------------------------------------------------ Payout ka bank account */

/** Apna bank account — `null` = abhi add nahi kiya */
export const useMyBank = () =>
  useQuery({
    queryKey: [REFERRAL_QUERY_KEY, 'bank'],
    queryFn: async (): Promise<BankAccount | null> => {
      const data: any = unwrap(await apiClient.get('referral/me/bank'));
      return data?.accountNumber ? data : null;
    },
    retry: false,
  });

/** Bharo / badlo — har baar admin dobara verify karta hai; verify ke baad band */
export const useSaveMyBank = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: BankFields) => unwrap(await apiClient.put('referral/me/bank', body)),
    onSuccess: () => qc.invalidateQueries({queryKey: [REFERRAL_QUERY_KEY]}),
  });
};
