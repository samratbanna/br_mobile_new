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

export interface ForgotPasswordError {
  message: string;
  /** backend ka code — OTP_EXPIRED, RESET_EXPIRED, NO_EMAIL … */
  code?: string;
}

/** Returns the response data, or throws an error with a message we can show */
const unwrapPasswordResponse = (res: any) => {
  if (res.ok) {
    return res.data;
  }
  const offline = res.problem === 'NETWORK_ERROR' || res.problem === 'TIMEOUT_ERROR';
  const error: ForgotPasswordError = {
    message:
      res.data?.message ||
      (offline
        ? "Couldn't reach the server. Check your internet and try again."
        : 'Something went wrong. Please try again.'),
    code: res.data?.code,
  };
  throw error;
};

const postForgotPassword = async <R>(uri: string, body: object): Promise<R> =>
  unwrapPasswordResponse(await apiClient.post(uri, body));

/**
 * Forgot password — admin panel wali hi API. OTP account ki email pe jaata hai
 * (SMS / WhatsApp pe nahi). Kadam: OTP → verify (resetToken) → naya password.
 */
export const useForgotPasswordOtp = (
  config: MutationOptions<
    {
      verificationToken: string;
      sentTo?: {email?: string};
      resendAfter?: number;
      expiresInMinutes?: number;
    },
    ForgotPasswordError,
    {identifier: string}
  >,
) =>
  useMutation({
    mutationKey: [URIS.FORGOT_PASSWORD_OTP],
    mutationFn: payload =>
      postForgotPassword(
        URIS.FORGOT_PASSWORD_OTP,
        APP_CONFIG.orgSlug ? {...payload, orgSlug: APP_CONFIG.orgSlug} : payload,
      ),
    ...config,
  });

export const useForgotPasswordVerify = (
  config: MutationOptions<
    {resetToken: string},
    ForgotPasswordError,
    {verificationToken: string; otp: string}
  >,
) =>
  useMutation({
    mutationKey: [URIS.FORGOT_PASSWORD_VERIFY],
    mutationFn: payload => postForgotPassword(URIS.FORGOT_PASSWORD_VERIFY, payload),
    ...config,
  });

export const useForgotPasswordReset = (
  config: MutationOptions<
    {success: boolean; username?: string},
    ForgotPasswordError,
    {resetToken: string; newPassword: string}
  >,
) =>
  useMutation({
    mutationKey: [URIS.FORGOT_PASSWORD_RESET],
    mutationFn: payload => postForgotPassword(URIS.FORGOT_PASSWORD_RESET, payload),
    ...config,
  });

/** Logged-in staff change their own password. The backend checks the current one. */
export const useChangePassword = (
  config: MutationOptions<
    {updated: boolean},
    ForgotPasswordError,
    {currentPassword: string; newPassword: string}
  >,
) =>
  useMutation({
    mutationKey: [URIS.CHANGE_PASSWORD],
    mutationFn: async payload =>
      unwrapPasswordResponse(await apiClient.patch(URIS.CHANGE_PASSWORD, payload)),
    ...config,
  });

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
