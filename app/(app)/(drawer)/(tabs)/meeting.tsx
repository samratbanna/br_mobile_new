import React, {useCallback, useState} from 'react';
import {FlatList, Linking, View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import moment from 'moment';
import {size} from 'lodash';
import {CalendarDays, Video} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {getMeetings} from '~/services';
import {CommonLoader} from '~/components/commonLoader';
import {Button, Card, EmptyState, IconTile, InkCard, InkHeader, SectionHeader, Segmented, T} from '~/components/ds';
import {fonts, palette, tones} from '~/lib/theme';

/** Meeting start as a moment: date from `dateTime`, clock from `time` (HH:mm) */
const startOf = (item: any) => {
  if (item?.time) {
    const m = moment(`${moment(item?.dateTime).format('YYYY-MM-DD')} ${item.time}`, 'YYYY-MM-DD HH:mm');
    if (m.isValid()) return m;
  }
  return moment(item?.dateTime);
};

/** Same rule as the backend: 60 minutes if no length is saved, plus 15 in case it runs late */
const DEFAULT_DURATION_MIN = 60;
const EXTRA_MIN = 15;
/** "Join now" shows from this many minutes before the start */
const JOIN_EARLY_MIN = 15;
/** Dark cards at the top of the list, the other meetings go under "Schedule" */
const TOP_CARDS = 2;

/** The meeting is live from its start until this moment, then it leaves the list */
const endOf = (item: any) =>
  startOf(item).add((item?.durationMin || DEFAULT_DURATION_MIN) + EXTRA_MIN, 'minutes');

const canJoin = (item: any, now: moment.Moment) =>
  !startOf(item).subtract(JOIN_EARLY_MIN, 'minutes').isAfter(now);

type MeetingTab = 'today' | 'upcoming';

export default function UpdatesScreen() {
  const {user} = useSessionContext();
  const [tab, setTab] = useState<MeetingTab>('today');
  const {data: meetings, isLoading, refetch} = getMeetings({
    id: user?._id,
  });

  // Opening the tab starts on Today with a fresh list, so a live or new meeting is not missed.
  // The time is checked every 30 seconds, so meetings go live and leave on time.
  const [now, setNow] = useState(() => moment());
  useFocusEffect(
    useCallback(() => {
      setTab('today');
      setNow(moment());
      refetch();
      const timer = setInterval(() => setNow(moment()), 30 * 1000);
      return () => clearInterval(timer);
    }, [refetch]),
  );

  // Finished meetings are left out. So is a meeting without a date, moment() would read it as today
  const sorted: any[] = Array.isArray(meetings)
    ? meetings
        .filter((m: any) => m?.dateTime && endOf(m).isAfter(now))
        .sort((x: any, y: any) => startOf(x).valueOf() - startOf(y).valueOf())
    : [];
  const today = sorted.filter(m => !startOf(m).isAfter(now, 'day'));
  const upcoming = sorted.filter(m => startOf(m).isAfter(now, 'day'));

  // Today's meetings come first. With none today, upcoming shows and the filter is hidden.
  const activeTab: MeetingTab = today.length ? tab : 'upcoming';
  const visible = activeTab === 'today' ? today : upcoming;

  // The list is in start order, so running meetings take the top cards before the next ones
  const cards = visible.slice(0, TOP_CARDS);
  const live = cards.filter(m => !startOf(m).isAfter(now));
  const next = cards.filter(m => startOf(m).isAfter(now));
  const rest = visible.slice(TOP_CARDS);

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader
        title="Meetings"
        subtitle={`${moment().format('MMMM YYYY')}${size(meetings) ? ` · ${today.length} today` : ''}`}
      />
      {today.length ? (
        <View style={{paddingHorizontal: 16, paddingTop: 16}}>
          <Segmented<MeetingTab>
            options={[
              {label: 'Today', value: 'today'},
              {label: 'Upcoming', value: 'upcoming'},
            ]}
            value={activeTab}
            onChange={setTab}
          />
        </View>
      ) : null}
      {isLoading ? (
        <CommonLoader />
      ) : visible.length ? (
        <FlatList
          showsVerticalScrollIndicator={false}
          data={rest}
          renderItem={({item}) => <MeetingItem item={item} now={now} />}
          keyExtractor={(item: any, index) => String(item?._id ?? index)}
          contentContainerStyle={{padding: 16, paddingTop: 18, paddingBottom: 110, gap: 12}}
          ListHeaderComponent={
            <View style={{gap: 12, marginBottom: rest.length ? 8 : 0}}>
              {live.length ? <SectionHeader title="Live now" /> : null}
              {live.map((m, i) => (
                <HeroMeetingCard key={String(m?._id ?? i)} item={m} now={now} live />
              ))}
              {next.length ? (
                <SectionHeader title="Up next" style={live.length ? {marginTop: 12} : undefined} />
              ) : null}
              {next.map((m, i) => (
                <HeroMeetingCard key={String(m?._id ?? i)} item={m} now={now} />
              ))}
              {rest.length ? <SectionHeader title="Schedule" style={{marginTop: 12}} /> : null}
            </View>
          }
        />
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming meetings"
          subtitle="Meetings scheduled for you will show up here."
        />
      )}
    </View>
  );
}

const HeroMeetingCard = ({item, now, live}: {item: any; now: moment.Moment; live?: boolean}) => {
  const start = startOf(item);
  const accent = live ? tones.danger.solid : palette.highlight;
  const navigateTOZoom = () => {
    Linking.openURL(item?.url);
  };
  return (
    <InkCard>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: accent}} />
        <T variant="caption" color={accent} style={{fontFamily: fonts.bold}}>
          {live ? `Live · Started ${start.from(now)}` : `Starts ${start.from(now)}`}
        </T>
      </View>
      <T variant="heading" color="#fff" style={{marginTop: 10, lineHeight: 23}}>
        {item?.title ?? 'Meeting'}
      </T>
      <T variant="caption" color={palette.inkMuted} style={{marginTop: 4}}>
        {moment(item?.dateTime).format('DD-MMM-YYYY')} · {moment(item?.time, 'HH:mm').format('hh:mm a')}
      </T>
      {canJoin(item, now) ? (
        <View style={{flexDirection: 'row', marginTop: 16}}>
          <Button label="Join now" icon={Video} variant="highlight" size="md" onPress={navigateTOZoom} />
        </View>
      ) : null}
    </InkCard>
  );
};

const MeetingItem = ({item, now}: {item: any; now: moment.Moment}) => {
  const navigateTOZoom = () => {
    Linking.openURL(item?.url);
  };
  const timeLabel = moment(item?.time, 'HH:mm');

  return (
    <View style={{flexDirection: 'row', gap: 12, alignItems: 'flex-start'}}>
      <View style={{width: 52, paddingTop: 14, alignItems: 'flex-end'}}>
        <T variant="label" style={{fontSize: 15}}>
          {timeLabel.isValid() ? timeLabel.format('h:mm') : '--'}
        </T>
        <T variant="caption" style={{fontSize: 11}}>
          {timeLabel.isValid() ? timeLabel.format('A') : ''}
        </T>
      </View>
      <Card style={{flex: 1, padding: 14, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
          <IconTile icon={Video} tone="info" size={42} />
          <View style={{flex: 1, minWidth: 0}}>
            <T variant="label" numberOfLines={2}>
              {item?.title ?? 'Meeting'}
            </T>
            <T variant="caption" style={{marginTop: 2}}>
              {moment(item?.dateTime).format('DD-MMM-YYYY')} {timeLabel.format('hh:mm a')}
            </T>
          </View>
        </View>
        {canJoin(item, now) ? (
          <Button label="Join now" icon={Video} variant="soft" size="sm" onPress={navigateTOZoom} />
        ) : null}
      </Card>
    </View>
  );
};
