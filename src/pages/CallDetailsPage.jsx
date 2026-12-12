import { PhoneIncoming } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { createDummyIncomingCall } from '../data/incomingCallData'
import { getIncomingCalls } from '../lib/incomingCallStore'
import '../styles/SalesAdminDashboardPage.css'
export function CallDetailsPage() {
  const { callId } = useParams(); const call = getIncomingCalls().find((item) => item.id === callId) || createDummyIncomingCall({ id: callId || 'CALL001' })
  const fields = [['Customer Name', call.customerName], ['Phone Number', call.phoneNumber], ['Call Type', call.callType], ['Call Date', call.callDate], ['Call Time', call.callTime], ['Call Duration', call.duration], ['Call Status', call.callStatus]]
  return <section className="call-details-page"><header className="call-details-header"><div className="call-details-icon"><PhoneIncoming size={24} /></div><div><p className="eyebrow">SALES CRM</p><h2>Call Details</h2><p>View incoming call information</p></div></header><article className="call-details-card"><div className="call-details-grid">{fields.map(([label, value]) => <div className="call-details-field" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="call-details-related"><span>Related Lead Information</span><strong>{call.relatedLead?.leadId || 'Not available'}</strong><p>{call.relatedLead ? `${call.relatedLead.course} · ${call.relatedLead.stage}` : 'No related lead information.'}</p></div></article></section>
}
