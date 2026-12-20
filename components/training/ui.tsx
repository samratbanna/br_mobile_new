import React from 'react';
import {Dimensions, Modal, Pressable, ScrollView, Text, View} from 'react-native';
import {Image} from 'expo-image';
import {Check, CheckCircle2, ChevronRight, GraduationCap, LucideIcon, PlayCircle, X} from 'lucide-react-native';
import {Button, IconButton, T as DsT} from '~/components/ds';
import {avatarTone, fonts, palette, radius, shadows, tones} from '~/lib/theme';

/**
 * Trainings ke chhote UI tukde — redesign design system (palette / ds) pe:
 * thumbnail tile, progress bar, session row ke states, sheet, complete modal.
 */

/** Purane naam rakhe (doosri files import karti hain) — ab palette se */
export const T = {
  ink: palette.text,
  ink2: palette.body,
  ink3: palette.muted,
  ink4: palette.faint,
  line: palette.line,
  panel: palette.field,
  band: palette.canvas,
  done: tones.success.solid,
  okText: tones.success.fg,
  okBg: tones.success.bg,
};

/** "12 mins" — web ka minsLabel */
export const minsLabel = (sec?: number) => {
  const m = Math.round(Number(sec || 0) / 60);
  return m ? `${m} ${m === 1 ? 'min' : 'mins'}` : '';
};

/** Thumbnail, na ho to brand ke halke rang pe title */
export const TrainingThumb = ({
  uri,
  title,
  width,
  height,
  radius: r = 16,
  titleSize = 16,
}: {
  uri?: string;
  title?: string;
  width: number;
  height: number;
  radius?: number;
  titleSize?: number;
}) => {
  if (uri)
    return (
      <Image
        source={{uri}}
        style={{width, height, borderRadius: r, backgroundColor: palette.field}}
        contentFit="cover"
      />
    );
  const tone = avatarTone(title);
  return (
    <View
      style={{
        width,
        height,
        borderRadius: r,
        padding: Math.min(16, width / 10),
        overflow: 'hidden',
        backgroundColor: tone.bg,
        justifyContent: 'flex-end',
      }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -width * 0.15,
          top: -width * 0.15,
          width: width * 0.6,
          height: width * 0.6,
          borderRadius: width * 0.3,
          backgroundColor: tone.solid,
          opacity: 0.18,
        }}
      />
      <Text
        numberOfLines={3}
        style={{color: tone.fg, fontFamily: fonts.extrabold, fontSize: titleSize, lineHeight: titleSize * 1.25}}>
        {title || ''}
      </Text>
    </View>
  );
};

/**
 * Chhota square tile (course card / continue card) — thumbnail ho to wo,
 * warna title se nikla halka rang + icon.
 */
export const CourseTile = ({
  uri,
  title,
  size = 76,
  icon: Icon = GraduationCap,
  play,
}: {
  uri?: string;
  title?: string;
  size?: number;
  icon?: LucideIcon;
  /** beech me gol play button */
  play?: boolean;
}) => {
  const tone = avatarTone(title);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        overflow: 'hidden',
        backgroundColor: tone.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {uri ? (
        <Image source={{uri}} style={{position: 'absolute', width: size, height: size}} contentFit="cover" />
      ) : (
        <>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -size * 0.2,
              bottom: -size * 0.2,
              width: size * 0.65,
              height: size * 0.65,
              borderRadius: size * 0.33,
              backgroundColor: tone.solid,
              opacity: 0.22,
            }}
          />
          {play ? null : <Icon size={size * 0.38} color={tone.fg} strokeWidth={1.9} />}
        </>
      )}
      {play ? (
        <View
          style={{
            width: size * 0.46,
            height: size * 0.46,
            borderRadius: size * 0.23,
            backgroundColor: palette.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <PlayCircle size={size * 0.26} color="#fff" strokeWidth={2} />
        </View>
      ) : null}
    </View>
  );
};

/** 6px gol progress bar (flex-1, row me lagta hai) */
export const ProgressBar = ({percent, done, color}: {percent: number; done?: boolean; color?: string}) => (
  <View style={{flex: 1, height: 6, borderRadius: 6, backgroundColor: palette.line, overflow: 'hidden'}}>
    <View
      style={{
        width: `${Math.max(0, Math.min(100, percent || 0))}%`,
        height: 6,
        borderRadius: 6,
        backgroundColor: color || (done ? tones.success.solid : palette.primary),
      }}
    />
  </View>
);

/** Chhota pill — "Completed" / "Not started" */
export const Tag = ({label, tone}: {label: string; tone: 'ok' | 'brand' | 'dark'}) => {
  const c =
    tone === 'ok'
      ? {bg: tones.success.bg, fg: tones.success.fg}
      : tone === 'dark'
        ? {bg: 'rgba(0,0,0,0.6)', fg: '#fff'}
        : {bg: tones.info.bg, fg: tones.info.fg};
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        borderRadius: 9,
        paddingHorizontal: 9,
        paddingVertical: 4,
        backgroundColor: c.bg,
      }}>
      {tone === 'ok' ? <CheckCircle2 size={12} color={c.fg} /> : null}
      <Text numberOfLines={1} style={{fontFamily: fonts.bold, fontSize: 11, color: c.fg}}>
        {label}
      </Text>
    </View>
  );
};

/** Phase ka heading — title upar, "x / y completed" neeche */
export const SectionHeader = ({title, done, total, showCount}: any) => (
  <View style={{paddingHorizontal: 12, paddingTop: 14, paddingBottom: 6, flexDirection: 'row', alignItems: 'baseline', gap: 8}}>
    <DsT variant="overline" style={{flex: 1}} numberOfLines={1}>
      {title}
    </DsT>
    {showCount ? (
      <DsT variant="caption" style={{fontSize: 11}}>
        {done} / {total} completed
      </DsT>
    ) : null}
  </View>
);

const badgeText = (label?: string, fallback?: number) => {
  const m = String(label || '').match(/(\d+)\s*$/);
  return m ? m[1] : fallback ? String(fallback) : '';
};

/**
 * Session row: number badge (done = hara tick, chalu = ink), title,
 * "Session 3 · 12 mins" + thumbnail. Chalu session halka brand rang.
 */
export const SessionRow = ({
  lesson,
  label,
  current,
  fallbackThumb,
  index,
  onPress,
}: {
  lesson: any;
  label?: string;
  current?: boolean;
  fallbackThumb?: string;
  index?: number;
  onPress: () => void;
}) => {
  const done = !!lesson.progress?.isCompleted;
  const thumb = lesson.thumbnail || fallbackThumb;
  const meta = [label, minsLabel(lesson.durationSec)].filter(Boolean).join('  ·  ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected: !!current}}
      accessibilityLabel={`${lesson.title}${done ? ', completed' : ''}${current ? ', current' : ''}`}
      onPress={onPress}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 10,
        minHeight: 56,
        borderRadius: 16,
        backgroundColor: current ? palette.primarySoft : 'transparent',
        opacity: pressed ? 0.75 : 1,
      })}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: done ? tones.success.solid : current ? palette.ink : palette.field,
        }}>
        {done ? (
          <Check size={15} color="#fff" strokeWidth={3} />
        ) : (
          <Text style={{fontFamily: fonts.extrabold, fontSize: 12, color: current ? palette.highlight : palette.body}}>
            {badgeText(label, index) || '•'}
          </Text>
        )}
      </View>
      <View style={{flex: 1, minWidth: 0}}>
        <Text
          numberOfLines={2}
          style={{
            fontFamily: current ? fonts.extrabold : fonts.semibold,
            fontSize: 14,
            color: done && !current ? palette.muted : palette.text,
          }}>
          {lesson.title}
        </Text>
        {meta ? (
          <Text style={{fontFamily: fonts.medium, fontSize: 12, color: palette.muted, marginTop: 2}}>{meta}</Text>
        ) : null}
      </View>
      {thumb ? (
        <View style={{width: 64, height: 36, borderRadius: 8, overflow: 'hidden', backgroundColor: palette.field}}>
          <Image source={{uri: thumb}} style={{width: 64, height: 36}} contentFit="cover" />
        </View>
      ) : null}
      {current ? (
        <Text style={{fontFamily: fonts.extrabold, fontSize: 12, color: palette.primaryText}}>Now</Text>
      ) : done ? null : (
        <ChevronRight size={18} color={palette.faint} strokeWidth={2} />
      )}
    </Pressable>
  );
};

/** Poori curriculum — phases + bina phase wale sessions (white card ke andar) */
export const SessionList = ({
  data,
  numbers,
  currentId,
  onOpen,
  flat,
}: {
  data: any;
  numbers: Map<string, string>;
  currentId?: string;
  onOpen: (lesson: any) => void;
  /** card ke bina (sheet ke andar) */
  flat?: boolean;
}) => {
  const fallback = data?.course?.thumbnail;
  let n = 0;
  const row = (l: any) => (
    <SessionRow
      key={l._id}
      lesson={l}
      index={++n}
      label={numbers.get(String(l._id))}
      current={!!currentId && String(l._id) === String(currentId)}
      fallbackThumb={fallback}
      onPress={() => onOpen(l)}
    />
  );
  const body = (
    <>
      {(data?.sections || []).map((s: any) => {
        const list = s.lessons || [];
        if (!list.length) return null;
        return (
          <View key={s._id}>
            <SectionHeader
              title={s.title}
              done={list.filter((l: any) => l.progress?.isCompleted).length}
              total={list.length}
              showCount={!s.isIntro}
            />
            {list.map(row)}
          </View>
        );
      })}
      {size(data?.lessons) && size(data?.sections) ? <SectionHeader title="More sessions" /> : null}
      {(data?.lessons || []).map(row)}
    </>
  );
  if (flat) return <View style={{paddingHorizontal: 10}}>{body}</View>;
  return (
    <View style={{backgroundColor: palette.surface, borderRadius: radius.lg, padding: 6, ...shadows.card}}>{body}</View>
  );
};

const size = (a: any) => (Array.isArray(a) ? a.length : 0);

/** Player ke andar se poori session list — neeche se khulne wali sheet */
export const SessionsSheet = ({
  visible,
  onClose,
  title,
  done,
  total,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  done: number;
  total: number;
  children: React.ReactNode;
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable
      accessibilityLabel="Close sessions"
      onPress={onClose}
      style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.55)'}}
    />
    <View
      style={{
        maxHeight: Dimensions.get('window').height * 0.8,
        backgroundColor: palette.canvas,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        overflow: 'hidden',
      }}>
      <View style={{alignItems: 'center', paddingTop: 10}}>
        <View style={{width: 40, height: 5, borderRadius: 3, backgroundColor: palette.border}} />
      </View>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14}}>
        <View style={{flex: 1, minWidth: 0}}>
          <DsT variant="heading" numberOfLines={1}>
            {title}
          </DsT>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10}}>
            <ProgressBar percent={total ? (done / total) * 100 : 0} done={total > 0 && done >= total} />
            <DsT variant="caption">
              {done} / {total} completed
            </DsT>
          </View>
        </View>
        <IconButton icon={X} label="Close" onPress={onClose} size={44} />
      </View>
      <ScrollView contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 32}}>
        <View style={{backgroundColor: palette.surface, borderRadius: radius.lg, paddingVertical: 6, ...shadows.card}}>
          {children}
        </View>
      </ScrollView>
    </View>
  </Modal>
);

/** Session complete hone pe — web ka LessonCompleteModal (rating staff ke liye band) */
export const SessionCompleteModal = ({
  visible,
  label,
  thumbnail,
  next,
  nextLabel,
  onNext,
  onAll,
  onClose,
}: {
  visible: boolean;
  label?: string;
  thumbnail?: string;
  next?: any;
  nextLabel?: string;
  onNext: () => void;
  onAll: () => void;
  onClose: () => void;
}) => {
  const w = Math.min(Dimensions.get('window').width - 40, 520);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, backgroundColor: 'rgba(0,0,0,0.55)'}}>
        <View style={{width: w, borderRadius: 28, overflow: 'hidden', backgroundColor: palette.surface, ...shadows.floating}}>
          <View>
            {thumbnail ? (
              <Image source={{uri: thumbnail}} style={{width: w, height: (w * 9) / 16}} contentFit="cover" />
            ) : (
              <View
                style={{
                  width: w,
                  height: (w * 9) / 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: palette.ink,
                }}>
                <CheckCircle2 size={56} color={palette.highlight} strokeWidth={1.5} />
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={6}
              style={{
                position: 'absolute',
                right: 12,
                top: 12,
                width: 40,
                height: 40,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(0,0,0,0.4)',
              }}>
              <X size={18} color="#fff" />
            </Pressable>
          </View>
          <View style={{alignItems: 'center', paddingHorizontal: 24, paddingTop: 22, paddingBottom: 22}}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: tones.success.bg,
              }}>
              <Check size={26} color={tones.success.fg} strokeWidth={3} />
            </View>
            <DsT variant="title" style={{textAlign: 'center', marginTop: 12, fontSize: 21}}>
              Well done, {label ? `${label.toLowerCase()} ` : 'this session '}is complete.
            </DsT>
            <Button
              label={next ? `Continue to ${nextLabel ? nextLabel.toLowerCase() : 'next session'}` : "You've finished this training"}
              onPress={next ? onNext : onAll}
              style={{alignSelf: 'stretch', marginTop: 20}}
            />
            <Button label="Back to all sessions" variant="soft" onPress={onAll} style={{alignSelf: 'stretch', marginTop: 8}} />
          </View>
        </View>
      </View>
    </Modal>
  );
};
