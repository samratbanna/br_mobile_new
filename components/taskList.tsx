import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Text, View} from 'react-native';
import {
  Check,
  ChevronDown,
  ClipboardList,
  Clock,
  Link2,
  Loader,
  Pause,
  X,
} from 'lucide-react-native';
import Modal from 'react-native-modal';
import {size} from 'lodash';
import {useFocusEffect, useRouter} from 'expo-router';
import {useSessionContext} from '~/providers/session/ctx';
import SelectDropdown from 'react-native-select-dropdown';
import moment from 'moment';
import {Task} from '~/interfaces/task.interface';
import {getAllTasks} from '~/services/task.service';
import {Avatar, Button, Card, EmptyState, IconButton, Pill, T} from '~/components/ds';
import {fonts, palette, radius, shadows, taskStatusMeta, tones, ToneName} from '~/lib/theme';

export const TASK_STATUS_COLORS = {
  PENDING: '#FFA500',
  IN_PROGRESS: '#007BFF',
  COMPLETED: '#28A745',
  HOLD: '#6C757D',
  CANCELLED: '#DC3545',
};

/** Due date → pill label + tone (overdue = danger, today = warn) */
export const dueMeta = (
  dueDate?: string | null,
  status?: string | null,
): {label: string; tone: ToneName} | null => {
  if (!dueDate) return null;
  const due = moment(dueDate);
  const closed = status === 'COMPLETED' || status === 'CANCELLED';
  if (closed) return {label: `Due ${due.format('DD MMM, YY')}`, tone: 'neutral'};
  const today = moment().startOf('day');
  if (due.isBefore(today, 'day')) return {label: `Overdue · ${due.format('DD MMM')}`, tone: 'danger'};
  if (due.isSame(today, 'day')) return {label: 'Due today', tone: 'warn'};
  if (due.isSame(moment(today).add(1, 'day'), 'day')) return {label: 'Due tomorrow', tone: 'info'};
  return {label: `Due ${due.format('DD MMM, YY')}`, tone: 'neutral'};
};

/** Rounded-square status mark (the "check circle" on a task card) */
export const TaskStatusMark = ({status, size: s = 26}: {status?: string | null; size?: number}) => {
  const icon = Math.round(s * 0.54);
  const base = {
    width: s,
    height: s,
    borderRadius: s * 0.35,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  switch (status) {
    case 'COMPLETED':
      return (
        <View style={[base, {backgroundColor: tones.success.solid}]}>
          <Check size={icon} color="#fff" strokeWidth={3} />
        </View>
      );
    case 'CANCELLED':
      return (
        <View style={[base, {backgroundColor: tones.danger.bg}]}>
          <X size={icon} color={tones.danger.fg} strokeWidth={3} />
        </View>
      );
    case 'HOLD':
      return (
        <View style={[base, {backgroundColor: tones.warn.bg}]}>
          <Pause size={icon} color={tones.warn.fg} strokeWidth={3} />
        </View>
      );
    case 'IN_PROGRESS':
      return (
        <View style={[base, {backgroundColor: tones.info.bg, borderWidth: 2, borderColor: tones.info.solid}]}>
          <Loader size={icon - 2} color={tones.info.fg} strokeWidth={3} />
        </View>
      );
    default:
      return <View style={[base, {backgroundColor: palette.surface, borderWidth: 2, borderColor: palette.border}]} />;
  }
};

export const TaskList = ({type}: {type: string}) => {
  const {user, logout} = useSessionContext();

  const {
    data,
    isLoading,
    error,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
    refetch,
  } = getAllTasks({assignedTo: user?._id, limit: 10, status: type});

  useFocusEffect(
    React.useCallback(() => {
      refetch();
      return () => {
        refetch();
      };
    }, []),
  );

  useEffect(() => {
    if (error && error.status === 401) {
      logout();
    }
  }, [error]);

  const allTasks = useMemo(
    () => data?.pages.flatMap(page => page.docs) || [],
    [data],
  );

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  if (isLoading) {
    return (
      <View style={{flex: 1, paddingTop: 40, alignItems: 'center'}}>
        <ActivityIndicator color={palette.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={{flex: 1}}
      data={allTasks}
      renderItem={({item, index}) => (
        <TaskItem item={item} isLast={size(allTasks) === index + 1} />
      )}
      keyExtractor={(item, index) => item._id + index}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.5}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{padding: 16, paddingTop: 12, paddingBottom: 110, gap: 12}}
      ListEmptyComponent={() => (
        <EmptyState
          icon={ClipboardList}
          title="No tasks"
          subtitle="Tasks assigned to you will show up here."
        />
      )}
      ListFooterComponent={
        isFetchingNextPage ? <ActivityIndicator color={palette.primary} style={{marginTop: 8}} /> : null
      }
    />
  );
};

export const TASK_ICONS = {
  PENDING: <Clock size={12} strokeWidth={3} color={'white'} />,
  IN_PROGRESS: <Loader size={12} strokeWidth={3} color={'white'} />,
  COMPLETED: <Check size={12} strokeWidth={3} color={'white'} />,
  HOLD: <Pause size={12} strokeWidth={3} color={'white'} />,
  CANCELLED: <X size={12} strokeWidth={3} color={'white'} />,
};

const TaskItem = ({item}: {item: Task; isLast: boolean}) => {
  const router = useRouter();
  const {setTask} = useSessionContext();
  const done = item.status === 'COMPLETED' || item.status === 'CANCELLED';
  const due = dueMeta(item.dueDate, item.status);
  const status = taskStatusMeta(item.status);
  const assignee =
    item.assignedTo && typeof item.assignedTo === 'object' ? item.assignedTo.name : undefined;
  const hasLead = !!(item as any)?.leadId;

  return (
    <Card
      onPress={() => {
        setTask(item);
        router.push(`/(app)/(drawer)/screens/taskDetails`);
      }}
      style={{padding: 16, flexDirection: 'row', gap: 14}}>
      <View style={{marginTop: 1}}>
        <TaskStatusMark status={item.status} />
      </View>
      <View style={{flex: 1, minWidth: 0}}>
        <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 10}}>
          <T
            variant="label"
            numberOfLines={2}
            style={{flex: 1, fontSize: 15, lineHeight: 21, color: done ? palette.faint : palette.text}}>
            {item.title}
          </T>
          <Pill label={status.label} tone={status.tone} />
        </View>
        {item.description ? (
          <T variant="caption" numberOfLines={2} style={{marginTop: 3, fontFamily: fonts.medium}}>
            {item.description}
          </T>
        ) : null}
        {hasLead ? (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6}}>
            <Link2 size={13} color={palette.primaryText} strokeWidth={2.2} />
            <T variant="caption" color={palette.primaryText} style={{fontFamily: fonts.bold}}>
              Linked lead
            </T>
          </View>
        ) : null}
        {due || assignee ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 12,
              gap: 10,
            }}>
            {due ? <Pill label={due.label} tone={due.tone} /> : <View />}
            {assignee ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1}}>
                <Avatar name={assignee} size={26} />
                <T
                  variant="caption"
                  numberOfLines={1}
                  style={{color: palette.body, textTransform: 'capitalize', flexShrink: 1}}>
                  {assignee}
                </T>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
};

interface ModalParams {
  isModalVisible: boolean;
  setModalVisible: (value: boolean) => void;
  _onSubmit: (vendor: any, staff: any) => void;
  staff: any;
  vendor: any;
}

const SelectField = ({label, value, placeholder}: {label: string; value?: string; placeholder: string}) => (
  <View style={{marginTop: 14}}>
    <T variant="overline" style={{marginBottom: 6}}>
      {label}
    </T>
    <View
      style={{
        height: 50,
        borderRadius: radius.md,
        backgroundColor: palette.field,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <T variant="label" color={value ? palette.text : palette.faint} style={{fontFamily: fonts.semibold}}>
        {value || placeholder}
      </T>
      <ChevronDown size={18} color={palette.faint} />
    </View>
  </View>
);

const dropdownRow = (label?: string) => (
  <View style={{paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: palette.line}}>
    <Text style={{fontFamily: fonts.semibold, fontSize: 14, color: palette.text}}>{label}</Text>
  </View>
);

const dropdownStyle = {backgroundColor: palette.surface, borderRadius: radius.md, ...shadows.raised};

const FilterModal: React.FC<ModalParams> = ({
  isModalVisible,
  setModalVisible,
  _onSubmit,
  vendor,
  staff,
}) => {
  const [selectedVendor, setSelectedVendor] = useState<any>(vendor);
  const [selectedStaff, setSelectedStaff] = useState<any>(staff);

  const submit = () => {
    _onSubmit(selectedVendor, selectedStaff);
    setModalVisible(false);
  };

  const {data} = useGetFilterData();

  const vendors = useMemo(() => {
    if (data[2] && size(data[2].data)) {
      return data[2]?.data;
    }
    return [];
  }, [data]);

  const staffs = useMemo(() => {
    if (data[1] && size(data[1].data)) {
      return data[1]?.data;
    }
    return [];
  }, [data]);

  const _onReset = () => {
    setSelectedStaff(undefined);
    setSelectedVendor(undefined);
  };

  return (
    <Modal
      isVisible={isModalVisible}
      onBackdropPress={() => setModalVisible(false)}
      style={{justifyContent: 'flex-end', margin: 0}}>
      <View
        style={{
          backgroundColor: palette.surface,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          padding: 20,
          paddingBottom: 32,
        }}>
        <View style={{alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: palette.border, marginBottom: 14}} />
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
          <T variant="title" style={{fontSize: 20}}>
            Filter
          </T>
          <IconButton icon={X} label="Close filter" onPress={() => setModalVisible(false)} />
        </View>
        <SelectDropdown
          data={staffs || []}
          onSelect={selectedItem => {
            setSelectedStaff(selectedItem);
          }}
          renderButton={() => (
            <View>
              <SelectField label="Staff" value={selectedStaff?.name} placeholder="Select staff" />
            </View>
          )}
          renderItem={action => dropdownRow(action?.name)}
          showsVerticalScrollIndicator={false}
          dropdownStyle={dropdownStyle}
        />
        <SelectDropdown
          data={vendors || []}
          onSelect={selectedItem => {
            setSelectedVendor(selectedItem);
          }}
          renderButton={() => (
            <View>
              <SelectField label="Vendor" value={selectedVendor?.vendorName} placeholder="Select vendor" />
            </View>
          )}
          renderItem={action => dropdownRow(action?.vendorName)}
          showsVerticalScrollIndicator={false}
          dropdownStyle={dropdownStyle}
        />
        <View style={{flexDirection: 'row', gap: 10, marginTop: 22}}>
          <Button label="Reset" variant="soft" onPress={_onReset} style={{flex: 1}} />
          <Button label="Apply" variant="ink" onPress={submit} style={{flex: 1}} />
        </View>
      </View>
    </Modal>
  );
};
