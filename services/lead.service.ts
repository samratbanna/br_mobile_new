import {
  MutationFunction,
  MutationOptions,
  useMutation,
  UseMutationOptions,
  useQuery,
} from '@tanstack/react-query';
import {apiClient, URIS} from './api';
import {CallLogs, Followups, Lead, LeadDemo, LeadResponse} from '~/interfaces/lead.interface';
import { useRef } from 'react';
import {useLeadStore} from '~/store/lead.store';

interface Payload {
  leadId: string;
  isDemo?: true;
}
export const getFollowUps = (payload: Payload) => {
  return useQuery<Followups[], Error, Followups[], [string, Payload]>({
    queryKey: [URIS.GET_LEAD_FOLLOWUP, payload],
    queryFn: async (): Promise<Followups[]> => {
      const res = await apiClient.get(URIS.GET_LEAD_FOLLOWUP, payload);
      if (res.ok) {
        return res.data as Followups[];
      }
      throw res?.data;
    },
    retry: false,
  });
};

interface getAllLeadConfig
  extends UseMutationOptions<LeadResponse, Error, any> {}

export const getAllLeads = (config: getAllLeadConfig) => {
  const controllerRef = useRef<AbortController | null>(null);
  return useMutation<LeadResponse, Error, any>({
    mutationKey: [URIS.ALLLEAD],
    mutationFn: async (payload: any): Promise<LeadResponse> => {
      if (controllerRef.current) {
        controllerRef.current.abort();
      }

      // Create new controller for this request
      const controller = new AbortController();
      controllerRef.current = controller;

      const res = await apiClient.get(URIS.ALLLEAD, {
        ...payload,
        signal: controller.signal,
      });
      if (res.ok) {
        // Clear controller when request finishes
        controllerRef.current = null;

        return res.data as LeadResponse;
      }
      throw res;
    },
    ...config,
  });
};

export const getAllFollowupLeads = (config: getAllLeadConfig) => {
  const controllerRef = useRef<AbortController | null>(null);
  return useMutation<LeadResponse, Error, any>({
    mutationKey: [URIS.FOLLOWUPS],
    mutationFn: async (payload: any): Promise<LeadResponse> => {
      // Create new controller for this request
      const controller = new AbortController();
      controllerRef.current = controller;

      const res = await apiClient.get(URIS.FOLLOWUPS, {
        ...payload,
        signal: controller.signal,
      });
      if (res.ok) {
        // Clear controller when request finishes
        controllerRef.current = null;
        return res.data as LeadResponse;
      }
      throw res;
    },
    ...config,
  });
};

export const getAllMeetingList = (config: getAllLeadConfig) => {
  return useMutation<LeadResponse, Error, any>({
    mutationKey: [URIS.MEETINGLEAD],
    mutationFn: async (payload: any): Promise<LeadResponse> => {
      const res = await apiClient.get(URIS.MEETINGLEAD, payload);
      if (res.ok) {
        return res.data as LeadResponse;
      }
      throw res;
    },
    ...config,
  });
};

/** Staff for the "Assigned To" pickers (same list as the admin panel) */
export const getStaffList = () => {
  return useQuery<{_id: string; name: string}[], Error>({
    queryKey: [URIS.STAFF_LIST],
    queryFn: async () => {
      const res: any = await apiClient.get(URIS.STAFF_LIST, {noPaginate: true});
      if (res.ok) {
        // keep only what the picker needs, not the full staff records
        return (res.data?.docs || []).map((s: any) => ({_id: s._id, name: s.name}));
      }
      throw res?.data;
    },
    retry: false,
    staleTime: 60000,
  });
};

export const addFollowup = (config: MutationOptions) => {
  return useMutation<any, Error, any>({
    mutationKey: [URIS.ADD_FOLLOWUP],
    mutationFn: async (payload: any): Promise<any> => {
      const res = await apiClient.post(URIS.ADD_FOLLOWUP, payload);
      if (res.ok) {
        useLeadStore.getState().markLeadsDirty();
        return res.data;
      }
      throw res;
    },
    ...config,
  });
};

export const updateLead = (config: any) => {
  return useMutation<any, Error, any>({
    mutationKey: [URIS.LEAD],
    mutationFn: async (payload: any): Promise<any> => {
      const res = await apiClient.patch(URIS.LEAD, payload);
      if (res.ok) {
        useLeadStore.getState().markLeadsDirty();
        return res.data;
      }
      throw res;
    },
    ...config,
  });
};

export interface AddDemoParams {
  staffId?: string
  dateTime: string
  isDemo: boolean
  leadId: string
  meetingtype: string
  time: string
  title: string
  remark?: string
  url?: string
  meetingSource?: 'ZOOM' | 'MANUAL'
  durationMin?: number
}

export const addDemo = (config: any) => {
  return useMutation<any, Error, any>({
    mutationKey: [URIS.ADD_MEETING_LIST],
    mutationFn: async (payload: any): Promise<any> => {
      const res = await apiClient.post(URIS.ADD_MEETING_LIST, payload);
      if (res.ok) {
        useLeadStore.getState().markLeadsDirty();
        return res.data;
      }
      throw res;
    },
    ...config,
  });
};

/** Is the org's Zoom connected? If so the demo link is created automatically. */
export const getMeetingZoomStatus = (enabled = true) => {
  return useQuery<{connected: boolean; plan: string}, Error>({
    queryKey: [URIS.MEETING_ZOOM_STATUS],
    enabled,
    queryFn: async () => {
      const res: any = await apiClient.get(URIS.MEETING_ZOOM_STATUS);
      if (res.ok) {
        return res.data;
      }
      throw res?.data;
    },
    retry: false,
    staleTime: 60000,
  });
};

/** "Start as host" — har baar taaza (Zoom ka start link jaldi expire hota hai) */
export const fetchMeetingStartUrl = async (id: string): Promise<string> => {
  const res: any = await apiClient.get(URIS.MEETING_START_URL, {id});
  if (res.ok && res.data?.startUrl) {
    return res.data.startUrl;
  }
  throw new Error(res?.data?.message || 'Could not start the meeting');
};

export const getAllDemoList = (payload: Payload) => {
  return useQuery<LeadDemo[], Error, LeadDemo[], [string, Payload]>({
    queryKey: [URIS.LIVE, payload],
    queryFn: async (): Promise<LeadDemo[]> => {
      const res = await apiClient.get(URIS.LIVE, payload);
      if (res.ok) {
        return res.data as LeadDemo[];
      }
      throw res?.data;
    },
    retry: false,
  });
};

export const fetchLead = async (id: string): Promise<Lead> => {
  const res = await apiClient.get(URIS.LEAD, {id});
  if (res.ok && res.data) {
    return res.data as Lead;
  }
  throw res?.data;
};

export const getLead = (payload: {id: string}) => {
  return useQuery<Lead, Error, Lead, [string, {id: string}]>({
    queryKey: [URIS.LEAD, payload],
    queryFn: async (): Promise<Lead> => {
      const res = await apiClient.get(URIS.LEAD, payload);
      if (res.ok) {
        return res.data as Lead;
      }
      throw res?.data;
    },
    retry: false,
  });
};

export const getAllCallLogList = (payload: Payload) => {
  return useQuery<CallLogs[], Error, CallLogs[], [string, Payload]>({
    queryKey: [URIS.ALL_CALL_LOGS, payload],
    queryFn: async (): Promise<CallLogs[]> => {
      const res = await apiClient.get(URIS.ALL_CALL_LOGS, payload);
      if (res.ok) {
        return res.data as CallLogs[];
      }
      throw res?.data;
    },
    retry: false,
  });
};
