import {useInfiniteQuery, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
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

export interface NewLead {
  name: string;
  contact: string;
  email?: string;
  leadFor?: 'STUDENT' | 'SCHOOL' | 'CLIENT' | '';
  schoolName?: string;
  city?: string;
  note?: string;
}

export const useAddMyLead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: NewLead) => unwrap(await apiClient.post('referral/me/leads', body)),
    onSuccess: () => qc.invalidateQueries({queryKey: [REFERRAL_QUERY_KEY, 'leads']}),
  });
};

/** Apni lead ka status badlo — Converted / Registered nahi (wo team karti hai, backend bhi rokta hai) */
export const useSetMyLeadStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({id, status}: {id: string; status: string}) =>
      unwrap(await apiClient.patch(`referral/me/leads/${id}/status`, {status})),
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
