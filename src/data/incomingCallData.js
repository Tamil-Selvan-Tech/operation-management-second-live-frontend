export const DUMMY_LEAD_RECORDS = [{
  leadId: 'LD-2026-0418', customerName: 'Ananya Sharma', phoneNumber: '+91 98450 11234', stage: 'HOT', course: 'CISPRO Professional Program',
}]

export const DUMMY_INCOMING_CALL = {
  id: 'CALL001', customerName: 'Ananya Sharma', phoneNumber: '+91 98450 11234', callType: 'Incoming', callStatus: 'Ringing',
  callDate: '04 Dec 2026', callTime: '03:18 PM', duration: '00:00', isRead: false,
  leadType: 'Existing Lead', leadId: 'LD-2026-0418',
  relatedLead: DUMMY_LEAD_RECORDS[0],
}

function normalizePhone(value) { return String(value || '').replace(/\D/g, '').slice(-10) }

export function createDummyIncomingCall(overrides = {}) {
  const call = { ...DUMMY_INCOMING_CALL, ...overrides }
  const matchingLead = DUMMY_LEAD_RECORDS.find((lead) => normalizePhone(lead.phoneNumber) === normalizePhone(call.phoneNumber))
  return { ...call, leadType: matchingLead ? 'Existing Lead' : 'New Lead', leadId: matchingLead?.leadId || '', relatedLead: matchingLead || null }
}
