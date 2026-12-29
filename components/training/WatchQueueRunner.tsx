import {useEffect} from 'react';
import {AppState} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import {useQueryClient} from '@tanstack/react-query';
import {useSessionContext} from '~/providers/session/ctx';
import {TRAINING_QUERY_KEY} from '~/services/training.service';
import {flushWatchQueue, onWatchSaved, setWatchQueueStaff} from '~/lib/watchQueue';

/**
 * Sends training progress that is still on the phone: when the app opens or
 * comes back, and when the internet is back. Shows nothing.
 */
export const WatchQueueRunner = () => {
  const {user} = useSessionContext();
  const queryClient = useQueryClient();
  const staffId = user?._id;

  useEffect(() => {
    setWatchQueueStaff(staffId);
    if (!staffId) return undefined;

    // data from an earlier day changes the ticks and % in the lists
    const sendAndRefresh = async () => {
      let saved = false;
      const stop = onWatchSaved(() => {
        saved = true;
      });
      await flushWatchQueue();
      stop();
      if (saved) queryClient.invalidateQueries({queryKey: [TRAINING_QUERY_KEY]});
    };

    let online: boolean | null = null;
    sendAndRefresh();
    const app = AppState.addEventListener('change', state => {
      if (state === 'active') flushWatchQueue();
    });
    const net = NetInfo.addEventListener(state => {
      if (state.isConnected && online === false) sendAndRefresh();
      online = !!state.isConnected;
    });
    return () => {
      app.remove();
      net();
      setWatchQueueStaff(null);
    };
  }, [queryClient, staffId]);

  return null;
};
