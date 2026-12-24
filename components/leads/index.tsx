import React, {useEffect, useMemo, useState} from 'react';
import {size} from 'lodash';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  TextInput,
  View,
} from 'react-native';
import moment from 'moment';
import {useSessionContext} from '~/providers/session/ctx';
import {
  getAllFollowupLeads,
  getAllLeads,
  getAllMeetingList,
} from '~/services/lead.service';
import {CommonLoader} from '../commonLoader';
import {Lead} from '~/interfaces/lead.interface';
import {useRouter} from 'expo-router';
import {useLeadStore} from '~/store/lead.store';
import {Clock, Mail, MessageCircle, Phone, Search, UserRound, X} from 'lucide-react-native';
import {Avatar, Card, Chip, EmptyState, IconButton, Pill, Segmented, T} from '~/components/ds';
import {fonts, leadStatusMeta, palette, shadows} from '~/lib/theme';

export const LeadList = ({
  type,
  extraTabs,
}: {
  type: string;
  extraTabs: boolean;
}) => {
  const {onlyMyLead} = useSessionContext();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const {user} = useSessionContext();
  const [paginationData, setPaginationData] = useState<any>();
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [searchName, setSearchName] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const {
    categorizedLeads,
    setLeadList,
    setSelectedLeadIndex,
    setSelectedCategory,
    leadsVersion,
    refreshLeads,
  } = useLeadStore();
  
  const leadList: Lead[] = useMemo(() => {
    return categorizedLeads[type as keyof typeof categorizedLeads];
  }, [categorizedLeads]);


  //
  const {mutate, reset, isPending} = getAllLeads({
    onSuccess: response => {
      if (response && size(response?.docs) > 0) {
        if (page === 1) {
          setLeadList(type as keyof typeof categorizedLeads, response?.docs);
        } else {
          setLeadList(type as keyof typeof categorizedLeads, [
            ...leadList,
            ...response?.docs,
          ]);
        }
      }
      setPaginationData(response);
    },
    onError: (error: Error) => {},
  });
  //
  const {mutate: getFollowupLeads, reset: followupReset, isPending: pending} = getAllFollowupLeads({
    onSuccess: response => {
      if (response && response?.docs) {
        if (page === 1) {
          setLeadList(type as keyof typeof categorizedLeads, response?.docs);
        } else {
          setLeadList(type as keyof typeof categorizedLeads, [
            ...leadList,
            ...response?.docs,
          ]);
        }
      }
      setPaginationData(response);
    },
    onError: (error: Error) => {},
  });
  //
  const {mutate: getMeetingLeads, reset: meetingListReset, isPending: ispending} = getAllMeetingList({
    onSuccess: response => {
      if (response && size(response?.docs) > 0) {
        if (page === 1) {
          setLeadList(type as keyof typeof categorizedLeads, response?.docs);
        } else {
          setLeadList(type as keyof typeof categorizedLeads, [
            ...leadList,
            ...response?.docs,
          ]);
        }
      }
      setPaginationData(response);
    },
    onError: (error: Error) => {},
  });

  useEffect(() => {
    setPage(1);
  }, [type, onlyMyLead, selectedIndex, searchName, selectedStatus, leadsVersion]);

  useEffect(() => {
    if (page === 1) {
      reset();
      followupReset();
      meetingListReset();
      setLeadList(type as keyof typeof categorizedLeads, []);
      setPaginationData(undefined);
    }
    let params: any = {
      userRole: user?.role?.name,
      staffId: user?._id,
      isPopulate: true,
      page,
      limit: 20,
    };
    if (onlyMyLead) {
      params = {...params, myLeads: true};
    }
    if (searchName) {
      params = {...params, ownerName: searchName};
    }
    if (type === 'bucket') {
      params = {...params, isBucket: true};
      mutate(params);
    }
    if (type === 'conversions') {
      params = {...params, isConverted: true};
      mutate(params);
    }
    if (type === 'all') {
      mutate(params);
    }
    if (type === 'meeting') {
      params = {...params, isMeeting: true};
      if (selectedIndex === 0) {
        reset();
        params = {...params, passed: true};
        getFollowupLeads(params);
      } else if (selectedIndex === 1) {
        reset();
        params = {...params, today: true};
        getMeetingLeads(params);
      } else if (selectedIndex === 2) {
        reset();
        params = {...params, upcoming: true};
        getMeetingLeads(params);
      }
    }
    if (type === 'followup') {
      params = {...params};
      if (selectedStatus !== 'all') {
        params = {...params, status: selectedStatus};
      }
      if (selectedIndex === 0) {
        reset();
        params = {...params, passed: true};
      } else if (selectedIndex === 1) {
        reset();
        params = {...params, today: true};
      } else if (selectedIndex === 2) {
        reset();
        params = {...params, upcoming: true};
      }
      getFollowupLeads(params);
    }
  }, [page, type, selectedIndex, onlyMyLead, searchName, selectedStatus, leadsVersion]);

  const isLoading = isPending || pending || ispending;

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <View style={{paddingHorizontal: 16, paddingTop: 8, gap: 10}}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            height: 48,
            paddingHorizontal: 14,
            borderRadius: 15,
            backgroundColor: palette.surface,
            ...shadows.card,
          }}>
          <Search size={18} color={palette.muted} />
          <TextInput
            placeholder="Search by name"
            placeholderTextColor={palette.faint}
            value={searchName}
            onChangeText={setSearchName}
            accessibilityLabel="Search leads by name"
            style={{flex: 1, fontFamily: fonts.medium, fontSize: 14, color: palette.text, paddingVertical: 0}}
          />
          {searchName ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => setSearchName('')}>
              <X size={16} color={palette.muted} />
            </Pressable>
          ) : null}
        </View>
        {type === 'followup' ? (
          <View style={{flexDirection: 'row', gap: 8}}>
            {[
              {label: 'All', value: 'all'},
              {label: 'Follow-up', value: 'FOLLOWUP'},
            ].map(o => (
              <Chip
                key={o.value}
                label={o.label}
                active={selectedStatus === o.value}
                onPress={() => setSelectedStatus(o.value)}
              />
            ))}
          </View>
        ) : null}
        {extraTabs ? (
          <Segmented
            options={[
              {label: 'Passed', value: '0'},
              {label: 'Today', value: '1'},
              {label: 'Upcoming', value: '2'},
            ]}
            value={String(selectedIndex)}
            onChange={v => setSelectedIndex(Number(v))}
          />
        ) : null}
      </View>
      {isLoading && page === 1 ? (
        <CommonLoader />
      ) : size(leadList) > 0 ? (
        <FlatList
          data={leadList}
          contentContainerStyle={{paddingHorizontal: 16, paddingTop: 14, paddingBottom: 110, gap: 12}}
          showsVerticalScrollIndicator={false}
          renderItem={({item, index}) => (
            <LeadItem
              lead={item}
              _onPress={() => {
                setSelectedCategory(type as any);
                setSelectedLeadIndex(index);
                router.push({
                  pathname: '/screens/leadDetails',
                  // params: {lead: JSON.stringify(lead)},
                });
              }}
            />
          )}
          keyExtractor={(item, index) => item?._id + index}
          onEndReached={() => {
            if (page < paginationData?.totalPages) {
              setPage(page + 1);
            }
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={() =>
            isPending ? <ActivityIndicator size="small" color={palette.primary} style={{marginVertical: 12}} /> : null
          }
          ListEmptyComponent={<EmptyState title="No leads" subtitle="Leads you can work on will show up here." />}
          refreshControl={
            <RefreshControl
              refreshing={isPending}
              tintColor={palette.primary}
              colors={[palette.primary]}
              onRefresh={refreshLeads}
            />
          }
        />
      ) : (
        <EmptyState
          title="No leads"
          subtitle={searchName ? `Nothing matches "${searchName}".` : 'Leads you can work on will show up here.'}
          icon={UserRound}
        />
      )}
    </View>
  );
};

const openDialer = (phone: string) => {
  Linking.openURL(`tel:${phone}`);
};

const openWhatsApp = (phone: string) => {
  Linking.openURL(`whatsapp://send?phone=${phone}`).catch(() => {
    alert('Make sure WhatsApp is installed on your device');
  });
};

const LeadItem: React.FC<{lead: Lead; _onPress: () => void}> = ({lead, _onPress}) => {
  const status = leadStatusMeta(lead?.status);
  const l: any = lead;
  const phone = lead?.contact || lead?.whatsAppNumber;
  const whatsApp = lead?.whatsAppNumber || lead?.contact;
  const title = lead?.ownerName || lead?.schoolName || 'Unnamed lead';
  const subtitle = lead?.ownerName && lead?.schoolName ? lead.schoolName : null;
  return (
    <Card onPress={_onPress} style={{padding: 16}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <Avatar name={title} size={46} />
        <View style={{flex: 1, minWidth: 0}}>
          <T variant="label" numberOfLines={1} style={{fontSize: 15}}>
            {title}
          </T>
          {subtitle ? (
            <T variant="caption" numberOfLines={1} style={{marginTop: 3, color: palette.body}}>
              {subtitle}
            </T>
          ) : null}
        </View>
        <Pill label={status.label} tone={status.tone} />
      </View>

      {lead?.contact || lead?.email ? (
        <View style={{marginTop: 12, gap: 6}}>
          {lead?.contact ? (
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Phone size={14} color={palette.muted} />
              <T variant="caption" style={{color: palette.body}}>{`M.No.: ${lead.contact}`}</T>
            </View>
          ) : null}
          {lead?.email ? (
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Mail size={14} color={palette.muted} />
              <T variant="caption" numberOfLines={1} style={{flex: 1, color: palette.body}}>{`Email: ${lead.email}`}</T>
            </View>
          ) : null}
        </View>
      ) : null}

      {l?.districtManagerId || l?.staffId ? (
        <View style={{marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: palette.field, gap: 6}}>
          {l?.districtManagerId ? (
            <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12}}>
              <T variant="caption">Team Leader</T>
              <T variant="caption" numberOfLines={1} style={{flexShrink: 1, color: palette.text, fontFamily: fonts.bold}}>
                {l?.districtManagerId?.name}
              </T>
            </View>
          ) : null}
          {l?.staffId ? (
            <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12}}>
              <T variant="caption">{l?.districtManagerId ? 'Trainer' : 'Team Leader'}</T>
              <T variant="caption" numberOfLines={1} style={{flexShrink: 1, color: palette.text, fontFamily: fonts.bold}}>
                {l?.staffId?.name}
              </T>
            </View>
          ) : null}
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 14,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: palette.line,
        }}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
          <Clock size={15} color={palette.muted} />
          <T variant="caption" style={{color: palette.body}}>
            {`Added ${moment(lead?.createdAt).format('DD MMM YYYY')}`}
          </T>
        </View>
        <View style={{flexDirection: 'row', gap: 8}}>
          {whatsApp ? (
            <IconButton icon={MessageCircle} label={`WhatsApp ${title}`} onPress={() => openWhatsApp(whatsApp)} />
          ) : null}
          {phone ? <IconButton icon={Phone} label={`Call ${title}`} solid onPress={() => openDialer(phone)} /> : null}
        </View>
      </View>
    </Card>
  );
};
