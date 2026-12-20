import React from 'react';
import {Dimensions, Modal, Pressable, ScrollView, TouchableOpacity} from 'react-native';
import {Image} from 'expo-image';
import {CheckCircle2, ChevronRight, PlayCircle, X} from 'lucide-react-native';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';

/**
 * Trainings ke chhote UI tukde — web ke student portal (/learn) jaise:
 * wahi greys, 4px progress bar, session row ke states, complete modal.
 */
export const T = {
  ink: '#0F131A',
  ink2: '#41464F',
  ink3: '#71767F',
  ink4: '#979CA5',
  line: '#DFE1E5',
  panel: '#F3F4F6',
  band: '#F6F7F8',
  done: '#18C176',
  okText: '#128C4B',
  okBg: '#E7F5EE',
};

/** "12 mins" — web ka minsLabel */
export const minsLabel = (sec?: number) => {
  const m = Math.round(Number(sec || 0) / 60);
  return m ? `${m} ${m === 1 ? 'min' : 'mins'}` : '';
};

/** Thumbnail, na ho to brand rang pe title (web ka Thumb) */
export const TrainingThumb = ({
  uri,
  title,
  width,
  height,
  radius = 12,
  titleSize = 16,
}: {
  uri?: string;
  title?: string;
  width: number;
  height: number;
  radius?: number;
  titleSize?: number;
}) =>
  uri ? (
    <Image
      source={{uri}}
      style={{width, height, borderRadius: radius, backgroundColor: T.panel}}
      contentFit="cover"
    />
  ) : (
    <Box
      className="items-start justify-end bg-main"
      style={{width, height, borderRadius: radius, padding: Math.min(14, width / 10), overflow: 'hidden'}}>
      <Box style={{...StyleFill, backgroundColor: 'rgba(10,10,11,0.35)'}} />
      <Text
        numberOfLines={3}
        style={{color: 'white', fontWeight: '800', fontSize: titleSize, lineHeight: titleSize * 1.2}}>
        {title || ''}
      </Text>
    </Box>
  );

const StyleFill = {position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0};

/** 4px gol progress bar */
export const ProgressBar = ({percent, done}: {percent: number; done?: boolean}) => (
  <Box className="h-[4px] flex-1 overflow-hidden rounded-full" style={{backgroundColor: '#E4E6E8'}}>
    <Box
      className={done ? 'h-full' : 'h-full bg-main'}
      style={{width: `${Math.max(0, Math.min(100, percent || 0))}%`, ...(done ? {backgroundColor: T.done} : {})}}
    />
  </Box>
);

/** Thumbnail ke upar chhota pill — "Completed" / "Not started" */
export const Tag = ({label, tone}: {label: string; tone: 'ok' | 'brand' | 'dark'}) => (
  <Box
    className={`flex-row items-center rounded-full px-2.5 py-1 ${tone === 'brand' ? 'bg-white' : ''}`}
    style={
      tone === 'ok'
        ? {backgroundColor: T.okBg}
        : tone === 'dark'
          ? {backgroundColor: 'rgba(0,0,0,0.6)'}
          : undefined
    }>
    {tone === 'ok' ? <CheckCircle2 size={12} color={T.okText} /> : null}
    <Text
      className={tone === 'brand' ? 'text-main' : ''}
      style={{
        fontSize: 11.5,
        fontWeight: '600',
        marginLeft: tone === 'ok' ? 4 : 0,
        ...(tone === 'ok' ? {color: T.okText} : tone === 'dark' ? {color: 'white'} : {}),
      }}>
      {label}
    </Text>
  </Box>
);

/** Phase ka heading — title upar, "x / y completed" neeche (web .sh) */
export const SectionHeader = ({title, done, total, showCount}: any) => (
  <Box className="px-4 pb-2 pt-5">
    <Text style={{fontSize: 15, fontWeight: '600', color: T.ink}}>{title}</Text>
    {showCount ? (
      <Text style={{fontSize: 11, fontWeight: '500', color: T.ink3, marginTop: 2}}>
        {done} / {total} completed
      </Text>
    ) : null}
  </Box>
);

/**
 * Session row (web .srow): 80×45 thumbnail, title, "Session 3 · 12 mins",
 * aakhir me state — complete pe hara tick, warna chevron. Chalu session
 * halka grey + baayein kaali patti.
 */
export const SessionRow = ({
  lesson,
  label,
  current,
  fallbackThumb,
  onPress,
}: {
  lesson: any;
  label?: string;
  current?: boolean;
  fallbackThumb?: string;
  onPress: () => void;
}) => {
  const done = !!lesson.progress?.isCompleted;
  const thumb = lesson.thumbnail || fallbackThumb;
  const meta = [label, minsLabel(lesson.durationSec)].filter(Boolean).join('  ·  ');
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="flex-row items-center px-4 py-3.5"
      style={{
        backgroundColor: current ? T.panel : 'white',
        borderLeftWidth: 4,
        borderLeftColor: current ? '#000' : 'transparent',
      }}>
      <Box
        className="items-center justify-center overflow-hidden"
        style={{width: 80, height: 45, borderRadius: 5, backgroundColor: T.panel}}>
        {thumb ? (
          <Image source={{uri: thumb}} style={{width: 80, height: 45}} contentFit="cover" />
        ) : (
          <PlayCircle size={20} color={T.ink4} strokeWidth={1.5} />
        )}
      </Box>
      <Box className="ml-3 flex-1">
        <Text numberOfLines={2} style={{fontSize: 14, fontWeight: current ? '600' : '500', color: T.ink}}>
          {lesson.title}
        </Text>
        {meta ? <Text style={{fontSize: 12, color: T.ink3, marginTop: 2}}>{meta}</Text> : null}
      </Box>
      <Box className="ml-2">
        {done ? (
          <CheckCircle2 size={22} color={T.done} />
        ) : (
          <ChevronRight size={22} color={T.ink4} strokeWidth={1.5} />
        )}
      </Box>
    </TouchableOpacity>
  );
};

/** Poori curriculum — phases + bina phase wale sessions */
export const SessionList = ({
  data,
  numbers,
  currentId,
  onOpen,
}: {
  data: any;
  numbers: Map<string, string>;
  currentId?: string;
  onOpen: (lesson: any) => void;
}) => {
  const fallback = data?.course?.thumbnail;
  const row = (l: any) => (
    <SessionRow
      key={l._id}
      lesson={l}
      label={numbers.get(String(l._id))}
      current={!!currentId && String(l._id) === String(currentId)}
      fallbackThumb={fallback}
      onPress={() => onOpen(l)}
    />
  );
  return (
    <Box>
      {(data?.sections || []).map((s: any) => {
        const list = s.lessons || [];
        if (!list.length) return null;
        return (
          <Box key={s._id}>
            <SectionHeader
              title={s.title}
              done={list.filter((l: any) => l.progress?.isCompleted).length}
              total={list.length}
              showCount={!s.isIntro}
            />
            {list.map(row)}
          </Box>
        );
      })}
      {size(data?.lessons) && size(data?.sections) ? <SectionHeader title="More sessions" /> : null}
      {(data?.lessons || []).map(row)}
    </Box>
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
    <Pressable onPress={onClose} style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.55)'}} />
    <Box
      className="bg-white"
      style={{
        maxHeight: Dimensions.get('window').height * 0.8,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
      }}>
      <Box className="flex-row items-center px-5 pb-3 pt-5" style={{borderBottomWidth: 1, borderColor: T.line}}>
        <Box className="flex-1">
          <Text numberOfLines={1} style={{fontSize: 17, fontWeight: '700', color: T.ink}}>
            {title}
          </Text>
          <Box className="mt-2 flex-row items-center">
            <ProgressBar percent={total ? (done / total) * 100 : 0} done={total > 0 && done >= total} />
            <Text style={{fontSize: 12, fontWeight: '500', color: T.ink2, marginLeft: 10}}>
              {done} / {total} sessions completed
            </Text>
          </Box>
        </Box>
        <TouchableOpacity onPress={onClose} hitSlop={10} className="ml-3 p-1">
          <X size={22} color={T.ink} />
        </TouchableOpacity>
      </Box>
      <ScrollView contentContainerStyle={{paddingBottom: 32}}>{children}</ScrollView>
    </Box>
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
      <Box className="flex-1 items-center justify-center px-5" style={{backgroundColor: 'rgba(0,0,0,0.55)'}}>
        <Box
          className="overflow-hidden bg-white"
          style={{
            width: w,
            borderRadius: 16,
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 30,
            shadowOffset: {width: 0, height: 20},
            elevation: 12,
          }}>
          <Box>
            {thumbnail ? (
              <Image source={{uri: thumbnail}} style={{width: w, height: (w * 9) / 16}} contentFit="cover" />
            ) : (
              <Box className="items-center justify-center bg-main" style={{width: w, height: (w * 9) / 16}}>
                <CheckCircle2 size={56} color="white" strokeWidth={1.5} />
              </Box>
            )}
            <TouchableOpacity
              onPress={onClose}
              className="absolute right-3 top-3 items-center justify-center rounded-full"
              style={{width: 34, height: 34, backgroundColor: 'rgba(0,0,0,0.35)'}}>
              <X size={18} color="white" />
            </TouchableOpacity>
          </Box>
          <Box className="items-center px-6 pb-6 pt-5">
            <CheckCircle2 size={28} color={T.done} />
            <Text style={{fontSize: 22, fontWeight: '800', color: T.ink, textAlign: 'center', marginTop: 8}}>
              Well done, {label ? `${label.toLowerCase()} ` : 'this session '}is complete.
            </Text>
            <TouchableOpacity
              onPress={next ? onNext : onAll}
              className="mt-5 w-full items-center justify-center rounded-full bg-black"
              style={{height: 46}}>
              <Text style={{color: 'white', fontSize: 15, fontWeight: '600'}}>
                {next ? `Continue to ${nextLabel ? nextLabel.toLowerCase() : 'next session'}` : "You've finished this training"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onAll} className="mt-4" hitSlop={8}>
              <Text style={{fontSize: 15, fontWeight: '600', color: T.ink2}}>Back to all sessions</Text>
            </TouchableOpacity>
          </Box>
        </Box>
      </Box>
    </Modal>
  );
};
