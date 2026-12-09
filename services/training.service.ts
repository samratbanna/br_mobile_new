import {useQuery} from '@tanstack/react-query';
import {apiClient, BASE_URL, URIS} from './api';

/**
 * Staff Trainings + Resources library — backend `training/my/*`.
 * Admin panel ka staff viewer bhi yahi APIs use karta hai.
 */

const unwrap = (res: any) => {
  if (res.ok) return res.data;
  throw res?.data || {message: res?.problem};
};

/** Saari staff-training queries isi key ke neeche — progress pe ek saath refresh */
export const TRAINING_QUERY_KEY = 'staff-training';

export const useTrainings = () =>
  useQuery({
    queryKey: [TRAINING_QUERY_KEY, 'all'],
    queryFn: async () => unwrap(await apiClient.get(URIS.TRAINING_ALL)),
    retry: false,
  });

export const useTrainingCurriculum = (trainingId?: string) =>
  useQuery({
    queryKey: [TRAINING_QUERY_KEY, 'curriculum', trainingId],
    queryFn: async () => unwrap(await apiClient.get(URIS.TRAINING_CURRICULUM, {trainingId})),
    enabled: !!trainingId,
    retry: false,
  });

export const useTrainingResources = (trainingId?: string) =>
  useQuery({
    queryKey: [TRAINING_QUERY_KEY, 'resources', trainingId],
    queryFn: async () => unwrap(await apiClient.get(URIS.TRAINING_RESOURCES, {trainingId})),
    enabled: !!trainingId,
    retry: false,
  });

export const useResourceLibrary = () =>
  useQuery({
    queryKey: [TRAINING_QUERY_KEY, 'library'],
    queryFn: async () => unwrap(await apiClient.get(URIS.TRAINING_LIBRARY)),
    retry: false,
  });

/** Signed URL 5 min me expire hota hai — cache nahi; `refresh` = chalte player ka naya link */
export const fetchTrainingPlayback = async (lessonId: string, refresh = false) =>
  unwrap(await apiClient.get(URIS.TRAINING_PLAYBACK, {lessonId, ...(refresh ? {refresh: 1} : {})}));

/** Best-effort — fail ho to player nahi rukna chahiye */
export const saveTrainingProgress = async (payload: {
  lessonId: string;
  positionSec?: number;
  watchedSec?: number;
  isCompleted?: boolean;
}) => {
  try {
    const res: any = await apiClient.post(URIS.TRAINING_PROGRESS, payload);
    return res.ok ? res.data : null;
  } catch (e) {
    return null;
  }
};

export const fetchResourceDownloadUrl = async (resourceId: string): Promise<string> =>
  unwrap(await apiClient.get(URIS.TRAINING_RESOURCE_DOWNLOAD, {resourceId}))?.url;

/**
 * View-only file — bytes isi route se, login ke header ke saath (koi share
 * hone wala link nahi). react-native-pdf / expo-image ka `source` yahi hai.
 */
export const resourceViewSource = (resourceId: string) => ({
  uri: `${BASE_URL}${URIS.TRAINING_RESOURCE_VIEW}?resourceId=${encodeURIComponent(resourceId)}`,
  headers: {Authorization: String((apiClient.headers as any)?.Authorization || '')},
});
