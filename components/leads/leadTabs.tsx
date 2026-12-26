import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {ScrollView, useWindowDimensions, View} from 'react-native';
import {SceneMap, TabView} from 'react-native-tab-view';
import {LeadList} from '.';
import {Chip, ChipRow, InkHeader, Segmented} from '~/components/ds';
import {palette} from '~/lib/theme';
import {useSessionContext} from '~/providers/session/ctx';
import {useLeadStore} from '~/store/lead.store';

type Scope = 'mine' | 'all';

export default () => {
  const layout = useWindowDimensions();
  const {onlyMyLead, setOnlyMyLead} = useSessionContext();
  const [index, setIndex] = React.useState(0);
  // User ne khud tab chuna (chip ya swipe) — uske baad hum tab nahi badalte
  const picked = useRef(false);
  const chipsRef = useRef<ScrollView>(null);

  // Lead detail me follow-up / status badla ho to wapas aate hi saari lists nayi
  useFocusEffect(
    useCallback(() => {
      const {leadsDirty, refreshLeads} = useLeadStore.getState();
      if (leadsDirty) refreshLeads();
    }, []),
  );

  const [routes] = useState([
    {
      title: 'Bucket',
      key: 'bucket',
    },
    {
      title: 'Meeting',
      key: 'meeting',
    },
    {
      title: 'Follow-Up',
      key: 'followup',
    },
    {
      title: 'Conversion',
      key: 'conversion',
    },
    {
      title: 'All',
      key: 'all',
    },
  ]);

  // Bucket me 0 lead ho to default tab "All"
  const onBucketEmpty = useCallback(() => {
    if (!picked.current) setIndex(routes.findIndex(r => r.key === 'all'));
  }, [routes]);

  // Chips screen se chaudi hain — aakhri chips (Conversion, All) active ho to unhe saamne lao
  useEffect(() => {
    if (index >= routes.length / 2) chipsRef.current?.scrollToEnd();
    else chipsRef.current?.scrollTo({x: 0});
  }, [index, routes]);

  const renderScene = useMemo(
    () =>
      SceneMap({
        bucket: () => <LeadList type={'bucket'} extraTabs={false} onEmpty={onBucketEmpty} />,
        meeting: () => <LeadList type={'meeting'} extraTabs={true} />,
        followup: () => <LeadList type={'followup'} extraTabs={true} />,
        conversion: () => <LeadList type={'conversions'} extraTabs={false} />,
        all: () => <LeadList type={'all'} extraTabs={false} />,
      }),
    [onBucketEmpty],
  );

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader
        title="Leads"
        subtitle={onlyMyLead ? 'Showing only your leads' : 'Showing all leads'}
        right={
          <Segmented<Scope>
            tone="dark"
            style={{width: 148}}
            options={[
              {label: 'Mine', value: 'mine'},
              {label: 'All', value: 'all'},
            ]}
            value={onlyMyLead ? 'mine' : 'all'}
            onChange={v => {
              if ((v === 'mine') !== onlyMyLead) setOnlyMyLead(!onlyMyLead);
            }}
          />
        }
      />
      <TabView
        navigationState={{index, routes}}
        renderScene={renderScene}
        onIndexChange={i => {
          // native pager khulte hi index 0 bhi bhejta hai, wo user ka chunna nahi
          if (i !== index) picked.current = true;
          setIndex(i);
        }}
        lazy
        initialLayout={{width: layout.width, height: layout.height}}
        renderTabBar={props => (
          <View style={{paddingTop: 14, paddingBottom: 6}}>
            <ChipRow scrollRef={chipsRef}>
              {props.navigationState.routes.map((route, i) => (
                <Chip
                  key={route.key}
                  label={route.title ?? route.key}
                  active={props.navigationState.index === i}
                  onPress={() => {
                    picked.current = true;
                    props.jumpTo(route.key);
                  }}
                />
              ))}
            </ChipRow>
          </View>
        )}
      />
    </View>
  );
};
