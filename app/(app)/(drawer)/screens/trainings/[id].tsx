import React, {useMemo, useState} from 'react';
import {ActivityIndicator, RefreshControl, ScrollView, Text, View, useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import {useIsFocused, useLocalSearchParams, useRouter} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {BookOpen, Clock} from 'lucide-react-native';
import {Press} from '~/components/ds';
import {HtmlBlock} from '~/components/training/HtmlBlock';
import {ArrowBackIcon} from '~/components/training/icons';
import {TrainingResources, TrainingSessions} from '~/components/training/rows';
import {DARK, TS, durationWords, flex, statDuration} from '~/components/training/theme';
import {useRootBackground} from '~/hooks/useRootBackground';
import {showInfoToast} from '~/lib/Toast';
import {flattenSessions, sessionNumbers} from '~/lib/training';
import {useTrainingCurriculum, useTrainingResources} from '~/services/training.service';
import NetworkStatusBanner from '../networkStatus';

const HEADER_H = 56;

type TabKey = 'overview' | 'sessions' | 'resources';

/**
 * A training, as on the web (the course page, `CourseDetailView.tsx`): black
 * page, picture, big title, Start / Continue, then Overview, Sessions and
 * Resources.
 */
export default function TrainingDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const {width} = useWindowDimensions();
  const {id} = useLocalSearchParams<{id: string}>();
  const {data, isLoading, refetch, isError} = useTrainingCurriculum(id);
  const {data: resources, refetch: refetchResources} = useTrainingResources(id);
  const [tab, setTab] = useState<TabKey>('overview');
  const [atTop, setAtTop] = useState(true);
  const [pulling, setPulling] = useState(false);
  useRootBackground(DARK.bg);

  const sessions = useMemo(() => flattenSessions(data), [data]);
  const numbers = useMemo(() => sessionNumbers(data?.sections, data?.lessons), [data]);
  const training = data?.course || {};
  const done = sessions.filter(l => l.progress?.isCompleted).length;
  const next = sessions.find(l => !l.progress?.isCompleted) || sessions[0];
  const startLabel =
    sessions.length && done === sessions.length ? 'Watch again' : done ? 'Continue training' : 'Start training';

  const openSession = (lesson: any) =>
    router.push({
      pathname: '/screens/trainings/session',
      params: {trainingId: id, lessonId: lesson._id, from: 'training'},
    });

  const onPull = async () => {
    setPulling(true);
    await Promise.all([refetch(), refetchResources()]).catch(() => {});
    setPulling(false);
  };

  const tabs: {key: TabKey; label: string}[] = [
    {key: 'overview', label: 'Overview'},
    {key: 'sessions', label: 'Sessions'},
    ...(resources?.length ? [{key: 'resources' as const, label: 'Resources'}] : []),
  ];
  const active = tabs.some(t => t.key === tab) ? tab : 'overview';

  return (
    <View style={{flex: 1, backgroundColor: DARK.bg}}>
      {focused ? <StatusBar style="light" /> : null}
      {isLoading ? (
        <ActivityIndicator color="#fff" size="large" style={{marginTop: insets.top + HEADER_H + 80}} />
      ) : isError && !data ? (
        <View style={{alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingTop: insets.top + HEADER_H + 80}}>
          <Text style={{fontFamily: flex.semibold, fontSize: 19, lineHeight: 24, color: DARK.text}}>
            Training not available
          </Text>
          <Text style={[TS.body, {color: DARK.muted, textAlign: 'center'}]}>Please try again in a little while.</Text>
          <WhiteButton label="Try again" onPress={() => refetch()} style={{marginTop: 12, minWidth: 160}} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={e => setAtTop(e.nativeEvent.contentOffset.y <= 8)}
          contentContainerStyle={{paddingTop: insets.top, paddingBottom: 64}}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={onPull}
              tintColor="#fff"
              progressViewOffset={insets.top + HEADER_H}
            />
          }>
          <Hero uri={training.coverImage} width={width} />

          <View style={{padding: 20}}>
            <Title title={training.title} image={training.titleImage} width={width - 40} />

            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              <Meta icon={BookOpen} text={`${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`} />
              {training.totalDurationSec > 0 ? (
                <Meta icon={Clock} text={durationWords(training.totalDurationSec)} />
              ) : null}
            </View>

            <WhiteButton
              label={startLabel}
              onPress={() => (next ? openSession(next) : showInfoToast('Sessions are on their way'))}
              style={{marginTop: 20}}
            />

            {training.shortDescription ? (
              <Text style={[TS.body, {marginTop: 20, color: DARK.muted}]}>{training.shortDescription}</Text>
            ) : null}
          </View>

          <ScrollView
            horizontal
            accessibilityRole="tablist"
            showsHorizontalScrollIndicator={false}
            style={{flexGrow: 0, borderBottomWidth: 1, borderBottomColor: DARK.hover}}
            contentContainerStyle={{paddingHorizontal: 24}}>
            {tabs.map(t => (
              <Press
                key={t.key}
                accessibilityRole="tab"
                accessibilityState={{selected: t.key === active}}
                onPress={() => setTab(t.key)}
                style={{paddingVertical: 12, marginRight: 48, opacity: t.key === active ? 1 : 0.6}}>
                <Text style={[TS.title8, {color: '#fff'}]}>{t.label}</Text>
                {t.key === active ? (
                  <View
                    style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, backgroundColor: DARK.accent}}
                  />
                ) : null}
              </Press>
            ))}
          </ScrollView>

          {active === 'overview' ? (
            <Overview training={training} count={sessions.length} />
          ) : (
            <View style={{paddingTop: 32}}>
              {active === 'resources' ? (
                <TrainingResources resources={resources || []} />
              ) : sessions.length ? (
                <TrainingSessions data={data} numbers={numbers} onOpen={openSession} />
              ) : (
                <Text style={[TS.body, {color: DARK.muted, paddingHorizontal: 16}]}>Sessions are on their way.</Text>
              )}
            </View>
          )}
        </ScrollView>
      )}

      {/* over the picture: clear at the top, black when scrolled */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          paddingTop: insets.top,
          backgroundColor: atTop ? 'transparent' : '#000',
        }}>
        <View style={{height: HEADER_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16}}>
          <View style={{flex: 1, flexDirection: 'row'}}>
            <Press accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} onPress={() => router.back()}>
              <ArrowBackIcon size={24} color="#fff" />
            </Press>
          </View>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              textAlign: 'center',
              fontFamily: flex.semibold,
              fontSize: 12,
              lineHeight: 15,
              letterSpacing: 0.2,
              color: '#fff',
            }}>
            {training.title}
          </Text>
          <View style={{flex: 1}} />
        </View>
      </View>
      <NetworkStatusBanner top={HEADER_H} />
    </View>
  );
}

/** Wide picture under the header; without one the title starts below the header */
const Hero = ({uri, width}: {uri?: string; width: number}) => {
  if (!uri) return <View style={{height: HEADER_H}} />;
  return (
    <View
      style={{
        width,
        height: (width * 9) / 16,
        overflow: 'hidden',
        backgroundColor: '#000',
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
      }}>
      <Image source={{uri}} style={{width: '100%', height: '100%'}} contentFit="cover" />
    </View>
  );
};

/** The title as a picture when the admin uploaded one, else big condensed letters */
const Title = ({title, image, width}: {title?: string; image?: string; width: number}) => {
  const [failed, setFailed] = useState(false);
  if (image && !failed)
    return (
      <Image
        source={{uri: image}}
        accessibilityLabel={title}
        onError={() => setFailed(true)}
        style={{width, height: 81, marginBottom: 10}}
        contentFit="contain"
        contentPosition="left"
      />
    );
  return (
    <Text
      accessibilityRole="header"
      style={{
        marginBottom: 10,
        fontFamily: flex.condensed,
        fontSize: 48,
        lineHeight: 56,
        textTransform: 'uppercase',
        color: '#fff',
      }}>
      {title}
    </Text>
  );
};

/** This line has the phone's own font on the web too */
const Meta = ({icon: Icon, text}: {icon: typeof Clock; text: string}) => (
  <View style={{flexDirection: 'row', alignItems: 'center'}}>
    <Icon size={16} color={DARK.meta} strokeWidth={2} />
    <Text style={{marginLeft: 8, fontSize: 14, lineHeight: 20, color: DARK.meta}}>{text}</Text>
  </View>
);

const WhiteButton = ({label, onPress, style}: {label: string; onPress: () => void; style?: object}) => (
  <Press
    accessibilityRole="button"
    onPress={onPress}
    style={({pressed}) => ({
      height: 44,
      paddingHorizontal: 24,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: pressed ? DARK.pillBorder : '#fff',
      ...style,
    })}>
    <Text style={[TS.title7, {color: '#000'}]}>{label}</Text>
  </Press>
);

const Row = ({label, children}: {label: string; children: React.ReactNode}) => (
  <View style={{gap: 16}}>
    <Text style={[TS.title7, {color: DARK.text}]}>{label}</Text>
    {children}
  </View>
);

const Stat = ({icon: Icon, text}: {icon: typeof Clock; text: string}) => (
  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
    <Icon size={16} color={DARK.text} strokeWidth={2} />
    <Text style={[TS.title8, {color: DARK.text}]}>{text}</Text>
  </View>
);

const Overview = ({training, count}: {training: any; count: number}) => (
  <View style={{gap: 32, paddingHorizontal: 16, paddingTop: 16}}>
    {training.shortDescription ? (
      <Row label="Description">
        <Text style={[TS.body, {color: DARK.text}]}>{training.shortDescription}</Text>
      </Row>
    ) : null}
    <Row label="Stats">
      <Stat icon={BookOpen} text={`${count} ${count === 1 ? 'Session' : 'Sessions'}`} />
      {statDuration(training.totalDurationSec) ? (
        <Stat icon={Clock} text={statDuration(training.totalDurationSec)} />
      ) : null}
    </Row>
    {training.growthGoals?.length ? (
      <Row label="Growth goals">
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          {training.growthGoals.map((goal: string) => (
            <View
              key={goal}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderWidth: 1,
                borderColor: DARK.pillBorder,
                borderRadius: 12,
              }}>
              <Text style={[TS.title9, {color: DARK.text}]}>{goal}</Text>
            </View>
          ))}
        </View>
      </Row>
    ) : null}
    {training.descriptionHtml ? (
      <Row label="About this training">
        <HtmlBlock html={training.descriptionHtml} tone="dark" />
      </Row>
    ) : null}
  </View>
);
