import {useQuery} from '@tanstack/react-query';
import {newId} from '~/lib/newId';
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

export type TrainingProgressPayload = {
  lessonId: string;
  saveId?: string;
  visitId?: string;
  /** AUDIO = the audio under a video; without it the session's own video / audio */
  media?: 'AUDIO';
  device?: 'APP';
  agoSec?: number;
  positionSec?: number;
  durationSec?: number;
  watchedSec?: number;
  buckets?: number[];
  skips?: number;
  skippedSec?: number;
  rewinds?: number;
  isCompleted?: boolean;
  opened?: boolean;
};

/**
 * Sends one save. Never throws; `status` is missing without internet.
 * Screens don't call this: they use `lib/watchQueue.ts`, which keeps the data
 * on the phone until it is sent.
 */
export const postTrainingProgress = async (
  payload: TrainingProgressPayload,
): Promise<{ok: boolean; status?: number; data?: any}> => {
  try {
    const res: any = await apiClient.post(URIS.TRAINING_PROGRESS, payload);
    return {ok: !!res.ok, status: res.status || undefined, data: res.data};
  } catch (e) {
    return {ok: false};
  }
};

/** Bookmark of an audio (heart in the player) */
export const saveTrainingBookmark = async (lessonId: string, saved: boolean) =>
  unwrap(await apiClient.post(URIS.TRAINING_BOOKMARK, {lessonId, saved}));

/** The admin's report counts downloads and shares apart */
export const fetchResourceDownloadUrl = async (resourceId: string, share = false): Promise<string> =>
  unwrap(
    await apiClient.get(URIS.TRAINING_RESOURCE_DOWNLOAD, {
      resourceId,
      ...(share ? {share: 1} : {}),
      useId: newId(),
      device: 'APP',
    }),
  )?.url;

/**
 * View-only file — bytes isi route se, login ke header ke saath (koi share
 * hone wala link nahi). react-native-pdf / expo-image ka `source` yahi hai.
 *
 * `useId` = one id for one opening, so the admin's report counts it once, also
 * when the file is asked for again. It must stay the same while the viewer is open.
 */
export const resourceViewSource = (resourceId: string, useId: string) => ({
  uri: `${BASE_URL}${URIS.TRAINING_RESOURCE_VIEW}?resourceId=${encodeURIComponent(resourceId)}&useId=${useId}&device=APP`,
  headers: {Authorization: String((apiClient.headers as any)?.Authorization || '')},
});
