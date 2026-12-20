import React from 'react';
import {View} from 'react-native';
import {Power, UserRoundX} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {Button, EmptyState, InkHeader} from '~/components/ds';
import {BrandMark} from '~/components/auth/AuthKit';
import {palette} from '~/lib/theme';

export default function NoStudentsScreen() {
  const {logout} = useSessionContext();
  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader>
        <View style={{alignItems: 'center', paddingVertical: 12}}>
          <BrandMark size={56} />
        </View>
      </InkHeader>
      <View style={{flex: 1, justifyContent: 'center', paddingHorizontal: 24}}>
        <EmptyState icon={UserRoundX} title="Students Not Found" />
        <Button label="Logout" variant="danger" icon={Power} onPress={() => logout()} style={{alignSelf: 'center', marginTop: -24}} />
      </View>
    </View>
  );
}
