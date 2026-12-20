import React from 'react';
import {useRouter} from 'expo-router';
import {Bell} from 'lucide-react-native';
import {GlassButton, InkHeader} from '~/components/ds';
import NetworkStatusBanner from '../screens/networkStatus';

/**
 * Purana shared header — ab redesign ka dark InkHeader. Jo screens abhi bhi
 * isko use karti hain (document viewer, organization) unko naya look milta
 * hai; props pehle jaise: title, right, showNotificationIcon.
 */
export default function Header(props: any) {
  const router = useRouter();
  return (
    <>
      <InkHeader
        title={props?.title}
        onBack={() => router.back()}
        compact
        right={
          props?.right || props?.showNotificationIcon ? (
            <>
              {props?.right ?? null}
              {props?.showNotificationIcon ? (
                <GlassButton
                  icon={Bell}
                  label="Notifications"
                  onPress={() => router.navigate('/screens/notification/notification')}
                />
              ) : null}
            </>
          ) : undefined
        }
      />
      <NetworkStatusBanner top={25} />
    </>
  );
}
