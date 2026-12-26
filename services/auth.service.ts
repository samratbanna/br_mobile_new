import {MutationOptions, useMutation} from '@tanstack/react-query';
import {apiClient, URIS} from './api';
import {APP_CONFIG} from '~/lib/appConfig';

/**
 * Login / refresh. White-label build me orgSlug saath jaata hai — ek number
 * kai orgs me staff ho sakta hai, aur dusri org ka token is app me nahi
 * chalna chahiye. Credentials sirf body me (URL me nahi — logs me jaate hain).
 */
export const useLogin = (config: MutationOptions) => {
  return useMutation({
    mutationKey: ['login'],
    mutationFn: async (payload: any): Promise<any> => {
      const body = APP_CONFIG.orgSlug
        ? {...payload, orgSlug: APP_CONFIG.orgSlug}
        : payload;
      const res: any = await apiClient.post(URIS.LOGIN, body);
      if (res.ok) {
        return res.data;
      }
      throw res.data;
    },
    ...config,
  });
};

export const useLogout = (config: MutationOptions) => {
  return useMutation({
    mutationKey: ['logout'],
    mutationFn: async (): Promise<any> => {
      const res = await apiClient.delete(URIS.LOGOUT);
      if (res.ok) {
        return res.data;
      }
      throw res.data;
    },
    ...config,
  });
};


export const updateFcmToken = (config: MutationOptions) => {
  return useMutation<any, Error, any>({
    mutationKey: [URIS.UPDATE_TOKEN],
    mutationFn: async (payload: any): Promise<any> => {
      const res = await apiClient.patch(URIS.UPDATE_TOKEN, payload);
      if (res.ok) {
        return res.data;
      }
      throw res;
    },
    ...config,
  });
};
