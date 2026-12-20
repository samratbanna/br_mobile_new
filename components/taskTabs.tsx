import React, {useMemo, useState} from 'react';
import {useWindowDimensions, View} from 'react-native';
import {SceneMap, TabView} from 'react-native-tab-view';
import moment from 'moment';
import {Chip, ChipRow, InkHeader, Ring, T} from '~/components/ds';
import {getAllTasks} from '~/services/task.service';
import {useSessionContext} from '~/providers/session/ctx';
import {palette} from '~/lib/theme';
import {TaskList} from './taskList';

/**
 * Total count per status. Same query keys the tab lists use, so react-query
 * serves these from the shared cache (no extra requests).
 */
const useTaskTotal = (assignedTo: string | undefined, status: string) => {
  const {data} = getAllTasks({assignedTo, limit: 10, status} as any);
  const total = (data as any)?.pages?.[0]?.totalDocs;
  return typeof total === 'number' ? total : undefined;
};

const TaskSummary = ({
  all,
  done,
  pending,
  inProgress,
}: {
  all?: number;
  done?: number;
  pending?: number;
  inProgress?: number;
}) => {
  const ready = all !== undefined && done !== undefined;
  const pct = ready && all ? done! / all! : 0;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginTop: 18,
        padding: 16,
        borderRadius: 18,
        backgroundColor: palette.inkSoft,
      }}>
      <Ring value={pct} size={64} stroke={7}>
        <T variant="label" color="#fff" style={{fontSize: 13}}>
          {ready ? `${Math.round(pct * 100)}%` : '–'}
        </T>
      </Ring>
      <View style={{flex: 1, minWidth: 0}}>
        <T variant="label" color="#fff" style={{fontSize: 15}}>
          {ready ? `${done} of ${all} tasks completed` : 'Loading summary…'}
        </T>
        <T variant="caption" color={palette.inkMuted} style={{marginTop: 3}}>
          {[
            pending !== undefined ? `${pending} pending` : null,
            inProgress !== undefined ? `${inProgress} in progress` : null,
          ]
            .filter(Boolean)
            .join(' · ') || ' '}
        </T>
      </View>
    </View>
  );
};

export default () => {
  const layout = useWindowDimensions();
  const [index, setIndex] = React.useState(0);
  const {user} = useSessionContext();

  const [routes] = useState([
    {
      title: 'In Progress',
      key: 'inprogress',
    },
    {
      title: 'Pending',
      key: 'pending',
    },
    {
      title: 'Completed',
      key: 'completed',
    },
    {
      title: 'All',
      key: 'all',
    },
  ]);

  const inProgress = useTaskTotal(user?._id, 'IN_PROGRESS');
  const pending = useTaskTotal(user?._id, 'PENDING');
  const completed = useTaskTotal(user?._id, 'COMPLETED');
  const all = useTaskTotal(user?._id, '');
  const counts: Record<string, number | undefined> = {
    inprogress: inProgress,
    pending,
    completed,
    all,
  };

  const renderScene = useMemo(
    () =>
      SceneMap({
        inprogress: () => <TaskList type={'IN_PROGRESS'} />,
        pending: () => <TaskList type={'PENDING'} />,
        completed: () => <TaskList type={'COMPLETED'} />,
        all: () => <TaskList type={''} />,
      }),
    [],
  );

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader title="Tasks" subtitle={moment().format('dddd, D MMMM')}>
        <TaskSummary all={all} done={completed} pending={pending} inProgress={inProgress} />
      </InkHeader>
      <TabView
        navigationState={{index, routes}}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{width: layout.width, height: layout.height}}
        style={{backgroundColor: palette.canvas}}
        renderTabBar={props => (
          <View style={{paddingTop: 12}}>
            <ChipRow>
              {props.navigationState.routes.map((r, i) => (
                <Chip
                  key={r.key}
                  label={r.title ?? ''}
                  count={counts[r.key]}
                  active={props.navigationState.index === i}
                  onPress={() => props.jumpTo(r.key)}
                />
              ))}
            </ChipRow>
          </View>
        )}
      />
    </View>
  );
};
