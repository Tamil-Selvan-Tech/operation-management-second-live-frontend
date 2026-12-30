import { useEffect, useMemo, useState } from 'react'
import { Eye, RefreshCcw, Search, X } from 'lucide-react'
import { listSuperAdminAcademicTestReport } from '../services/academicTestService'
import { useSuperAdminModuleRefresh } from '../realtime/useSuperAdminModuleRefresh'
import { SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'
import '../styles/SuperAdminAcademicTestReportPage.css'

const value = (item) => item == null || item === '' ? '-' : item

export default function SuperAdminAcademicTestReportPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [branch, setBranch] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const pageSize = 5

  const load = async (force = false) => {
    setLoading(true); setError('')
    try { const result = await listSuperAdminAcademicTestReport({ force }); setRows(Array.isArray(result) ? result : []) } catch (nextError) { setError(nextError.message || 'Unable to load Academic Test Report.') } finally { setLoading(false) }
  }
  useSuperAdminModuleRefresh([SUPER_ADMIN_MODULE_EVENTS.EXAM_UPDATED, SUPER_ADMIN_MODULE_EVENTS.EXAM_RESULT_UPDATED], () => load(true))
  useEffect(() => { void load() }, [])

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows.filter((row) => (!query || [row.studentName, row.studentId].some((item) => String(item || '').toLowerCase().includes(query))) && (branch === 'all' || row.branchId === branch))
  }, [branch, rows, search])
  const filtered = useMemo(() => {
    const groups = new Map()
    filteredRows.forEach((row) => {
      const key = [row.studentId, row.branchId, row.course, row.batch].map((item) => String(item || '').trim().toLowerCase()).join('|')
      const current = groups.get(key)
      if (current) current.assessments.push(row)
      else groups.set(key, { ...row, team: row.team || '-', assessments: [row] })
    })
    return [...groups.values()]
  }, [filteredRows])
  useEffect(() => { setPage(1) }, [branch, search])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  useEffect(() => { if (page > totalPages) setPage(totalPages) }, [page, totalPages])

  return <section className="super-admin-academic-report"><header><div><p>EXAMS &amp; RESULTS</p><h1>Academic Test Report</h1><span>Student-wise Academic Test results across all active branches.</span></div><div className="super-admin-academic-report-actions"><button type="button" onClick={() => void load(true)} disabled={loading}><RefreshCcw size={16} className={loading ? 'is-spinning' : ''} /> Refresh</button></div></header>
    <div className="super-admin-academic-report-filters"><label className="super-admin-academic-report-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student name or ID" /></label><select value={branch} onChange={(event) => setBranch(event.target.value)}><option value="all">All branches</option>{[...new Map(rows.map((row) => [row.branchId, row.branchName])).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
    {error ? <div className="super-admin-academic-report-error">{error}</div> : null}<div className="super-admin-academic-report-table-wrap"><table><thead><tr><th>Student</th><th>Branch</th><th>Team</th><th>Course</th><th>Batch</th><th>Academic Test Count</th><th>Action</th></tr></thead><tbody>{loading ? Array.from({ length: pageSize }, (_, index) => <tr className="super-admin-academic-report-skeleton-row" key={`report-skeleton-${index}`}>{Array.from({ length: 7 }, (_, cellIndex) => <td key={`report-skeleton-cell-${index}-${cellIndex}`}><span /></td>)}</tr>) : visibleRows.length ? visibleRows.map((row, index) => <tr key={`${row.studentId}-${row.batch}-${(page - 1) * pageSize + index}`} className="super-admin-academic-report-clickable-row" onClick={() => setSelectedStudent(row)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedStudent(row) } }} role="button" tabIndex={0}><td><strong>{value(row.studentName)}</strong><small>{value(row.studentId)}</small></td><td>{value(row.branchName)}</td><td>{value(row.team)}</td><td>{value(row.course)}</td><td>{value(row.batch)}</td><td>{row.assessments.length}</td><td><button type="button" className="super-admin-academic-view-button" onClick={(event) => { event.stopPropagation(); setSelectedStudent(row) }}><Eye size={15} /> View</button></td></tr>) : <tr><td colSpan="7">No Academic Test records found.</td></tr>}</tbody></table></div>
    {!loading && filtered.length > 0 ? <div className="super-admin-academic-report-pagination"><span>Page {page} of {totalPages} · {filtered.length} records</span><div><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button><button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages}>Next</button></div></div> : null}
    {selectedStudent ? <div className="super-admin-academic-drawer-backdrop" role="presentation"><aside className="super-admin-academic-drawer" role="dialog" aria-modal="true" aria-label="Academic test details"><header><div><p>ACADEMIC TEST DETAILS</p><h2>{value(selectedStudent.studentName)}</h2><span>{value(selectedStudent.studentId)} · {value(selectedStudent.course)} · {value(selectedStudent.branchName)}</span></div><button type="button" onClick={() => setSelectedStudent(null)} aria-label="Close"><X size={20} /></button></header><div className="super-admin-academic-drawer-meta"><div><small>Batch</small><strong>{value(selectedStudent.batch)}</strong></div><div><small>Academic Tests</small><strong>{selectedStudent.assessments.length}</strong></div></div><div className="super-admin-academic-detail-table-wrap"><table><thead><tr><th>Academic Test</th><th>Date</th><th>Score</th><th>Percentage</th><th>Result</th><th>Status</th></tr></thead><tbody>{selectedStudent.assessments.map((assessment, index) => <tr key={`${assessment.academicTestName}-${assessment.testDate}-${index}`}><td>{value(assessment.academicTestName)}</td><td>{assessment.testDate ? new Date(assessment.testDate).toLocaleDateString('en-IN') : '-'}</td><td>{value(assessment.score)}</td><td>{assessment.percentage == null ? '-' : `${assessment.percentage}%`}</td><td><span className={`super-admin-academic-result ${String(assessment.result || '').toLowerCase()}`}>{value(assessment.result)}</span></td><td><span className={`super-admin-academic-status ${String(assessment.status || '').toLowerCase()}`}>{value(assessment.status)}</span></td></tr>)}</tbody></table></div></aside></div> : null}
  </section>
}
