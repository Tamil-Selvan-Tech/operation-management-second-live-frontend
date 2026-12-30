import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import html2pdf from 'html2pdf.js'
import { ArrowLeft, CheckCircle2, Download, IndianRupee, MoreVertical, Search, Wallet, X } from 'lucide-react'
import { request } from '../services/apiClient'
import { useSuperAdminModuleRefresh } from '../realtime/useSuperAdminModuleRefresh'
import { SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'
import { buildModernPaymentReceiptHtml } from '../components/payments/RecordPayment'
import '../styles/SuperAdminPaymentsPage.css'

const RUPEE = String.fromCharCode(0x20b9)
const money = (value) => `${RUPEE}${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
const amountOf = (payment) => Number(payment?.amount ?? payment?.paidAmount ?? payment?.amountPaid ?? payment?.credit ?? 0)

function feeOf(student) { return Number(student?.finalFee ?? student?.courseAmount ?? student?.totalAmount ?? student?.afterDiscount ?? student?.totalCourseFee ?? 0) }

function amountInWords(value) {
  const amount = Math.floor(Number(value) || 0)
  if (!amount) return 'Zero Rupees Only'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const belowThousand = (number) => {
    let result = ''
    if (number >= 100) { result += `${ones[Math.floor(number / 100)]} Hundred `; number %= 100 }
    if (number >= 20) { result += `${tens[Math.floor(number / 10)]} `; number %= 10 }
    if (number > 0) result += `${ones[number]} `
    return result.trim()
  }
  let remaining = amount
  const parts = []
  const crore = Math.floor(remaining / 10000000); remaining %= 10000000
  const lakh = Math.floor(remaining / 100000); remaining %= 100000
  const thousand = Math.floor(remaining / 1000); remaining %= 1000
  if (crore) parts.push(`${belowThousand(crore)} Crore`)
  if (lakh) parts.push(`${belowThousand(lakh)} Lakh`)
  if (thousand) parts.push(`${belowThousand(thousand)} Thousand`)
  if (remaining) parts.push(belowThousand(remaining))
  return `Rupees ${parts.join(' ')} Only`
}

async function downloadPaymentReceipt(payment = {}, row = {}) {
  const amount = amountOf(payment)
  const branch = row.student.branchRecord || row.student.branch || {}
  const paymentDate = payment.paymentDate || payment.date || payment.createdAt
  const receiptNumber = payment.receiptNumber || payment.id || `Receipt-${row.studentId || 'payment'}`
  const installments = Array.isArray(row.student.installmentSchedule) ? row.student.installmentSchedule : []
  const html = buildModernPaymentReceiptHtml({
    logoUrl: `${window.location.origin}/logo.png`,
    instituteName: branch.instituteName || branch.companyName || 'CISPRO',
    branchAddress: branch.branchAddress || branch.address || row.branchName || '-',
    branchPhone: branch.branchPhone || branch.phone || branch.mobileNumber || '-',
    branchEmail: branch.branchEmail || branch.email || '-',
    studentName: row.studentName || 'Student',
    studentId: row.studentId || '-',
    courseName: row.course || '-',
    batchName: row.branchName || '-',
    studentPhone: row.student.mobileNumber || row.student.phone || '-',
    receiptNumber,
    receiptDate: dateLabel(paymentDate),
    paymentDate: dateLabel(paymentDate),
    paymentFor: payment.payAgainst || `Installment ${payment.installmentNumber || payment.installmentNo || '-'}`,
    paymentMode: payment.paymentMode || payment.mode || payment.paymentMethod || '-',
    transactionReference: payment.transactionReference || payment.referenceNumber || '-',
    collectedBy: payment.collectedByName || payment.collectorName || payment.createdByName || '-',
    notes: payment.notes || '-',
    totalCourseFee: row.total,
    previouslyPaid: Math.max(row.paid - amount, 0),
    previouslyPaidLabel: 'Previously Paid',
    currentPayment: amount,
    totalPaid: row.paid,
    balance: row.balance,
    installments: installments.map((item, index) => ({
      ...item,
      installmentNumber: item.installmentNumber || item.number || index + 1,
      dueDate: dateLabel(item.dueDate || item.date),
      paymentDate: dateLabel(item.paymentDate || item.paidDate || item.paidAt),
    })),
    amountInWords: amountInWords(amount),
    paymentStatus: row.balance <= 0 ? 'Paid' : row.paid > 0 ? 'Partially Paid' : 'Pending',
    compactReceipt: true,
    paymentAlreadyApplied: false,
  })
  const receiptElement = document.createElement('div')
  receiptElement.innerHTML = html
  receiptElement.style.position = 'fixed'
  receiptElement.style.left = '12px'
  receiptElement.style.top = '0'
  receiptElement.style.width = '794px'
  receiptElement.style.zIndex = '-1'
  receiptElement.style.background = '#fff'
  document.body.appendChild(receiptElement)
  try {
    await html2pdf()
    .set({
      margin: 0,
      filename: `Payment_Receipt_${String(receiptNumber).replace(/[^a-z0-9_-]/gi, '-')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#fff' },
      jsPDF: { unit: 'px', format: [794, 1123], orientation: 'portrait' },
    })
    .from(receiptElement.querySelector('.receipt-page'))
      .save()
  } finally {
    receiptElement.remove()
  }
}

function PaymentModalSkeleton({ rows = 3 }) {
  return <div className="super-admin-payment-modal-skeleton" aria-label="Loading payment details"><div className="super-admin-payment-skeleton-summary"><span /><span /><span /></div>{Array.from({ length: rows }, (_, index) => <div className="super-admin-payment-skeleton-row" key={index}><span /><span /><span /><span /></div>)}</div>
}

function PaymentPageSkeleton() {
  return <div className="super-admin-payments-content-skeleton" aria-label="Loading payment data" aria-busy="true">
    <div className="super-admin-payments-summary super-admin-payments-summary-skeleton">
      {Array.from({ length: 3 }, (_, index) => <article key={index}><span /><div><i /><strong /><em /></div></article>)}
    </div>
    <div className="super-admin-payments-table-wrap super-admin-payments-table-skeleton">
      <table><thead><tr>{Array.from({ length: 9 }, (_, index) => <th key={index}><i /></th>)}</tr></thead><tbody>
        {Array.from({ length: 5 }, (_, rowIndex) => <tr key={rowIndex}>{Array.from({ length: 9 }, (_, cellIndex) => <td key={cellIndex}><i /></td>)}</tr>)}
      </tbody></table>
    </div>
  </div>
}

function PaymentDetailsModal({ row, mode, onClose }) {
  const [ledger, setLedger] = useState(null)
  const [loading, setLoading] = useState(mode === 'ledger')
  const [historyLoading, setHistoryLoading] = useState(mode === 'view')
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    if (mode !== 'ledger') return undefined
    let active = true
    request(`/branch-students/${encodeURIComponent(row.student.id)}/ledger`)
      .then((response) => { if (active) setLedger(response?.data || response) })
      .catch(() => { if (active) setLedger({}) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [mode, row.student.id])

  useEffect(() => {
    if (mode !== 'view') return undefined
    const timer = window.setTimeout(() => setHistoryLoading(false), 0)
    return () => window.clearTimeout(timer)
  }, [mode, row.id])

  const payments = row.payments
  const installments = Array.isArray(row.student.installmentSchedule) ? row.student.installmentSchedule : []
  const paymentForInstallment = (number) => payments.find((payment) => (
    Number(payment.installmentNumber || payment.installmentNo) === Number(number) ||
    new RegExp(`installment\\\\s*${number}\\\\b`, 'i').test(String(payment.payAgainst || payment.description || ''))
  ))
  const installmentRows = installments.map((item, index) => {
    const number = item.installmentNumber || item.number || index + 1
    const matchedPayment = paymentForInstallment(number)
    const amount = Number(item.amount || item.totalAmount || item.installmentAmount || 0)
    const paidAmount = Number(item.amountPaid || item.paidAmount || 0)
    const isPaid = paidAmount >= amount && amount > 0
    const isDue = Boolean(matchedPayment) || paidAmount > 0
    return {
      item,
      number,
      amount,
      matchedPayment,
      isPaid,
      status: isPaid ? 'Paid' : isDue ? 'Due' : 'Pending',
    }
  })
  const nextInstallment = installmentRows.find((item) => !item.isPaid)
  const rawEntries = Array.isArray(ledger?.entries) ? ledger.entries : []
  const entries = rawEntries.length ? rawEntries : [
    { date: row.latestPaymentDate, description: 'Course Fee', debit: row.total, credit: 0, balance: row.total },
    ...payments.map((payment, index) => ({
      date: payment.paymentDate || payment.date || payment.createdAt,
      description: payment.description || payment.payAgainst || `${payment.paymentMode || payment.paymentMethod || 'Payment'} payment`,
      debit: 0,
      credit: amountOf(payment),
      balance: Math.max(row.total - payments.slice(0, index + 1).reduce((sum, item) => sum + amountOf(item), 0), 0),
    })),
  ]
  const ledgerDebit = entries.reduce((sum, entry) => sum + Number(entry.debit || 0), 0) || row.total
  const ledgerCredit = entries.reduce((sum, entry) => sum + Number(entry.credit || 0), 0) || row.paid
  const ledgerBalance = Math.max(ledgerDebit - ledgerCredit, 0)
  const paymentStatus = row.balance <= 0 ? 'Fully Paid' : row.paid > 0 ? 'Partially Paid' : 'Pending'
  const handleDownloadReceipt = async (payment = row.payment || payments[0]) => {
    if (isDownloading || !payment) return
    setIsDownloading(true)
    setDownloadError('')
    try { await downloadPaymentReceipt(payment, row) } catch { setDownloadError('Unable to download the receipt. Please try again.') } finally { setIsDownloading(false) }
  }

  return (
    <div className="super-admin-payment-modal-backdrop" role="presentation">
      <section className="super-admin-payment-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <header className="super-admin-payment-modal-header">
          <div className="super-admin-payment-modal-profile">
            <div className="super-admin-payment-avatar">{row.studentName.trim().charAt(0).toUpperCase()}</div>
            <div>
              <p>{mode === 'ledger' ? 'STUDENT LEDGER' : 'PAYMENT HISTORY'}</p>
              <h2>{mode === 'ledger' ? 'Student Ledger' : row.studentName}</h2>
              <span>{mode === 'ledger' ? `${row.studentName} - ${row.studentId} - ${row.course}` : `${row.studentId} - ${row.course} - ${row.branchName}`}</span>
            </div>
          </div>
          <div className="super-admin-payment-modal-header-actions">
            {mode === 'view' ? <><span className={`super-admin-payment-status-badge is-${paymentStatus === 'Fully Paid' ? 'paid' : paymentStatus === 'Partially Paid' ? 'partial' : 'pending'}`}>{paymentStatus}</span><button type="button" className="super-admin-payment-download-button" onClick={() => handleDownloadReceipt()} disabled={isDownloading}>{isDownloading ? <><span className="super-admin-payment-download-spinner" aria-hidden="true" />Downloading...</> : <><Download size={16} />Download Receipt</>}</button></> : null}
            <button type="button" className="super-admin-payment-close" onClick={onClose} aria-label="Close" disabled={isDownloading}><X size={18} /></button>
          </div>
        </header>

        {loading || historyLoading ? <PaymentModalSkeleton rows={mode === 'ledger' ? 5 : 3} /> : (
          <>
            {mode === 'ledger' ? (
              <div className="super-admin-ledger-summary">
                <article><small>Total Debit</small><strong>{money(ledgerDebit)}</strong></article>
                <article><small>Total Credit</small><strong>{money(ledgerCredit)}</strong></article>
                <article className="is-highlight"><small>Outstanding Balance</small><strong>{money(ledgerBalance)}</strong></article>
                <article><small>Entries</small><strong>{entries.length}</strong></article>
              </div>
            ) : (
              <div className="super-admin-payment-modal-summary">
                <article><small>Payment Amount</small><strong>{money(row.total)}</strong><span>Total fee</span></article>
                <article className="is-success"><small>Paid Amount</small><strong>{money(row.paid)}</strong><span>Collected so far</span></article>
                <article className="is-warning"><small>Balance</small><strong>{money(row.balance)}</strong><span>Remaining amount</span></article>
                <article className="is-success"><small>Payment Progress (%)</small><strong>{row.total ? `${Math.round(row.paid / row.total * 1000) / 10}%` : '0%'}</strong><span>Collected against total fee</span></article>
              </div>
            )}

            {mode === 'view' ? (
              <>
                <section className="super-admin-payment-modal-section">
                  <div className="super-admin-payment-section-heading"><h3>Installment Details</h3><p>Each installment shows the due date, payment mode, and status.</p></div>
                  <div className="super-admin-payment-modal-table">
                    <table><thead><tr><th>Installment</th><th>Amount</th><th>Due Date</th><th>Payment Mode</th><th>Paid Date</th><th>Status</th></tr></thead>
                    <tbody>
                      {installmentRows.length ? installmentRows.map(({ item, number, amount, matchedPayment, status }) => (
                        <tr key={item.id || number}>
                          <td><strong>{number}/{installments.length}</strong></td>
                          <td>{money(amount)}</td>
                          <td>{dateLabel(item.dueDate || item.date)}</td>
                          <td>{matchedPayment?.paymentMode || matchedPayment?.paymentMethod || item.paymentMethod || item.paymentMode || '-'}</td>
                          <td>{dateLabel(matchedPayment?.paymentDate || matchedPayment?.date || matchedPayment?.createdAt || item.paidDate || item.paymentDate)}</td>
                          <td><span className={`super-admin-payment-status-badge is-${status.toLowerCase()}`}>{status}</span></td>
                        </tr>
                      )) : <tr><td colSpan="6">No installment details found.</td></tr>}
                    </tbody>
                    </table>
                  </div>
                </section>

                <section className="super-admin-payment-modal-section">
                  <div className="super-admin-payment-section-heading"><h3>Payment History</h3><p>Download any receipt directly from the history rows.</p></div>
                  <div className="super-admin-payment-modal-table">
                    <table><thead><tr><th>Payment Date</th><th>Course</th><th>Amount</th><th>Payment Mode</th><th>Installment Number</th><th>Receipt Download</th><th>Payment Status</th></tr></thead>
                    <tbody>
                      {payments.length ? payments.map((payment, index) => (
                        <tr key={payment.id || index}>
                          <td>{dateLabel(payment.paymentDate || payment.date || payment.createdAt)}</td>
                          <td>{payment.courseName || payment.course || row.course}</td>
                          <td><strong>{money(amountOf(payment))}</strong></td>
                          <td>{payment.paymentMode || payment.mode || payment.paymentMethod || '-'}</td>
                          <td>{payment.installmentNumber || payment.installmentNo || payment.installment || '-'}</td>
                          <td><button type="button" className="super-admin-payment-receipt-link" onClick={() => handleDownloadReceipt(payment)} disabled={isDownloading}>{isDownloading ? <><span className="super-admin-payment-download-spinner" aria-hidden="true" />Downloading...</> : <><Download size={14} />Download</>}</button></td>
                          <td><span className="super-admin-payment-status-badge is-paid">Paid</span></td>
                        </tr>
                      )) : <tr><td colSpan="7">No payment history found.</td></tr>}
                    </tbody>
                    </table>
                  </div>
                </section>

                {nextInstallment ? <section className="super-admin-payment-next-payment">
                  <div><span>Next Payment</span><strong>{money(nextInstallment.amount)}</strong></div>
                  <div><span>Due Date</span><strong>{dateLabel(nextInstallment.item.dueDate || nextInstallment.item.date)}</strong></div>
                  <div><span>Status</span><strong>{paymentStatus}</strong></div>
                </section> : null}
              </>
            ) : (
              <div className="super-admin-ledger-content">
                <div className="super-admin-payment-modal-table">
                  <table><thead><tr><th>Date</th><th>Description</th><th>Debit</th><th>Credit</th><th>Balance</th></tr></thead>
                  <tbody>{entries.length ? entries.map((entry, index) => <tr key={entry.id || index}><td>{dateLabel(entry.paymentDate || entry.date || entry.createdAt || entry.date)}</td><td><strong>{entry.description || entry.payAgainst || 'Payment'}</strong>{entry.paymentMode || entry.paymentMethod ? <small>{entry.paymentMode || entry.paymentMethod}</small> : null}</td><td>{Number(entry.debit || 0) ? money(entry.debit) : '-'}</td><td>{Number(entry.credit || 0) ? money(entry.credit) : '-'}</td><td>{money(entry.balance ?? row.balance)}</td></tr>) : <tr><td colSpan="5">No ledger entries found.</td></tr>}</tbody>
                  </table>
                </div>
                <button type="button" className="super-admin-ledger-close-button" onClick={onClose}>Close</button>
              </div>
            )}
          </>
        )}
        {downloadError ? <p className="super-admin-payment-download-error" role="alert">{downloadError}</p> : null}
      </section>
    </div>
  )
}

export default function SuperAdminPaymentsPage({ students = [], branches = [], studentsLoading = true }) {
  useSuperAdminModuleRefresh([SUPER_ADMIN_MODULE_EVENTS.PAYMENT_CREATED, SUPER_ADMIN_MODULE_EVENTS.PAYMENT_UPDATED, SUPER_ADMIN_MODULE_EVENTS.INSTALLMENT_UPDATED, SUPER_ADMIN_MODULE_EVENTS.ADMISSION_PAYMENT_UPDATED], () => window.dispatchEvent(new Event('cispro:students-changed')))
  const [branchFilter, setBranchFilter] = useState('all'); const [search, setSearch] = useState(''); const [statusFilter, setStatusFilter] = useState('all'); const [showHistory, setShowHistory] = useState(false); const [historySearch, setHistorySearch] = useState(''); const [paymentMode, setPaymentMode] = useState('all'); const [historyPeriod] = useState('all'); const [mainPage, setMainPage] = useState(1); const [historyPage, setHistoryPage] = useState(1); const [selectedPayment, setSelectedPayment] = useState(null); const [openActionMenu, setOpenActionMenu] = useState(null); const [actionMenuPosition, setActionMenuPosition] = useState(null)

  const openPaymentActionMenu = (id, target) => {
    const rect = target?.getBoundingClientRect?.()
    if (!rect) return
    const menuWidth = 150
    const menuHeight = 96
    const gap = 6
    const fitsBelow = rect.bottom + menuHeight + gap <= window.innerHeight - 8
    const top = fitsBelow
      ? rect.bottom + gap
      : Math.max(8, rect.top - menuHeight - gap)
    const left = Math.min(
      Math.max(8, rect.right - menuWidth),
      Math.max(8, window.innerWidth - menuWidth - 8),
    )
    setActionMenuPosition({ top, left })
    setOpenActionMenu(id)
  }
  useEffect(() => {
    if (!openActionMenu) return undefined
    const closeMenu = (event) => {
      if (!event.target.closest('.super-admin-payment-action-cell') && !event.target.closest('.super-admin-payment-action-menu')) {
        setOpenActionMenu(null)
        setActionMenuPosition(null)
      }
    }
    document.addEventListener('click', closeMenu)
    return () => document.removeEventListener('click', closeMenu)
  }, [openActionMenu])
  const paymentRows = useMemo(() => students.filter((student) => Array.isArray(student.payments) && student.payments.length).map((student) => { const payments = student.payments; const paid = payments.reduce((total, payment) => total + amountOf(payment), 0) || Number(student.totalPaid || 0); const total = feeOf(student); const branch = student.branchRecord || student.branch || {}; const latest = payments.reduce((current, payment) => new Date(payment.paymentDate || payment.createdAt || 0) > new Date(current?.paymentDate || current?.createdAt || 0) ? payment : current, null); return { student, payments, paid, total, balance: Math.max(total - paid, 0), latestPaymentDate: latest?.paymentDate || latest?.createdAt, branchName: branch.branchName || student.branchName || '-', branchId: branch.id || branch.branchId || student.branchId || '', course: student.courseName || student.course?.name || '-', studentName: student.studentName || student.name || '-', studentId: student.studentId || student.id || '-' } }), [students])
  const filteredRows = useMemo(() => paymentRows.filter((row) => { const query = search.toLowerCase().trim(); return (branchFilter === 'all' || String(row.branchId) === String(branchFilter)) && (statusFilter === 'all' || (statusFilter === 'paid' ? row.balance <= 0 : row.balance > 0)) && (!query || [row.studentName, row.studentId, row.course, row.branchName].some((value) => String(value).toLowerCase().includes(query))) }), [branchFilter, paymentRows, search, statusFilter])
  const historyRows = useMemo(() => paymentRows.flatMap((row) => row.payments.map((payment, index) => ({ ...row, payment, id: payment.id || `${row.studentId}-${index}`, date: payment.paymentDate || payment.createdAt }))).filter((row) => { const query = historySearch.toLowerCase().trim(); const date = row.date ? new Date(row.date) : null; const today = new Date(); today.setHours(0, 0, 0, 0); return (!query || [row.studentName, row.studentId, row.course, row.branchName].some((value) => String(value).toLowerCase().includes(query))) && (paymentMode === 'all' || String(row.payment.paymentMode || row.payment.paymentMethod || '').toLowerCase() === paymentMode.toLowerCase()) && (historyPeriod === 'all' || (date && (historyPeriod === 'today' ? date.toDateString() === today.toDateString() : date >= new Date(today.getTime() - 6 * 86400000)))) }).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)), [historyPeriod, historySearch, paymentMode, paymentRows])
  const modes = [...new Set(historyRows.map((row) => row.payment.paymentMode || row.payment.paymentMethod).filter(Boolean))]; const size = 5; const mainPages = Math.max(1, Math.ceil(filteredRows.length / size)); const historyPages = Math.max(1, Math.ceil(historyRows.length / size)); const visibleRows = filteredRows.slice((Math.min(mainPage, mainPages) - 1) * size, Math.min(mainPage, mainPages) * size); const visibleHistory = historyRows.slice((Math.min(historyPage, historyPages) - 1) * size, Math.min(historyPage, historyPages) * size)
  const showInitialPaymentSkeleton = studentsLoading && students.length === 0
  if (showInitialPaymentSkeleton) return <section className="super-admin-payments-page"><header className="super-admin-payments-header"><div><p>PAYMENTS</p><h1>Payments</h1><span>Track collections and pending dues across all branches.</span></div></header><PaymentPageSkeleton /></section>
  if (showHistory) return <section className="super-admin-payments-page"><header className="super-admin-payments-header"><div><p>PAYMENTS</p><h1>Payment History</h1><span>View and manage all payment transactions across branches.</span></div><button type="button" className="super-admin-payments-ghost" onClick={() => setShowHistory(false)}><ArrowLeft size={16} />Back to Payments</button></header><div className="super-admin-payments-filters"><input value={historySearch} onChange={(event) => { setHistorySearch(event.target.value); setHistoryPage(1) }} placeholder="Search student, ID or course" /><select value={branchFilter} onChange={(event) => { setBranchFilter(event.target.value); setHistoryPage(1) }}><option value="all">All branches</option>{branches.map((branch) => <option key={branch.id || branch.branchId} value={branch.id || branch.branchId}>{branch.branchName || branch.branchId}</option>)}</select><select value={paymentMode} onChange={(event) => { setPaymentMode(event.target.value); setHistoryPage(1) }}><option value="all">All Payment Modes</option>{modes.map((mode) => <option key={mode} value={mode}>{mode}</option>)}</select></div><div className="super-admin-payments-table-wrap"><table><thead><tr><th>Student ID</th><th>Student</th><th>Branch</th><th>Course</th><th>Amount</th><th>Payment Mode</th><th>Payment Date</th><th>Action</th></tr></thead><tbody>{visibleHistory.length ? visibleHistory.map((row) => <tr key={row.id} className="super-admin-payment-history-row" onClick={() => { setSelectedPayment({ row, mode: 'view' }); setOpenActionMenu(null) }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedPayment({ row, mode: 'view' }); setOpenActionMenu(null) } }} role="button" tabIndex={0}><td>{row.studentId}</td><td><strong>{row.studentName}</strong></td><td>{row.branchName}</td><td>{row.course}</td><td>{money(amountOf(row.payment))}</td><td>{row.payment.paymentMode || row.payment.paymentMethod || '-'}</td><td>{dateLabel(row.date)}</td><td className="super-admin-payment-action-cell" onMouseEnter={(event) => openPaymentActionMenu(row.id, event.currentTarget)}><button type="button" className="super-admin-payment-more-button" aria-label="Open payment actions" aria-expanded={openActionMenu === row.id} onClick={(event) => { event.stopPropagation(); openPaymentActionMenu(row.id, event.currentTarget.parentElement) }}><MoreVertical size={19} /></button>{openActionMenu === row.id && actionMenuPosition ? createPortal(<div className="super-admin-payment-action-menu is-floating" style={{ position: 'fixed', top: `${actionMenuPosition.top}px`, left: `${actionMenuPosition.left}px`, right: 'auto', zIndex: 1000 }}><button type="button" onClick={(event) => { event.stopPropagation(); setSelectedPayment({ row, mode: 'view' }); setOpenActionMenu(null); setActionMenuPosition(null) }}>View</button><button type="button" onClick={(event) => { event.stopPropagation(); setSelectedPayment({ row, mode: 'ledger' }); setOpenActionMenu(null); setActionMenuPosition(null) }}>View Ledger</button></div>, document.body) : null}</td></tr>) : <tr><td colSpan="8" className="super-admin-payments-empty">No payment history found.</td></tr>}</tbody></table></div>{historyRows.length > size ? <div className="super-admin-payments-pagination"><span>Page {Math.min(historyPage, historyPages)} of {historyPages}</span><div><button type="button" disabled={historyPage <= 1} onClick={() => setHistoryPage((page) => page - 1)}>Previous</button><button type="button" disabled={historyPage >= historyPages} onClick={() => setHistoryPage((page) => page + 1)}>Next</button></div></div> : null}{selectedPayment ? <PaymentDetailsModal row={selectedPayment.row} mode={selectedPayment.mode} onClose={() => setSelectedPayment(null)} /> : null}</section>
  const pending = filteredRows.reduce((total, row) => total + row.balance, 0); const today = new Date().toDateString(); const todayPaid = paymentRows.flatMap((row) => row.payments).filter((payment) => new Date(payment.paymentDate || payment.createdAt || 0).toDateString() === today).reduce((total, payment) => total + amountOf(payment), 0)
  return <section className="super-admin-payments-page"><header className="super-admin-payments-header"><div><p>PAYMENTS</p><h1>Payments</h1><span>Track collections and pending dues across all branches.</span></div><button type="button" className="super-admin-payments-primary" onClick={() => setShowHistory(true)}>View History</button></header><div className="super-admin-payments-summary"><article><span><IndianRupee size={20} /></span><div><small>Pending Payments</small><strong>{money(pending)}</strong><em>Total pending amount</em></div></article><article><span><Wallet size={20} /></span><div><small>Today's Payments</small><strong>{money(todayPaid)}</strong><em>Amount collected today</em></div></article><article><span><CheckCircle2 size={20} /></span><div><small>Fully Paid</small><strong>{filteredRows.filter((row) => row.balance <= 0).length}</strong><em>Students cleared in full</em></div></article></div><div className="super-admin-payments-toolbar"><label><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setMainPage(1) }} placeholder="Search student, ID or course" /></label><select value={branchFilter} onChange={(event) => { setBranchFilter(event.target.value); setMainPage(1) }}><option value="all">All branches</option>{branches.map((branch) => <option key={branch.id || branch.branchId} value={branch.id || branch.branchId}>{branch.branchName || branch.branchId}</option>)}</select><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setMainPage(1) }}><option value="all">All students</option><option value="pending">Pending Payments</option><option value="paid">Fully Paid</option></select><span>{filteredRows.length} students</span></div><div className="super-admin-payments-table-wrap"><table><thead><tr><th>Student ID</th><th>Student</th><th>Branch</th><th>Course</th><th>Total Fee</th><th>Paid</th><th>Pending</th><th>Payment Date</th><th>Payment Status</th></tr></thead><tbody>{visibleRows.length ? visibleRows.map((row) => <tr key={row.student.id || row.studentId}><td>{row.studentId}</td><td><strong>{row.studentName}</strong></td><td>{row.branchName}</td><td>{row.course}</td><td>{money(row.total)}</td><td>{money(row.paid)}</td><td>{money(row.balance)}</td><td>{dateLabel(row.latestPaymentDate)}</td><td><span className={`super-admin-payment-status ${row.balance <= 0 ? 'is-paid' : 'is-pending'}`}>{row.balance <= 0 ? 'Fully Paid' : 'Pending'}</span></td></tr>) : <tr><td colSpan="9" className="super-admin-payments-empty">No payment students found.</td></tr>}</tbody></table></div>{filteredRows.length > size ? <div className="super-admin-payments-pagination"><span>Page {Math.min(mainPage, mainPages)} of {mainPages}</span><div><button type="button" disabled={mainPage <= 1} onClick={() => setMainPage((page) => page - 1)}>Previous</button><button type="button" disabled={mainPage >= mainPages} onClick={() => setMainPage((page) => page + 1)}>Next</button></div></div> : null}</section>
}
























