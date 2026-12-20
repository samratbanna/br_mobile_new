import React, {useState} from 'react';
import {ActivityIndicator, Dimensions, ScrollView, TouchableOpacity} from 'react-native';
import Pdf from 'react-native-pdf';
import {Image} from 'expo-image';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArrowLeft, Download, Share2} from 'lucide-react-native';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {useSessionContext} from '~/providers/session/ctx';
import {downloadTrainingResource, shareTrainingResource} from '~/lib/training';
import {resourceViewSource} from '~/services/training.service';

const {width: W, height: H} = Dimensions.get('window');

/** Har page pe halka staff ka naam — screenshot ghoome to pata chale kiska hai */
const Watermark = ({text}: {text: string}) =>
  text ? (
    <Box
      pointerEvents="none"
      style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-around'}}>
      {[0, 1, 2, 3].map(i => (
        <Text
          key={i}
          style={{
            transform: [{rotate: '-28deg'}],
            textAlign: 'center',
            color: 'rgba(120,120,120,0.16)',
            fontSize: 20,
            fontWeight: '700',
          }}>
          {text}
        </Text>
      ))}
    </Box>
  ) : null;

/**
 * Training / library resource ka view-only reader — file login ke header ke
 * saath stream hoti hai (koi share hone wala link nahi), cache nahi hoti.
 * Download sirf jab admin ne chalu rakha ho.
 */
export default function ResourceViewerScreen() {
  const router = useRouter();
  const {user} = useSessionContext();
  const {id, type, title, dl} = useLocalSearchParams<{id: string; type: string; title: string; dl: string}>();
  const [page, setPage] = useState({current: 0, total: 0});
  const [error, setError] = useState('');
  const source = resourceViewSource(String(id));
  const mark = [user?.name, user?.contact].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: '#121212'}} edges={['top']}>
      <Box className="flex-row items-center px-3 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <ArrowLeft size={22} color="white" />
        </TouchableOpacity>
        <Box className="ml-3 flex-1">
          <Text className="font-semibold text-base color-white" numberOfLines={1}>
            {title || 'Resource'}
          </Text>
          {page.total ? (
            <Text className="text-xs text-border2">
              {page.current} / {page.total}
            </Text>
          ) : null}
        </Box>
        {dl !== '0' ? (
          <>
            <TouchableOpacity
              className="mr-3 p-1"
              accessibilityLabel="Share"
              onPress={() => shareTrainingResource({_id: id, title, isDownloadable: true})}>
              <Share2 size={22} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              className="p-1"
              accessibilityLabel="Download"
              onPress={() => downloadTrainingResource({_id: id, title, isDownloadable: true})}>
              <Download size={22} color="white" />
            </TouchableOpacity>
          </>
        ) : null}
      </Box>

      <Box className="flex-1">
        {error ? (
          <Box className="flex-1 items-center justify-center px-6">
            <Text className="text-center color-white">{error}</Text>
          </Box>
        ) : type === 'PDF' ? (
          <Pdf
            source={{...source, cache: false}}
            style={{flex: 1, width: W, backgroundColor: '#121212'}}
            trustAllCerts={false}
            renderActivityIndicator={() => <ActivityIndicator color="white" />}
            onLoadComplete={total => setPage(p => ({...p, total}))}
            onPageChanged={(current, total) => setPage({current, total})}
            onError={() => setError("Couldn't open this file")}
          />
        ) : (
          <ScrollView
            maximumZoomScale={4}
            minimumZoomScale={1}
            contentContainerStyle={{flexGrow: 1, alignItems: 'center', justifyContent: 'center'}}>
            <Image
              source={source}
              style={{width: W, height: H * 0.75}}
              contentFit="contain"
              cachePolicy="none"
              onError={() => setError("Couldn't open this file")}
            />
          </ScrollView>
        )}
        <Watermark text={mark} />
      </Box>
    </SafeAreaView>
  );
}
