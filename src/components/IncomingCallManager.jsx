import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import { IncomingCallPopup } from './IncomingCallPopup'
import { getIncomingCalls, INCOMING_CALL_EVENT, triggerDummyIncomingCall } from '../lib/incomingCallStore'
export function IncomingCallManager() {
  const location = useLocation(); const navigate = useNavigate(); const [calls, setCalls] = useState(() => import.meta.env.DEV ? getIncomingCalls() : []); const [activeCall, setActiveCall] = useState(null); const isSalesCrm = location.pathname.startsWith('/dashboard/sales-admin')
  useEffect(() => { const onChange = (event) => { const nextCalls = event.detail || getIncomingCalls(); setCalls(nextCalls); if (isSalesCrm) setActiveCall(nextCalls[0] || null) }; window.addEventListener(INCOMING_CALL_EVENT, onChange); return () => window.removeEventListener(INCOMING_CALL_EVENT, onChange) }, [isSalesCrm])
  if (!isSalesCrm) return null
  const viewCall = () => { if (activeCall?.leadId) navigate('/dashboard/sales-admin/leads', { state: { leadId: activeCall.leadId } }); else if (activeCall) navigate(`/dashboard/sales-admin/calls/${encodeURIComponent(activeCall.id)}`); setActiveCall(null) }
  return <>{import.meta.env.DEV ? <div className="incoming-call-test-trigger"><button type="button" onClick={() => triggerDummyIncomingCall()} aria-label="Test existing lead incoming call">Existing call</button><button type="button" onClick={() => triggerDummyIncomingCall({ id: 'CALL002', customerName: 'Rahul', phoneNumber: '+91 98765 43210' })} aria-label="Test new lead incoming call">New call</button></div> : null}<IncomingCallPopup call={activeCall} onClose={() => setActiveCall(null)} onView={viewCall} /><span className="incoming-call-store-state" data-call-count={calls.length} aria-hidden="true" /></>
}
