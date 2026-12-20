import React from 'react';
import {TouchableOpacity} from 'react-native';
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
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {
  VIEWABLE_RESOURCE_TYPES,
  canShareResource,
  downloadTrainingResource,
  groupResources,
  shareTrainingResource,
} from '~/lib/training';

const iconOf = (type: string) => (type === 'IMAGE' ? ImageIcon : type === 'DOC' ? Presentation : FileText);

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

export const ResourceRow = ({resource, onOpen}: {resource: any; onOpen: (r: any) => void}) => {
  const Icon = iconOf(resource.type);
  const viewable = VIEWABLE_RESOURCE_TYPES.includes(resource.type);
  return (
    <TouchableOpacity
      onPress={() => onOpen(resource)}
      className="flex-row items-center border-b-[0.5px] border-border1 py-3">
      <Box className="h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-lg bg-lightPurple">
        {resource.thumbnail ? (
          <Image source={{uri: resource.thumbnail}} style={{height: 48, width: 48}} contentFit="cover" />
        ) : (
          <Icon size={22} color="#5B4FE9" strokeWidth={1.75} />
        )}
      </Box>
      <Box className="ml-3 flex-1">
        <Text className="font-medium text-base text-black" numberOfLines={2}>
          {resource.title}
        </Text>
        {resource.description ? (
          <Text className="mt-0.5 text-xs text-graniteGray" numberOfLines={2}>
            {resource.description}
          </Text>
        ) : (
          <Text className="mt-0.5 text-xs text-graniteGray">
            {viewable ? resource.type : 'Download'}
          </Text>
        )}
      </Box>
      <Box className="flex-row items-center">
        {canShareResource(resource) && (
          <TouchableOpacity
            hitSlop={10}
            className="mr-2 p-1"
            accessibilityLabel="Share"
            onPress={() => shareTrainingResource(resource)}>
            <Share2 size={18} color="#616161" />
          </TouchableOpacity>
        )}
        {viewable ? (
          <>
            {canShareResource(resource) && (
              <TouchableOpacity
                hitSlop={10}
                className="mr-2 p-1"
                accessibilityLabel="Download"
                onPress={() => downloadTrainingResource(resource)}>
                <Download size={18} color="#616161" />
              </TouchableOpacity>
            )}
            <ChevronRight size={20} color="#616161" strokeWidth={1.5} />
          </>
        ) : (
          <Download size={20} color="#616161" />
        )}
      </Box>
    </TouchableOpacity>
  );
};

/** Course resources jaisi grouped list */
export const ResourceList = ({resources, grouped = true}: {resources: any[]; grouped?: boolean}) => {
  const onOpen = useOpenResource();
  if (!grouped)
    return (
      <Box>
        {(resources || []).map(r => (
          <ResourceRow key={r._id} resource={r} onOpen={onOpen} />
        ))}
      </Box>
    );
  return (
    <Box>
      {groupResources(resources).map(g => (
        <Box key={g.title} className="mb-4">
          <Text className="mb-1 font-semibold text-sm uppercase text-graniteGray">{g.title}</Text>
          {g.items.map(r => (
            <ResourceRow key={r._id} resource={r} onOpen={onOpen} />
          ))}
        </Box>
      ))}
    </Box>
  );
};
