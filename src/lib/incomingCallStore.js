import { createDummyIncomingCall } from '../data/incomingCallData'
export const INCOMING_CALL_EVENT = 'cispro:incoming-call-changed'
const STORAGE_KEY = 'cispro.sales-crm.incoming-calls.v2'
function readCalls() { try { const calls = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(calls) ? calls : [] } catch { return [] } }
function writeCalls(calls) { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(calls)); window.dispatchEvent(new CustomEvent(INCOMING_CALL_EVENT, { detail: calls })) }
export function getIncomingCalls() { return readCalls() }
export function triggerDummyIncomingCall(overrides = {}) {
  const call = createDummyIncomingCall(overrides); const calls = readCalls(); const existing = calls.find((item) => item.id === call.id)
  if (existing) { const event = new CustomEvent(INCOMING_CALL_EVENT, { detail: calls }); event.detailType = 'existing'; window.dispatchEvent(event); return existing }
  writeCalls([{ ...call, createdAt: new Date().toISOString() }, ...calls]); return call
}
export function markIncomingCallRead(callId) { writeCalls(readCalls().map((call) => call.id === callId ? { ...call, isRead: true } : call)) }
