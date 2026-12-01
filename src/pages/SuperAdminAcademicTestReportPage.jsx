import { useEffect, useMemo, useState } from 'react'
import { Download, RefreshCcw, Search } from 'lucide-react'
import { listSuperAdminAcademicTestReport } from '../services/academicTestService'
import '../styles/SuperAdminAcademicTestReportPage.css'

const value = (item) => item == null || item === '' ? '-' : item

function exportExcel(rows) {
  const headers = ['Student Name', 'Student ID', 'Branch', 'Course', 'Batch', 'Academic Test Name', 'Test Date', 'Score', 'Percentage', 'Result', 'Status']
  const escape = (item) => `"${String(item ?? '').replace(/"/g, '""')}"`
  const body = [headers, ...rows.map((row) => [row.studentName, row.studentId, row.branchName, row.course, row.batch, row.academicTestName, row.testDate ? new Date(row.testDate).toLocaleDateString('en-IN') : '-', row.score, row.percentage == null ? '-' : `${row.percentage}%`, row.result || '-', row.status])]
  const blob = new Blob([body.map((line) => line.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'academic-test-report.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function SuperAdminAcademicTestReportPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [branch, setBranch] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 5

  const load = async () => {
    setLoading(true); setError('')
    try { const result = await listSuperAdminAcademicTestReport(); setRows(Array.isArray(result) ? result : []) } catch (nextError) { setError(nextError.message || 'Unable to load Academic Test Report.') } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows.filter((row) => (!query || [row.studentName, row.studentId].some((item) => String(item || '').toLowerCase().includes(query))) && (branch === 'all' || row.branchId === branch))
  }, [branch, rows, search])
  useEffect(() => { setPage(1) }, [branch, search])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  useEffect(() => { if (page > totalPages) setPage(totalPages) }, [page, totalPages])

  return <section className="super-admin-academic-report"><header><div><p>EXAMS &amp; RESULTS</p><h1>Academic Test Report</h1><span>Student-wise Academic Test results across all active branches.</span></div><div className="super-admin-academic-report-actions"><button type="button" onClick={() => exportExcel(filtered)} disabled={!filtered.length}><Download size={16} /> Export Excel</button><button type="button" onClick={() => void load()} disabled={loading}><RefreshCcw size={16} className={loading ? 'is-spinning' : ''} /> Refresh</button></div></header>
    <div className="super-admin-academic-report-filters"><label className="super-admin-academic-report-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student name or ID" /></label><select value={branch} onChange={(event) => setBranch(event.target.value)}><option value="all">All branches</option>{[...new Map(rows.map((row) => [row.branchId, row.branchName])).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
    {error ? <div className="super-admin-academic-report-error">{error}</div> : null}<div className="super-admin-academic-report-table-wrap"><table><thead><tr><th>Student</th><th>Branch</th><th>Course</th><th>Batch</th><th>Academic Test Name</th><th>Test Date</th><th>Score</th><th>Percentage</th><th>Result</th><th>Status</th></tr></thead><tbody>{loading ? <tr><td colSpan="10">Loading Academic Test Report...</td></tr> : visibleRows.length ? visibleRows.map((row, index) => <tr key={`${row.studentId}-${row.batch}-${row.academicTestName}-${(page - 1) * pageSize + index}`}><td><strong>{value(row.studentName)}</strong><small>{value(row.studentId)}</small></td><td>{value(row.branchName)}</td><td>{value(row.course)}</td><td>{value(row.batch)}</td><td>{value(row.academicTestName)}</td><td>{row.testDate ? new Date(row.testDate).toLocaleDateString('en-IN') : '-'}</td><td>{value(row.score)}</td><td>{row.percentage == null ? '-' : `${row.percentage}%`}</td><td><span className={`super-admin-academic-result ${String(row.result || '').toLowerCase()}`}>{value(row.result)}</span></td><td><span className={`super-admin-academic-status ${String(row.status || '').toLowerCase()}`}>{value(row.status)}</span></td></tr>) : <tr><td colSpan="10">No Academic Test records found.</td></tr>}</tbody></table></div>
    {!loading && filtered.length > 0 ? <div className="super-admin-academic-report-pagination"><span>Page {page} of {totalPages} · {filtered.length} records</span><div><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button><button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages}>Next</button></div></div> : null}
  </section>
}
