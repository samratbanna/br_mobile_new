import React from 'react';
import {RefreshControl} from 'react-native';
import {useRouter} from 'expo-router';
import {FolderOpen} from 'lucide-react-native';
import {size} from 'lodash';
import {CommonLoader} from '~/components/commonLoader';
import {EmptyState, InkHeader, Screen} from '~/components/ds';
import {ResourceList} from '~/components/training/ResourceList';
import {useResourceLibrary} from '~/services/training.service';
import NetworkStatusBanner from '../networkStatus';

/** Org ki Resources library (purana "Files") — grouped, view / download */
export default function ResourcesScreen() {
  const router = useRouter();
  const {data, isLoading, refetch, isFetching} = useResourceLibrary();
  const count = size(data);
  const header = (
    <InkHeader
      title="Resources"
      subtitle={count ? `${count} ${count === 1 ? 'file' : 'files'} from your team` : undefined}
      onBack={() => router.back()}
    />
  );

  if (isLoading)
    return (
      <Screen bottomInset={24} header={header}>
        <CommonLoader />
      </Screen>
    );

  return (
    <Screen
      scroll
      bottomInset={32}
      header={header}
      footer={<NetworkStatusBanner top={25} />}
      contentStyle={{marginTop: 20}}
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}>
      {!count ? (
        <EmptyState icon={FolderOpen} title="No resources yet" subtitle="Files shared by your team will appear here." />
      ) : (
        <ResourceList resources={data} />
      )}
    </Screen>
  );
}
