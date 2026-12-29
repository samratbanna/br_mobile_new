import React, {createContext, useContext, useState} from 'react';
import {Text, View} from 'react-native';
import {Image} from 'expo-image';
import {Check} from 'lucide-react-native';
import {Press} from '~/components/ds';
import {useOpenResource} from '~/components/training/ResourceList';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  DownloadIcon,
  TrainingIcon,
  lessonIcon,
  resourceIcon,
} from '~/components/training/icons';
import {DARK, ROW_TONES, RowTone, TS, flex, rowDuration} from '~/components/training/theme';
import {VIEWABLE_RESOURCE_TYPES, canShareResource, downloadTrainingResource, groupResources} from '~/lib/training';

/**
 * List rows of the training pages, as on the web (`course/rows.tsx`,
 * `course/ResourceList.tsx`): dark on the training page, light on the session
 * page. Sizes are the same on both.
 */
const Tone = createContext<RowTone>(ROW_TONES.dark);

/** Header of a phase / resource group. Tap opens and closes it. */
export const Collapsible = ({
  title,
  subtitle,
  compact,
  children,
}: {
  title: string;
  subtitle?: string | null;
  /** resource groups: a little lower than phases */
  compact?: boolean;
  children: React.ReactNode;
}) => {
  const tone = useContext(Tone);
  const [open, setOpen] = useState(true);
  const Chevron = open ? ChevronUpIcon : ChevronDownIcon;
  return (
    <View>
      <Press
        accessibilityRole="button"
        accessibilityState={{expanded: open}}
        onPress={() => setOpen(o => !o)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: tone.divider,
        }}>
        <View style={{flex: 1, minWidth: 0}}>
          <Text
            style={{
              fontFamily: flex.semibold,
              fontSize: 14,
              lineHeight: compact ? 24 : 18,
              letterSpacing: 0.2,
              color: tone.heading,
              marginBottom: compact ? 0 : 4,
            }}>
            {title}
          </Text>
          {subtitle ? <Text style={[TS.title9, {color: tone.muted}]}>{subtitle}</Text> : null}
        </View>
        <View style={{marginLeft: 24}}>
          <Chevron size={24} color={tone.icon} />
        </View>
      </Press>
      {open ? children : null}
    </View>
  );
};

/** Picture of a row; the type's icon when there is none (or it does not load) */
export const Thumb = ({
  uri,
  icon: Icon,
  width,
  ratio,
}: {
  uri?: string;
  icon: TrainingIcon;
  width: number;
  ratio: number;
}) => {
  const tone = useContext(Tone);
  const [failed, setFailed] = useState(false);
  return (
    <View
      style={{
        width,
        height: width / ratio,
        borderRadius: 8,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone.thumbBg,
      }}>
      <Icon size={28} color={tone.placeholder} />
      {uri && !failed ? (
        <Image
          source={{uri}}
          onError={() => setFailed(true)}
          style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0}}
          contentFit="cover"
        />
      ) : null}
    </View>
  );
};

const RowShell = ({onPress, label, children}: {onPress?: () => void; label: string; children: React.ReactNode}) => {
  const tone = useContext(Tone);
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 24,
        paddingHorizontal: 16,
        backgroundColor: pressed ? tone.pressed : 'transparent',
      })}>
      {children}
    </Press>
  );
};

const RowTitle = ({children}: {children: React.ReactNode}) => {
  const tone = useContext(Tone);
  return <Text style={[TS.title8, {color: tone.strong}]}>{children}</Text>;
};

/** One session on the training page */
const SessionRow = ({lesson, label, onOpen}: {lesson: any; label?: string; onOpen: (lesson: any) => void}) => {
  const done = !!lesson.progress?.isCompleted;
  const watched = Math.min(100, Number(lesson.progress?.coveragePct) || 0);
  const watchedFully = lesson.progress?.watchState === 'FULL';
  const meta = [
    rowDuration(lesson.durationSec),
    watched > 0 ? (watchedFully ? 'Watched' : `${watched}% watched`) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <RowShell
      onPress={() => onOpen(lesson)}
      label={[label, lesson.title, done ? 'completed' : watched > 0 ? `${watched}% watched` : ''].filter(Boolean).join(', ')}>
      <Thumb uri={lesson.thumbnail} icon={lessonIcon(lesson.type)} width={112} ratio={16 / 9} />
      <View style={{flex: 1, minWidth: 0, paddingHorizontal: 16}}>
        {/* as wide as its text, so the bar below is too (as on the web) */}
        <View style={{alignSelf: 'flex-start', maxWidth: '100%'}}>
          <Text style={[TS.caption, {color: DARK.muted, textTransform: 'uppercase'}]}>{label}</Text>
          <View style={{marginTop: 4}}>
            <RowTitle>{lesson.title}</RowTitle>
          </View>
          {meta ? <Text style={[TS.caption, {color: DARK.muted, marginTop: 4}]}>{meta}</Text> : null}
          {watched > 0 ? (
            <View
              style={{
                marginTop: 8,
                height: 3,
                maxWidth: 240,
                borderRadius: 3,
                overflow: 'hidden',
                backgroundColor: 'rgba(151,156,165,0.25)',
              }}>
              <View
                style={{
                  height: 3,
                  width: `${watched}%`,
                  borderRadius: 3,
                  backgroundColor: watchedFully ? DARK.check : DARK.accent,
                }}
              />
            </View>
          ) : null}
        </View>
        {/* the web keeps this space for its "Preview" badge */}
        <View style={{height: 8}} />
      </View>
      {done ? (
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: DARK.check,
          }}>
          <Check size={14} color="#000" strokeWidth={3} />
        </View>
      ) : (
        <ChevronRightIcon size={24} color={DARK.light} />
      )}
    </RowShell>
  );
};

/** All sessions: phases that open and close, then sessions without a phase */
export const TrainingSessions = ({
  data,
  numbers,
  onOpen,
}: {
  data: any;
  numbers: Map<string, string>;
  onOpen: (lesson: any) => void;
}) => {
  const row = (lesson: any) => (
    <SessionRow key={lesson._id} lesson={lesson} label={numbers.get(String(lesson._id))} onOpen={onOpen} />
  );
  return (
    <Tone.Provider value={ROW_TONES.dark}>
      {(data?.sections || []).map((section: any) => {
        const lessons: any[] = section.lessons || [];
        const done = lessons.filter(l => l.progress?.isCompleted).length;
        return (
          <Collapsible
            key={section._id}
            title={section.title}
            subtitle={section.isIntro ? null : `${done} / ${lessons.length} completed`}>
            {lessons.map(row)}
          </Collapsible>
        );
      })}
      {(data?.lessons || []).map(row)}
    </Tone.Provider>
  );
};

const ResourceRow = ({
  resource,
  onOpen,
  onDownload,
}: {
  resource: any;
  onOpen: (r: any) => void;
  onDownload: (r: any) => void;
}) => {
  const tone = useContext(Tone);
  const viewable = VIEWABLE_RESOURCE_TYPES.includes(resource.type);
  const downloadable = canShareResource(resource);
  const isVideo = resource.type === 'VIDEO';
  const duration = rowDuration(resource.durationSec);
  return (
    <RowShell
      onPress={viewable || downloadable ? () => onOpen(resource) : undefined}
      label={`${viewable ? 'Open' : 'Download'} ${resource.title}`}>
      <Thumb
        uri={resource.thumbnail}
        icon={resourceIcon(resource.type)}
        width={isVideo ? 112 : 63}
        ratio={isVideo ? 16 / 9 : 1}
      />
      <View style={{flex: 1, minWidth: 0, paddingHorizontal: 16}}>
        <RowTitle>{resource.title}</RowTitle>
        {duration ? <Text style={[TS.caption, {color: tone.muted, marginTop: 4}]}>{duration}</Text> : null}
      </View>
      {viewable && downloadable ? (
        <Press
          accessibilityRole="button"
          accessibilityLabel={`Download ${resource.title}`}
          onPress={() => onDownload(resource)}
          hitSlop={4}
          style={({pressed}) => ({
            width: 36,
            height: 36,
            marginRight: 4,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? 'rgba(0,0,0,0.06)' : 'transparent',
          })}>
          <DownloadIcon size={18} color={tone.icon} />
        </Press>
      ) : null}
      {viewable ? (
        <ChevronRightIcon size={24} color={tone.icon} />
      ) : downloadable ? (
        <View style={{marginHorizontal: 2}}>
          <DownloadIcon size={20} color={tone.icon} />
        </View>
      ) : null}
    </RowShell>
  );
};

/** Files of a training / session. `grouped` = with a header for each group. */
export const TrainingResources = ({
  resources,
  grouped = true,
  tone = 'dark',
  onUse,
}: {
  resources: any[];
  grouped?: boolean;
  tone?: 'dark' | 'light';
  /** Before a file opens or downloads (a window over the page closes itself first) */
  onUse?: () => void;
}) => {
  const open = useOpenResource();
  const rows = (items: any[]) =>
    items.map(r => (
      <ResourceRow
        key={r._id}
        resource={r}
        onOpen={resource => {
          onUse?.();
          open(resource);
        }}
        onDownload={resource => {
          onUse?.();
          downloadTrainingResource(resource);
        }}
      />
    ));
  return (
    <Tone.Provider value={ROW_TONES[tone]}>
      {grouped
        ? groupResources(resources).map(g => (
            <Collapsible key={g.title} title={g.title} compact>
              {rows(g.items)}
            </Collapsible>
          ))
        : rows(resources || [])}
    </Tone.Provider>
  );
};
