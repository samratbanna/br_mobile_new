import React, {useState} from 'react';
import {useSessionContext} from '~/providers/session/ctx';
import moment from 'moment';
import {CalendarClock, CalendarDays, History} from 'lucide-react-native';
import {ActivityIndicator, ScrollView, Text, View} from 'react-native';
import {updateStatus} from '~/services/task.service';
import {showSuccessToast} from '~/lib/Toast';
import {getLead} from '~/services/lead.service';
import {useRouter} from 'expo-router';
import {
  ActionBar,
  Avatar,
  Button,
  Card,
  Chip,
  InfoRow,
  Pill,
  T,
} from '~/components/ds';
import {fonts, palette, taskStatusMeta} from '~/lib/theme';
import {dueMeta, TaskStatusMark} from './taskList';

const STATUS_OPTIONS = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'HOLD'];

export const TaskDetail = () => {
  const router = useRouter();
  const [comment, setComment] = useState();
  const {task, user, setTask, lead, setLead} = useSessionContext();

  const {mutate: updateStatusAction, isPending: pending} = updateStatus({
    onSuccess: response => {
      console.log('response', response);
      showSuccessToast('Task status updated');
      setTask({...task, status: response?.status});
    },
    onError: (error: Error) => {
      console.log('Error', error);
    },
  });

  const _onHandleStatusChange = (status: string) => {
    updateStatusAction({status, id: task?._id});
  };

  const {data, isLoading} = getLead({
    id: task?.leadId,
  });

  const status = taskStatusMeta(task?.status);
  const due = dueMeta(task?.dueDate, task?.status);
  const locked = task.status === 'CANCELLED' || task.status === 'COMPLETED';

  return (
    <View style={{flex: 1}}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{padding: 16, gap: 16, paddingBottom: task?.leadId ? 110 : 32}}>
        {/* Summary */}
        <Card>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <TaskStatusMark status={task?.status} size={30} />
            <Pill label={status.label} tone={status.tone} />
            {due ? <Pill label={due.label} tone={due.tone} /> : null}
          </View>
          <T variant="title" style={{fontSize: 21, marginTop: 14, textTransform: 'capitalize'}}>
            {`${task.title}`}
          </T>
          {task.description ? (
            <T style={{marginTop: 6}}>{`${task.description}`}</T>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginTop: 14,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: palette.line,
            }}>
            <History size={14} color={palette.faint} />
            <T variant="caption">
              Last updated {moment(task.updatedAt).format('DD MMM, hh:mm A')}
            </T>
          </View>
        </Card>

        {/* Details */}
        <Card style={{paddingVertical: 6}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12}}>
            <Avatar name={user?.name || 'NA'} size={36} />
            <View style={{flex: 1, minWidth: 0}}>
              <T variant="caption">Assigned to</T>
              <T variant="label" style={{marginTop: 1, textTransform: 'capitalize'}}>
                {user?.name || '-'}
              </T>
            </View>
          </View>
          <InfoRow
            icon={CalendarDays}
            label="Created at"
            value={moment(task.createdAt).format('DD MMM, hh:mm A')}
          />
          <InfoRow
            icon={CalendarClock}
            label="Due date"
            value={task.dueDate ? moment(task.dueDate).format('DD MMM, YYYY') : '-'}
          />
        </Card>

        {/* Status */}
        <Card>
          <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
            <T variant="heading">{locked ? 'Current status' : 'Update status'}</T>
            {pending ? <ActivityIndicator color={palette.primary} /> : null}
          </View>
          {locked ? (
            <View style={{marginTop: 12}}>
              <Pill label={status.label} tone={status.tone} />
              <Text style={{fontFamily: fonts.medium, fontSize: 12, color: palette.muted, marginTop: 8}}>
                This task is closed, so its status can no longer be changed.
              </Text>
            </View>
          ) : (
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12}}>
              {STATUS_OPTIONS.map(s => (
                <Chip
                  key={s}
                  label={taskStatusMeta(s).label}
                  active={task.status === s}
                  onPress={() => _onHandleStatusChange(s)}
                />
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      {task?.leadId ? (
        <ActionBar>
          <Button
            label="View associated lead"
            variant="ink"
            loading={isLoading}
            onPress={() => {
              setLead(data);
              router.push('/screens/leadDetailFromTask');
            }}
            style={{flex: 1}}
          />
        </ActionBar>
      ) : null}
    </View>
  );
};
