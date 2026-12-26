import React, {useMemo, useState} from 'react';
import {LEAD_STATUS_LIST} from '~/lib/constants';
import {Info} from 'lucide-react-native';
import {findIndex} from 'lodash';
import {
  getFollowUps,
  updateLead,
  getAllCallLogList,
  getAllDemoList,
} from '~/services/lead.service';
import {showSuccessToast} from '~/lib/Toast';
import {useSessionContext} from '~/providers/session/ctx';
import {
  AddCallLogModal,
  AddMeetingModal,
  LeadDetailView,
  LeadField,
  leadFieldIcon,
  LeadSheet,
  ModalContent,
} from './leadDetails';

export const LeadDetails = ({onBack}: {onBack?: () => void}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const toggleVisible = () => setIsVisible(!isVisible);
  //
  const [demoVisible, setDemoVisible] = useState(false);
  const toggleDemoVisible = () => setDemoVisible(!demoVisible);
  //
  const [meetingVisible, setMeetingVisible] = useState(false);
  const toggleMeetingVisible = () => setMeetingVisible(!meetingVisible);
  //
  const [callLogVisible, setcallLogVisible] = useState(false);
  const togglecallLogVisible = () => setcallLogVisible(!callLogVisible);
  const {lead, setLead} = useSessionContext();

  const {data: followups, refetch} = getFollowUps({leadId: lead?._id});
  const {data: callLogList, refetch: refetchCallLog} = getAllCallLogList({
    leadId: lead?._id,
  });
  const {data: demoList, refetch: refetchDemoList} = getAllDemoList({
    leadId: lead?._id,
    isDemo: true,
  });
  const {data: meetingList, refetch: refetchMeetingList} = getAllDemoList({
    leadId: lead?._id,
  });

  const {mutate: udpateLeadStatus, isPending} = updateLead({
    onSuccess: (response: any) => {
      setLead(response)
      refetch();
      showSuccessToast('status updated');
    },
    onError: (error: Error) => {},
  });

  useMemo(() => {
    const findSelectedIndex = findIndex(
      LEAD_STATUS_LIST,
      s => s == lead?.status,
    );
    if (findSelectedIndex > 0) setSelectedIndex(findSelectedIndex);
  }, [lead]);

  const fields: LeadField[] = [
    {title: 'Name', value: lead?.ownerName},
    {title: 'Business', value: lead?.schoolName},
    {title: 'Mobile', value: lead?.contact},
    {title: 'Whatsapp', value: lead?.whatsAppNumber},
    {title: 'Email', value: lead?.email},
    {title: 'Medium', value: lead?.schoolMedium},
    {title: 'Address', value: lead?.schoolAddress},
    {title: 'School Type', value: lead?.schoolType},
    {title: 'Block', value: lead?.blockName},
    {title: 'Tehsil', value: lead?.tehsil},
    {title: 'District', value: lead?.district},
    {title: 'State', value: lead?.state},
    {title: 'Pincode', value: lead?.pincode},
    {title: 'message', value: lead?.message},
    {title: 'totalStudent', value: lead?.totalStudent},
    {title: 'referralBy', value: lead?.referralBy},
  ].map(f => ({...f, icon: leadFieldIcon[f.title] ?? Info}));

  return (
    <LeadDetailView
      lead={lead}
      statusIndex={selectedIndex}
      onSelectStatus={index => {
        udpateLeadStatus({
          id: lead?._id,
          status: (LEAD_STATUS_LIST.at(index) || '').replace(/ /g, '_'),
        });
        setSelectedIndex(index);
      }}
      fields={fields}
      phoneNumber={lead?.contact ? lead?.contact : lead?.whatsAppNumber || undefined}
      whatsAppNumber={lead?.whatsAppNumber || undefined}
      followups={followups || []}
      meetingList={meetingList || []}
      demoList={demoList || []}
      callLogs={callLogList || []}
      onAddFollowup={toggleVisible}
      onAddMeeting={toggleMeetingVisible}
      onAddDemo={toggleDemoVisible}
      onAddCallLog={togglecallLogVisible}
      onBack={onBack}>
      <LeadSheet isVisible={isVisible} onClose={toggleVisible}>
        <ModalContent
          toggleVisible={toggleVisible}
          setIsVisible={setIsVisible}
          lead={lead}
          refetch={refetch}
          updateLeadPending={isPending}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={demoVisible} onClose={toggleDemoVisible}>
        <AddMeetingModal
          isDemo
          toggleVisible={toggleDemoVisible}
          lead={lead}
          refetch={refetchDemoList}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={meetingVisible} onClose={toggleMeetingVisible}>
        <AddMeetingModal
          toggleVisible={toggleMeetingVisible}
          lead={lead}
          refetch={refetchMeetingList}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={callLogVisible} onClose={togglecallLogVisible}>
        <AddCallLogModal
          toggleVisible={togglecallLogVisible}
          setIsVisible={setcallLogVisible}
          lead={lead}
          refetch={refetchCallLog}
        />
      </LeadSheet>
    </LeadDetailView>
  );
};
