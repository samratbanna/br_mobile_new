import {create} from 'apisauce';
import apiMonitor from './Monitor';
import {showErrorToast} from '~/lib/Toast';
import {APP_CONFIG} from '~/lib/appConfig';

// Org ka API URL whitelabel/brand.json (links.baseUrl) se aata hai.
// Local testing ke liye wahi badlein, yahan nahi.
export const BASE_URL = APP_CONFIG.baseUrl;

let api = create({
  baseURL: BASE_URL,
  headers: {
    Accept: 'application/json',
    'Cache-Control': 'no-cache',
    'Content-Type': 'application/json',
    // Backend public routes isi se org pehchante hain
    ...(APP_CONFIG.orgSlug ? {'x-org-slug': APP_CONFIG.orgSlug} : {}),
  },
  timeout: 45000,
});

__DEV__ && api.addMonitor(apiMonitor);

// Global plan-limit (403) toast — runs in every build (not just __DEV__).
// Purely a side-effect notification; it never swallows or short-circuits
// the response, so each call site's own res.ok / throw res.data handling
// still runs normally afterward.
const planLimitMonitor = (response: any) => {
  const message = response?.data?.message;
  if (
    response?.status === 403 &&
    typeof message === 'string' &&
    message.toLowerCase().includes('plan limit')
  ) {
    showErrorToast(
      'Your organization has reached its plan limit. Please contact your administrator.',
    );
  }
};

api.addMonitor(planLimitMonitor);

export const setAuthorizationHeader = (access_token: string) =>
  api.setHeader('Authorization', 'Bearer ' + access_token);

export const removeAuthorizationHeader = () => {
  delete api.headers['Authorization'];
};

export {api as apiClient};

export const URIS = {
  LOGIN: 'auth/login',
  FORGOT_PASSWORD_OTP: 'auth/forgot-password/otp',
  FORGOT_PASSWORD_VERIFY: 'auth/forgot-password/verify',
  FORGOT_PASSWORD_RESET: 'auth/forgot-password/reset',
  CHANGE_PASSWORD: 'portal/password',
  PHYSICALLY_MEETINGS: 'lead/followup-meeting',
  LIVE: 'liveMeeting/all',
  MEETINGLEAD: 'liveMeeting/meetingLead',
  ALLLEAD: 'lead/seller/all',
  LEAD: 'lead',
  WALLET: 'wallet/all',
  TRANSACTION: 'transaction/all',
  FOLLOWUPS: 'lead/followup-meeting',
  GET_LEAD_FOLLOWUP: 'LeadFollowUp/all',
  ADD_FOLLOWUP: 'LeadFollowUp',
  STAFFDATA: 'staff',
  DASHBOARD: 'lead/dashboard',
  // Purane builds ke liye — naya app Trainings / Resources (neeche) padhta hai
  PDF: 'uploadTemp/all?isLecture=false',
  REWARDS: 'uploadTemp/all?isAdmin=true',
  VIDEOS: 'uploadTemp/all?isLecture=true',
  // Staff Trainings (purana Videos) + Resources library (purana Files)
  TRAINING_ALL: 'training/my/all',
  TRAINING_CURRICULUM: 'training/my/curriculum',
  TRAINING_PLAYBACK: 'training/my/playback',
  TRAINING_PROGRESS: 'training/my/progress',
  TRAINING_RESOURCES: 'training/my/resources',
  TRAINING_LIBRARY: 'training/my/library',
  TRAINING_RESOURCE_VIEW: 'training/my/resources/view',
  TRAINING_RESOURCE_DOWNLOAD: 'training/my/resources/download',
  TEAM: 'staff/team',
  TEAM_DASHBOARD: 'lead/team-dashboard',
  UPDATE_TOKEN: 'staff/fcmToken',
  REMOVE_TOKEN: 'staff/fcmToken/remove',
  LOGOUT: '/logout',
  ALL_CALL_LOGS: 'CallLogs/all',
  ADD_CALL_LOGS: 'CallLogs',
  ADD_MEETING_LIST: 'liveMeeting',
  MEETING_ZOOM_STATUS: 'liveMeeting/zoom-status',
  MEETING_START_URL: 'liveMeeting/start-url',
  ALL_TASK: 'tasks/all',
  TASK: 'tasks',
  TASK_DETAIL: 'tasks/detail',
  USER_NOTIFICATION: 'notifications/user',
  ORG_ME: 'organization/me',
};
