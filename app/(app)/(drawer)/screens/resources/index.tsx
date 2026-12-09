import React from 'react';
import {RefreshControl, ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {size} from 'lodash';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {CommonLoader} from '~/components/commonLoader';
import {ResourceList} from '~/components/training/ResourceList';
import {useResourceLibrary} from '~/services/training.service';
import Header from '../header';
import EmptyScreen from '../emptyScreen';

/** Org ki Resources library (purana "Files") — grouped, view / download */
export default function ResourcesScreen() {
  const {data, isLoading, refetch, isFetching} = useResourceLibrary();
  return (
    <SafeAreaView style={{flex: 1, backgroundColor: 'white'}} edges={['top']}>
      <Header title="Resources" />
      {isLoading ? (
        <CommonLoader />
      ) : !size(data) ? (
        <EmptyScreen title="No resources yet" icon="noData" />
      ) : (
        <ScrollView
          contentContainerStyle={{padding: 16, paddingBottom: 32}}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}>
          <Text className="mb-3 text-sm text-graniteGray">
            {data.length} {data.length === 1 ? 'file' : 'files'} from your team
          </Text>
          <Box>
            <ResourceList resources={data} />
          </Box>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
