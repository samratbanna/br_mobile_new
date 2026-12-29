import React, {useState} from 'react';
import {Dimensions, ScrollView, TouchableOpacity} from 'react-native';
import {Image} from 'expo-image';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArrowLeft, Download, Share2} from 'lucide-react-native';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {newId} from '~/lib/newId';
import {downloadTrainingResource, shareTrainingResource} from '~/lib/training';
import {resourceViewSource} from '~/services/training.service';
import {StaffPdf} from '~/components/StaffPdf';
import {StaffWatermark} from '~/components/Watermark';

const {width: W, height: H} = Dimensions.get('window');

/**
 * Training / library resource ka view-only reader — file login ke header ke
 * saath stream hoti hai (koi share hone wala link nahi), cache nahi hoti.
 * Download sirf jab admin ne chalu rakha ho.
 */
export default function ResourceViewerScreen() {
  const router = useRouter();
  const {id, type, title, dl} = useLocalSearchParams<{id: string; type: string; title: string; dl: string}>();
  const [page, setPage] = useState({current: 0, total: 0});
  const [error, setError] = useState('');
  const [openingId] = useState(newId);
  const source = resourceViewSource(String(id), openingId);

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
          <StaffPdf
            source={source}
            watermark={false}
            spinnerColor="white"
            style={{flex: 1, width: W, backgroundColor: '#121212'}}
            trustAllCerts={false}
            onLoadComplete={total => setPage(p => ({...p, total}))}
            onPageChanged={(current, total) => setPage({current, total})}
            onError={() => setError("Couldn't open this file")}
          />
        ) : (
          <>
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
            <StaffWatermark />
          </>
        )}
      </Box>
    </SafeAreaView>
  );
}
