import React, {useCallback, useEffect, useState} from 'react';
import {AppState, Linking, Modal, Platform, TouchableOpacity, View} from 'react-native';
import {Text} from '~/components/ui/text';
import {APP_CONFIG} from '~/lib/appConfig';
import {apiClient} from '~/services/api';

type UpdateTarget = {vNumber: number; canSkip: boolean; storeUrl?: string; message?: string};

/**
 * Business App ka update gate. Admin me org ke Business App → Update gate me
 * build number set hota hai; app ka build usse chhota ho to ye dialog aata
 * hai. `canSkip: false` = dialog hatta nahi (forced update).
 *
 * App start aur har baar foreground pe check. Network fail / org ka app OFF
 * (404) ho to kuch nahi dikhate — gate ki wajah se app kabhi band na ho.
 */
export default function UpdateGate() {
  const [target, setTarget] = useState<UpdateTarget | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const check = useCallback(async () => {
    if (!APP_CONFIG.orgSlug || !APP_CONFIG.buildNumber) return;
    try {
      const res: any = await apiClient.get(`public/business-app/${APP_CONFIG.orgSlug}`);
      if (!res.ok) return;
      const next: UpdateTarget | undefined = res.data?.update?.[Platform.OS === 'ios' ? 'ios' : 'android'];
      if (next && Number(next.vNumber) > APP_CONFIG.buildNumber) setTarget(next);
      else setTarget(null);
    } catch {
      // update check optional hai
    }
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  // Store link hi na ho to forced update ka matlab user ko band kar dena — skip hone dete hain
  const canSkip = !!target && (target.canSkip || !target.storeUrl);
  if (!target || (dismissed && canSkip)) return null;

  const openStore = () => {
    if (target.storeUrl) Linking.openURL(target.storeUrl).catch(() => {});
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => canSkip && setDismissed(true)}>
      <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24}}>
        <View style={{backgroundColor: 'white', borderRadius: 12, padding: 20}}>
          <Text className="mb-2 text-lg font-bold">Update available</Text>
          <Text className="mb-5 text-base text-grey">
            {target.message || `${APP_CONFIG.name} ka naya version aa gaya hai. Aage badhne ke liye update karein.`}
          </Text>
          <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 12}}>
            {canSkip ? (
              <TouchableOpacity onPress={() => setDismissed(true)} style={{paddingVertical: 10, paddingHorizontal: 14}}>
                <Text className="text-base text-grey">Later</Text>
              </TouchableOpacity>
            ) : null}
            {target.storeUrl ? (
              <TouchableOpacity
                onPress={openStore}
                style={{
                  backgroundColor: APP_CONFIG.colors.accent,
                  borderRadius: 8,
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                }}>
                <Text className="text-base font-semibold text-white">Update</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
