import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {Image} from 'expo-image';
import {useRouter} from 'expo-router';
import {
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Presentation,
  Share2,
} from 'lucide-react-native';
import {IconButton, T} from '~/components/ds';
import {fonts, palette, radius, shadows, tones, ToneName} from '~/lib/theme';
import {
  VIEWABLE_RESOURCE_TYPES,
  canShareResource,
  downloadTrainingResource,
  groupResources,
  shareTrainingResource,
} from '~/lib/training';

const iconOf = (type: string) => (type === 'IMAGE' ? ImageIcon : type === 'DOC' ? Presentation : FileText);
const toneOf = (type: string): ToneName => (type === 'IMAGE' ? 'pink' : type === 'DOC' ? 'warn' : 'info');

/** PDF / image viewer me; PPT / Word download (admin ne chalu rakha ho to) */
export const useOpenResource = () => {
  const router = useRouter();
  return (resource: any) => {
    if (VIEWABLE_RESOURCE_TYPES.includes(resource?.type)) {
      router.push({
        pathname: '/screens/resourceViewer',
        params: {
          id: resource._id,
          type: resource.type,
          title: resource.title,
          dl: resource.isDownloadable === false ? '0' : '1',
        },
      });
      return;
    }
    downloadTrainingResource(resource);
  };
};

export const ResourceRow = ({
  resource,
  onOpen,
  first,
}: {
  resource: any;
  onOpen: (r: any) => void;
  first?: boolean;
}) => {
  const Icon = iconOf(resource.type);
  const tone = tones[toneOf(resource.type)];
  const viewable = VIEWABLE_RESOURCE_TYPES.includes(resource.type);
  const shareable = canShareResource(resource);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${viewable ? 'Open' : 'Download'} ${resource.title}`}
      onPress={() => onOpen(resource)}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: palette.line,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 15,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tone.bg,
        }}>
        {resource.thumbnail ? (
          <Image source={{uri: resource.thumbnail}} style={{height: 46, width: 46}} contentFit="cover" />
        ) : (
          <Icon size={21} color={tone.fg} strokeWidth={1.9} />
        )}
      </View>
      <View style={{flex: 1, minWidth: 0}}>
        <Text numberOfLines={2} style={{fontFamily: fonts.bold, fontSize: 14, color: palette.text}}>
          {resource.title}
        </Text>
        <Text numberOfLines={2} style={{fontFamily: fonts.medium, fontSize: 12, color: palette.muted, marginTop: 2}}>
          {resource.description || (viewable ? resource.type : 'Download')}
        </Text>
      </View>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
        {shareable ? (
          <IconButton icon={Share2} label="Share" size={36} onPress={() => shareTrainingResource(resource)} />
        ) : null}
        {viewable ? (
          <>
            {shareable ? (
              <IconButton icon={Download} label="Download" size={36} onPress={() => downloadTrainingResource(resource)} />
            ) : null}
            <ChevronRight size={18} color={palette.faint} strokeWidth={2} />
          </>
        ) : (
          <Download size={18} color={palette.muted} />
        )}
      </View>
    </Pressable>
  );
};

const cardStyle = {
  backgroundColor: palette.surface,
  borderRadius: radius.lg,
  paddingHorizontal: 16,
  paddingVertical: 4,
  ...shadows.card,
};

/** Course resources jaisi grouped list — har group ek white card */
export const ResourceList = ({resources, grouped = true}: {resources: any[]; grouped?: boolean}) => {
  const onOpen = useOpenResource();
  if (!grouped)
    return (
      <View style={cardStyle}>
        {(resources || []).map((r, i) => (
          <ResourceRow key={r._id} resource={r} onOpen={onOpen} first={i === 0} />
        ))}
      </View>
    );
  return (
    <View style={{gap: 16}}>
      {groupResources(resources).map(g => (
        <View key={g.title} style={{gap: 8}}>
          <T variant="overline" style={{paddingHorizontal: 4}}>
            {g.title}
          </T>
          <View style={cardStyle}>
            {g.items.map((r, i) => (
              <ResourceRow key={r._id} resource={r} onOpen={onOpen} first={i === 0} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
};
