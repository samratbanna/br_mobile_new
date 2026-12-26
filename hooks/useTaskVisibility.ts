import {useCallback} from 'react';
import {getAllTasks} from '~/services/task.service';
import {useSessionContext} from '~/providers/session/ctx';

/**
 * Task ka UI (tab, Home shortcut, texts) dikhana hai ya nahi — sab yahin se.
 *
 * `count`     user ke saare tasks (har status); load hone tak undefined
 * `showTasks` count 0 ho ya abhi load ho raha ho to false. Count aa hi na paye
 *             (network error) to true, taaki jiske tasks hain uska tab na chhupe
 *
 * Params wahi jo Tasks > All list ke hain, isliye react-query cache share hota hai.
 */
export const useTaskVisibility = () => {
  const {user} = useSessionContext();
  const userId = user?._id;
  const params = userId ? {assignedTo: userId, limit: 10, status: ''} : null;
  // null = query band; bina user ke call poori org ke tasks gin leti
  const {data, isError, refetch} = getAllTasks(params as any);
  const total = (data as any)?.pages?.[0]?.totalDocs;
  const count: number | undefined = typeof total === 'number' ? total : undefined;
  // refetch() band query ko bhi chala deta hai, isliye user yahan bhi check
  const refresh = useCallback(() => {
    if (userId) refetch();
  }, [userId, refetch]);
  return {count, showTasks: count === undefined ? isError : count > 0, refresh};
};
