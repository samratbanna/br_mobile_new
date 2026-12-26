import React, {useMemo} from 'react';
import {FlatList, Linking, View} from 'react-native';
import moment from 'moment';
import {size} from 'lodash';
import {CalendarCheck, CalendarDays, Video} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {getMeetings} from '~/services';
import {CommonLoader} from '~/components/commonLoader';
import {Button, Card, EmptyState, IconTile, InkCard, InkHeader, SectionHeader, T} from '~/components/ds';
import {fonts, palette} from '~/lib/theme';

/** Meeting start as a moment: date from `dateTime`, clock from `time` (HH:mm) */
const startOf = (item: any) => {
  if (item?.time) {
    const m = moment(`${moment(item?.dateTime).format('YYYY-MM-DD')} ${item.time}`, 'YYYY-MM-DD HH:mm');
    if (m.isValid()) return m;
  }
  return moment(item?.dateTime);
};

export default function UpdatesScreen() {
  const {user} = useSessionContext();
  const {data: meetings, isLoading} = getMeetings({
    id: user?._id,
  });

  // The earliest meeting that hasn't started yet gets the hero card
  const nextMeeting = useMemo(() => {
    if (!Array.isArray(meetings)) return undefined;
    const now = moment();
    return meetings
      .filter((m: any) => startOf(m).isSameOrAfter(now))
      .sort((a: any, b: any) => startOf(a).valueOf() - startOf(b).valueOf())[0];
  }, [meetings]);

  const rest = useMemo(
    () => (Array.isArray(meetings) ? meetings.filter((m: any) => m !== nextMeeting) : []),
    [meetings, nextMeeting],
  );

  const todayCount = Array.isArray(meetings)
    ? meetings.filter((m: any) => startOf(m).isSame(moment(), 'day')).length
    : 0;

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader
        title="Meetings"
        subtitle={`${moment().format('MMMM YYYY')}${size(meetings) ? ` · ${todayCount} today` : ''}`}
      />
      {isLoading ? (
        <CommonLoader />
      ) : size(meetings) ? (
        <FlatList
          showsVerticalScrollIndicator={false}
          data={rest}
          renderItem={render_Item}
          keyExtractor={(item: any, index) => String(item?._id ?? index)}
          contentContainerStyle={{padding: 16, paddingTop: 18, paddingBottom: 110, gap: 12}}
          ListHeaderComponent={
            nextMeeting ? (
              <View style={{gap: 12, marginBottom: rest.length ? 8 : 0}}>
                <SectionHeader title="Up next" />
                <NextMeetingCard item={nextMeeting} />
                {rest.length ? <SectionHeader title="Schedule" style={{marginTop: 12}} /> : null}
              </View>
            ) : null
          }
        />
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No meetings"
          subtitle="Meetings scheduled for you will show up here."
        />
      )}
    </View>
  );
}

const NextMeetingCard = ({item}: {item: any}) => {
  const start = startOf(item);
  const navigateTOZoom = () => {
    Linking.openURL(item?.url);
  };
  return (
    <InkCard>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: palette.highlight}} />
        <T variant="caption" color={palette.highlight} style={{fontFamily: fonts.bold}}>
          Starts {start.fromNow()}
        </T>
      </View>
      <T variant="heading" color="#fff" style={{marginTop: 10, lineHeight: 23}}>
        {item?.title ?? 'Meeting'}
      </T>
      <T variant="caption" color={palette.inkMuted} style={{marginTop: 4}}>
        {moment(item?.dateTime).format('DD-MMM-YYYY')} · {moment(item?.time, 'HH:mm').format('hh:mm a')}
      </T>
      <View style={{flexDirection: 'row', marginTop: 16}}>
        <Button label="Join now" icon={Video} variant="highlight" size="md" onPress={navigateTOZoom} />
      </View>
    </InkCard>
  );
};

export const render_Item = ({item}: any) => {
  const navigateTOZoom = () => {
    Linking.openURL(item?.url);
  };
  const start = startOf(item);
  const past = start.isBefore(moment());
  const timeLabel = moment(item?.time, 'HH:mm');

  return (
    <View style={{flexDirection: 'row', gap: 12, alignItems: 'flex-start'}}>
      <View style={{width: 52, paddingTop: 14, alignItems: 'flex-end'}}>
        <T variant="label" color={past ? palette.faint : palette.text} style={{fontSize: 15}}>
          {timeLabel.isValid() ? timeLabel.format('h:mm') : '--'}
        </T>
        <T variant="caption" style={{fontSize: 11}}>
          {timeLabel.isValid() ? timeLabel.format('A') : ''}
        </T>
      </View>
      <Card
        style={[
          {flex: 1, padding: 14, gap: 12},
          past ? {backgroundColor: palette.field, shadowOpacity: 0, elevation: 0} : null,
        ]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
          <IconTile icon={past ? CalendarCheck : Video} tone={past ? 'neutral' : 'info'} size={42} />
          <View style={{flex: 1, minWidth: 0}}>
            <T variant="label" numberOfLines={2} color={past ? palette.body : palette.text}>
              {item?.title ?? 'Meeting'}
            </T>
            <T variant="caption" style={{marginTop: 2}}>
              {moment(item?.dateTime).format('DD-MMM-YYYY')} {timeLabel.format('hh:mm a')}
            </T>
          </View>
        </View>
        <Button
          label="Join now"
          icon={Video}
          variant={past ? 'outline' : 'soft'}
          size="sm"
          onPress={navigateTOZoom}
        />
      </Card>
    </View>
  );
};
