import React, {useMemo, useState} from 'react';
import {LEAD_STATUS_LIST} from '~/lib/constants';
import {Info} from 'lucide-react-native';
import {findIndex} from 'lodash';
import {updateLead} from '~/services/lead.service';
import {showSuccessToast} from '~/lib/Toast';
import {useSessionContext} from '~/providers/session/ctx';
import {LeadDetailView, LeadField, leadFieldIcon, stateOrDash, useLeadActivity} from './leadDetails';

export const LeadDetails = ({onBack}: {onBack?: () => void}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const {lead, setLead} = useSessionContext();

  const activity = useLeadActivity(lead?._id);

  const {mutate: udpateLeadStatus} = updateLead({
    onSuccess: (response: any) => {
      setLead(response)
      activity.refresh(); // the backend also adds a call log on a status change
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
    {title: 'State', value: stateOrDash(lead)},
    {title: 'District', value: lead?.district},
    {title: 'Pincode', value: lead?.pincode},
    {title: 'message', value: lead?.message},
    {title: 'totalStudent', value: lead?.totalStudent},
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
      whatsAppNumber={lead?.whatsAppNumber || lead?.contact || undefined}
      activity={activity}
      udpateLeadStatus={udpateLeadStatus}
      onBack={onBack}
    />
  );
};
