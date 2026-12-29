import React, {useState} from 'react';
import {Modal, ScrollView, Text, View} from 'react-native';
import {Image} from 'expo-image';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Press} from '~/components/ds';
import {BookOpen, CheckCircle, ChevronRight, Close, FileOutlined, TrainingIcon} from '~/components/training/icons';
import {TrainingResources} from '~/components/training/rows';
import {BRAND, TS, flex} from '~/components/training/theme';
import {minsLabel} from '~/components/training/ui';

/** Scroll position of each training's list: next time it opens at the same place */
const listScroll = new Map<string, number>();

const PanelTab = ({
  icon: Icon,
  label,
  active,
  onPress,
}: {
  icon: TrainingIcon;
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Press
    accessibilityRole="tab"
    accessibilityState={{selected: active}}
    onPress={onPress}
    style={{height: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14}}>
    <Icon size={20} color={active ? BRAND : '#0F131A'} />
    <Text style={[TS.title8, {marginLeft: 8, color: active ? BRAND : '#0F131A'}]}>{label}</Text>
    {active ? (
      <View style={{position: 'absolute', left: 4, right: 4, bottom: 0, height: 4, backgroundColor: BRAND}} />
    ) : null}
  </Press>
);

const PanelRow = ({
  lesson,
  current,
  fallbackThumb,
  onPress,
}: {
  lesson: any;
  current: boolean;
  fallbackThumb?: string;
  onPress: () => void;
}) => {
  const [failed, setFailed] = useState(false);
  const done = !!lesson.progress?.isCompleted;
  const thumb = lesson.thumbnail || fallbackThumb;
  const mins = minsLabel(lesson.durationSec);
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{selected: current}}
      accessibilityLabel={`${lesson.title}${done ? ', completed' : ''}${current ? ', open now' : ''}`}
      onPress={onPress}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 20,
        paddingRight: 24,
        paddingLeft: current ? 20 : 24,
        borderLeftWidth: current ? 4 : 0,
        borderLeftColor: '#000',
        backgroundColor: current || pressed ? '#F3F4F6' : 'transparent',
      })}>
      <View style={{width: 80, height: 45, borderRadius: 4, overflow: 'hidden', backgroundColor: '#F3F4F6'}}>
        {thumb && !failed ? (
          <Image source={{uri: thumb}} onError={() => setFailed(true)} style={{width: 80, height: 45}} contentFit="cover" />
        ) : null}
      </View>
      <View style={{flex: 1, minWidth: 0, paddingHorizontal: 16}}>
        <Text style={[TS.title8, {color: '#0F131A', marginBottom: 4}]}>{lesson.title}</Text>
        {mins ? <Text style={[TS.caption, {color: '#71767F', marginBottom: 4}]}>{mins}</Text> : null}
      </View>
      {done ? <CheckCircle size={24} color="#18C176" /> : <ChevronRight size={24} color="#979CA5" />}
    </Press>
  );
};

/** All sessions and files of the training, over the session page (web: the side panel, `.lsside`) */
export const SessionsPanel = ({
  visible,
  trainingId,
  data,
  resources,
  currentId,
  done,
  total,
  onOpen,
  onClose,
}: {
  visible: boolean;
  trainingId: string;
  data: any;
  resources: any[];
  currentId: string;
  done: number;
  total: number;
  onOpen: (lesson: any) => void;
  onClose: () => void;
}) => {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'sessions' | 'resources'>('sessions');
  const showResources = tab === 'resources' && resources.length > 0;
  const row = (lesson: any) => (
    <PanelRow
      key={lesson._id}
      lesson={lesson}
      current={String(lesson._id) === String(currentId)}
      fallbackThumb={data?.course?.thumbnail}
      onPress={() => onOpen(lesson)}
    />
  );
  const info = {
    paddingVertical: 20,
    paddingHorizontal: 24,
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderBottomColor: '#DFE1E5',
  };

  return (
    <Modal visible={visible} statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <View style={{flex: 1, backgroundColor: '#000', paddingTop: insets.top + 16}}>
        <View
          style={{
            flex: 1,
            overflow: 'hidden',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: '#F9F9F9',
          }}>
          <View accessibilityRole="tablist" style={{height: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16}}>
            <PanelTab icon={BookOpen} label="Sessions" active={!showResources} onPress={() => setTab('sessions')} />
            {resources.length ? (
              <PanelTab icon={FileOutlined} label="Resources" active={showResources} onPress={() => setTab('resources')} />
            ) : null}
            <View style={{flex: 1}} />
            <Press accessibilityRole="button" accessibilityLabel="Hide sessions" onPress={onClose} hitSlop={12}>
              <Close size={24} color="#292D38" />
            </Press>
          </View>

          {showResources ? (
            <>
              <View style={info}>
                <Text style={[TS.title9, {color: '#41464F'}]}>
                  {resources.length} {resources.length === 1 ? 'resource' : 'resources'}
                </Text>
              </View>
              <ScrollView contentContainerStyle={{paddingBottom: 150}}>
                <TrainingResources resources={resources} tone="light" onUse={onClose} />
              </ScrollView>
            </>
          ) : (
            <>
              <View style={info}>
                <View style={{height: 4, marginTop: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.24)'}}>
                  <View
                    style={{
                      height: 4,
                      borderRadius: 4,
                      width: `${total ? (done / total) * 100 : 0}%`,
                      backgroundColor: 'rgba(0,0,0,0.6)',
                    }}
                  />
                </View>
                <Text style={[TS.title9, {color: '#41464F', marginTop: 8}]}>
                  {done} / {total} sessions completed
                </Text>
              </View>
              <ScrollView
                contentOffset={{x: 0, y: listScroll.get(trainingId) || 0}}
                onScroll={e => listScroll.set(trainingId, e.nativeEvent.contentOffset.y)}
                scrollEventThrottle={100}
                contentContainerStyle={{paddingBottom: 150}}>
                {(data?.sections || []).map((section: any) => {
                  const lessons: any[] = section.lessons || [];
                  return (
                    <View key={section._id}>
                      <View style={{paddingVertical: 20, paddingHorizontal: 24}}>
                        <Text
                          style={{
                            fontFamily: flex.semibold,
                            fontSize: 14,
                            lineHeight: 18,
                            letterSpacing: 0.2,
                            color: '#000',
                            marginBottom: 4,
                          }}>
                          {section.title}
                        </Text>
                        <Text
                          style={{fontFamily: flex.medium, fontSize: 10, lineHeight: 14, letterSpacing: 0.2, color: '#71767F'}}>
                          {lessons.filter(l => l.progress?.isCompleted).length} / {lessons.length} completed
                        </Text>
                      </View>
                      {lessons.map(row)}
                    </View>
                  );
                })}
                {(data?.lessons || []).map(row)}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};
