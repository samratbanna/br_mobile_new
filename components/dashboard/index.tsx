import {filter, find, sum, sumBy} from 'lodash';
import React, {useCallback, useMemo, useState} from 'react';
import {View} from 'react-native';
import {useFocusEffect, useRouter} from 'expo-router';
import {CalendarDays, ClipboardCheck, GraduationCap} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {getDashboardData, getTeamDashboardData} from '~/services';
import {useTaskVisibility} from '~/hooks/useTaskVisibility';
import {LeadStatus} from '~/lib/constants';
import {formatINR, palette, tones} from '~/lib/theme';
import {Press, Card, Donut, IconTile, LegendRow, Pill, Segmented, SectionHeader, Stat, T} from '~/components/ds';
import {Pressable} from 'react-native';

export type Period = 'today' | 'total';

/** Dashboard API ka data → screen pe dikhne wale numbers. Ginti Leads ke tabs jaisi. */
export function useDashboardStats() {
  const {user} = useSessionContext();
  const {data: dashboardData, isLoading, refetch} = getDashboardData({staffId: user?._id});
  const {
    data: teamDashBoardData,
    isLoading: teamLoading,
    refetch: refetchTeam,
  } = getTeamDashboardData({staffId: user?._id});

  // Tab band nahi hota, isliye Home pe wapas aane par ginti khud nayi nahi aati thi
  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchTeam();
    }, [refetch, refetchTeam]),
  );

  const stats = useMemo(() => {
    const d = dashboardData || {};
    const sumLeads = (list: any) => sumBy(list, (l: {leadCount: any}) => l.leadCount) ?? 0;
    const converted = (list: any) => find(list, (l: {_id: boolean}) => l._id === true)?.leadCount ?? 0;
    const amount = (list: any, type: 'CREDIT' | 'DEBIT') =>
      find(list, (l: {_id: string}) => l._id === type)?.totalEarn ?? 0;
    return {
      today: {
        leads: sumLeads(d.todayLead) || 0,
        // aaj convert hui (lead pehle ki ho to bhi); purane backend pe aaj bani + converted
        converted: d.todayConverted ?? converted(d.todayLead),
        earned: amount(d.todayTotalAmount, 'CREDIT'),
        paid: amount(d.todayTotalAmount, 'DEBIT'),
      },
      total: {
        leads: sumLeads(d.totalLead) || 0,
        converted: converted(d.totalLead),
        earned: amount(d.totalAmount, 'CREDIT'),
        paid: amount(d.totalAmount, 'DEBIT'),
      },
    };
  }, [dashboardData]);

  const team = useMemo(() => {
    const t = teamDashBoardData || [];
    const count = (statuses: string[]) =>
      sumBy(
        filter(t, (x: any) => statuses.includes(x?.status)),
        (x: any) => x.count,
      ) || 0;
    const total = sumBy(t, (x: any) => x.count) || 0;
    // Status wahi jo Leads ke Bucket / Follow-Up / Conversion tab me aate hain
    const groups = {
      bucket: count([LeadStatus.PENDING, LeadStatus.RINGING]),
      followup: count([LeadStatus.FOLLOWUP, LeadStatus.IN_PROCESS]),
      meeting: count([LeadStatus.MEETING_SCHEDULED, LeadStatus.DEMO_SCHEDULED, LeadStatus.DEMO_DONE]),
      rejected: count([
        LeadStatus.WRONG_NUMBER,
        LeadStatus.REJECTED,
        LeadStatus.DUPLICATE,
        LeadStatus.NOT_INTERESTED,
        LeadStatus.NON_CONTACTABLE,
      ]),
      converted: count([LeadStatus.CONVERTED]),
    };
    // baaki status (jaise Registered) — taaki rows ka jod total ke barabar rahe
    return {total, ...groups, other: total - sum(Object.values(groups))};
  }, [teamDashBoardData]);

  return {stats, team, isLoading: isLoading || teamLoading};
}

// Aaj purani leads convert ho to converted > aaj ki leads — tab % ka matlab nahi
const pct = (part: number, whole: number) =>
  part > whole ? '—' : whole > 0 ? `${Math.round((part / whole) * 100)}%` : '0%';

/** Hero numbers shown inside the dark header */
export function DashboardHero({
  period,
  onPeriod,
  stats,
}: {
  period: Period;
  onPeriod: (p: Period) => void;
  stats: ReturnType<typeof useDashboardStats>['stats'];
}) {
  const s = stats[period];
  return (
    <View style={{marginTop: 22}}>
      <Segmented
        tone="dark"
        value={period}
        onChange={onPeriod}
        options={[
          {label: 'Today', value: 'today'},
          {label: 'All time', value: 'total'},
        ]}
      />
      <T variant="caption" color={palette.inkMuted} style={{marginTop: 22, fontSize: 13}}>
        Commission earned · {period === 'today' ? 'today' : 'all time'}
      </T>
      <T variant="display" color="#fff" style={{marginTop: 4}} numberOfLines={1} adjustsFontSizeToFit>
        {formatINR(s.earned)}
      </T>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8}}>
        <View style={{backgroundColor: palette.inkSoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5}}>
          <T variant="caption" color={palette.inkMuted}>
            Paid out <T variant="caption" color="#fff">{formatINR(s.paid)}</T>
          </T>
        </View>
      </View>
    </View>
  );
}

/** White card overlapping the header: leads / converted / conversion */
export function DashboardStatsCard({stats, period}: {stats: ReturnType<typeof useDashboardStats>['stats']; period: Period}) {
  const s = stats[period];
  return (
    <Card style={{flexDirection: 'row', paddingVertical: 18, paddingHorizontal: 8}}>
      <Stat value={s.leads} label="Leads" />
      <View style={{width: 1, backgroundColor: palette.line}} />
      <Stat value={s.converted} label="Converted" color={palette.primaryText} />
      <View style={{width: 1, backgroundColor: palette.line}} />
      <Stat value={pct(s.converted, s.leads)} label="Conversion" />
    </Card>
  );
}

/** Leads yahan nahi — wo sirf Leads tab me. Tasks tabhi jab koi task ho */
export function QuickActions() {
  const router = useRouter();
  const {showTasks, refresh} = useTaskVisibility();

  // Home pe aate hi count naya — naya task mile to tab bhi dikhne lage
  useFocusEffect(refresh);

  const items = [
    ...(showTasks
      ? [{label: 'Tasks', icon: ClipboardCheck, tone: 'info' as const, go: () => router.navigate('/(app)/(drawer)/(tabs)/task')}]
      : []),
    {label: 'Meetings', icon: CalendarDays, tone: 'warn' as const, go: () => router.navigate('/(app)/(drawer)/(tabs)/meeting')},
    {label: 'Learn', icon: GraduationCap, tone: 'pink' as const, go: () => router.navigate('/(app)/(drawer)/(tabs)/videos')},
  ];
  return (
    <Card style={{flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 6}}>
      {items.map(i => (
        <Press
          key={i.label}
          accessibilityRole="button"
          accessibilityLabel={i.label}
          onPress={i.go}
          style={({pressed}) => ({flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 4, opacity: pressed ? 0.7 : 1})}>
          <IconTile icon={i.icon} tone={i.tone} size={52} />
          <T variant="caption" color={palette.body} numberOfLines={1}>
            {i.label}
          </T>
        </Press>
      ))}
    </Card>
  );
}

export function TeamPipelineCard({team, onSeeAll}: {team: ReturnType<typeof useDashboardStats>['team']; onSeeAll?: () => void}) {
  const rows = [
    {label: 'In bucket', value: team.bucket, color: tones.neutral.solid},
    {label: 'Follow-up', value: team.followup, color: tones.info.solid},
    {label: 'Meeting / demo', value: team.meeting, color: tones.warn.solid},
    {label: 'Rejected', value: team.rejected, color: tones.danger.solid},
    {label: 'Converted', value: team.converted, color: palette.primary},
    ...(team.other > 0 ? [{label: 'Other', value: team.other, color: palette.faint}] : []),
  ];
  return (
    <Card>
      <SectionHeader title="Team pipeline" action={onSeeAll ? 'See all' : undefined} onAction={onSeeAll} />
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 16}}>
        <Donut segments={rows} centerValue={team.total} centerLabel="total leads" />
        <View style={{flex: 1, gap: 11}}>
          {rows.map(r => (
            <LegendRow key={r.label} {...r} />
          ))}
        </View>
      </View>
      {team.total === 0 ? (
        <Pill label="No team leads yet" style={{marginTop: 14}} />
      ) : null}
    </Card>
  );
}

/** Kept for any old import: the full dashboard body below the header */
export const Dashboard = () => {
  const [period, setPeriod] = useState<Period>('total');
  const {stats, team} = useDashboardStats();
  return (
    <View style={{gap: 20}}>
      <DashboardStatsCard stats={stats} period={period} />
      <TeamPipelineCard team={team} />
    </View>
  );
};
