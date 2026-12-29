import React, {useState} from 'react';
import {Text, View} from 'react-native';
import {Image} from 'expo-image';
import {Press} from '~/components/ds';
import {GradientFill} from '~/components/training/GradientFill';
import {MdAccessTime, MdCheckCircle, MdOutlinePlayCircle, MdPlayArrow, MdSchool} from '~/components/training/icons';
import {fonts} from '~/lib/theme';

/** Colours of the web panel's cards (`StaffTrainings.js`) */
const C = {
  purple: '#715BA4',
  purpleDark: '#5A4983',
  blue: '#128BED',
  green: '#38A169',
  greenDark: '#2F855A',
  gray100: '#EDF2F7',
  gray200: '#E2E8F0',
  gray500: '#718096',
  gray700: '#2D3748',
  gray800: '#1A202C',
};

/** "1h 2m" / "9m" */
const shortDuration = (seconds?: number) => {
  const sec = Number(seconds || 0);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : m ? `${m}m` : `${Math.floor(sec % 60)}s`;
};

const buttonLabel = (item: any) => {
  if (!item.totalLessons) return 'Open';
  if (item.progressPercent >= 100) return 'Watch again';
  return item.completedLessons || item.lastLessonId ? 'Continue' : 'Start';
};

/** A training in the list, as on the web. The card opens it, the button continues it. */
export const TrainingCard = ({item, onOpen, onContinue}: {item: any; onOpen: () => void; onContinue: () => void}) => {
  const [failed, setFailed] = useState(false);
  const t = item.course || {};
  const percent = Math.max(0, Math.min(100, Number(item.progressPercent) || 0));
  const done = percent >= 100;
  const small = {fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: C.gray500};
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`${t.title}, ${item.completedLessons || 0} of ${item.totalLessons || 0} sessions completed`}
      onPress={onOpen}
      style={({pressed}) => ({
        borderRadius: 16,
        borderWidth: 1,
        borderColor: C.gray100,
        backgroundColor: '#fff',
        overflow: 'hidden',
        opacity: pressed ? 0.92 : 1,
      })}>
      <View style={{width: '100%', aspectRatio: 16 / 9, backgroundColor: C.gray100}}>
        {t.thumbnail && !failed ? (
          <Image
            source={{uri: t.thumbnail}}
            onError={() => setFailed(true)}
            style={{width: '100%', height: '100%'}}
            contentFit="cover"
          />
        ) : (
          <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
            <GradientFill from={C.purple} to={C.blue} />
            <MdSchool size={48} color="rgba(255,255,255,0.8)" />
          </View>
        )}
        {done ? (
          <View
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 99,
              backgroundColor: C.green,
            }}>
            <MdCheckCircle size={11} color="#fff" />
            <Text style={{fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, color: '#fff'}}>Completed</Text>
          </View>
        ) : null}
      </View>

      <View style={{padding: 16}}>
        <Text numberOfLines={2} style={{fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: C.gray800}}>
          {t.title}
        </Text>
        {t.subtitle ? (
          <Text numberOfLines={2} style={[small, {fontSize: 12.5, lineHeight: 18, marginTop: 4}]}>
            {t.subtitle}
          </Text>
        ) : null}
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
            <MdOutlinePlayCircle size={12} color={C.gray500} />
            <Text style={small}>
              {item.totalLessons || 0} {item.totalLessons === 1 ? 'session' : 'sessions'}
            </Text>
          </View>
          {t.totalDurationSec > 0 ? (
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
              <MdAccessTime size={12} color={C.gray500} />
              <Text style={small}>{shortDuration(t.totalDurationSec)}</Text>
            </View>
          ) : null}
        </View>

        <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 6}}>
          <Text style={[small, {fontSize: 11.5}]}>
            {item.completedLessons || 0} / {item.totalLessons || 0} completed
          </Text>
          <Text style={[small, {fontSize: 11.5, fontFamily: fonts.semibold, color: done ? C.greenDark : C.gray700}]}>
            {percent}%
          </Text>
        </View>
        <View style={{height: 4, borderRadius: 4, overflow: 'hidden', backgroundColor: C.gray100}}>
          <View style={{height: 4, borderRadius: 4, width: `${percent}%`, backgroundColor: done ? C.green : C.purple}} />
        </View>
        {item.lastLessonTitle && !done ? (
          <Text numberOfLines={1} style={[small, {fontSize: 11.5, marginTop: 10}]}>
            Last watched: <Text style={{fontFamily: fonts.bold}}>{item.lastLessonTitle}</Text>
          </Text>
        ) : null}
        <Press
          accessibilityRole="button"
          accessibilityLabel={`${buttonLabel(item)} ${t.title}`}
          onPress={onContinue}
          style={({pressed}) => ({
            height: 32,
            marginTop: 12,
            borderRadius: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderWidth: done ? 1 : 0,
            borderColor: C.gray200,
            backgroundColor: done ? (pressed ? C.gray100 : '#fff') : pressed ? C.purpleDark : C.purple,
          })}>
          <MdPlayArrow size={14} color={done ? C.gray700 : '#fff'} />
          <Text style={{fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: done ? C.gray700 : '#fff'}}>
            {buttonLabel(item)}
          </Text>
        </Press>
      </View>
    </Press>
  );
};
