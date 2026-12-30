import { useEffect, useMemo, useState } from 'react'
import { Check, Download, Search, X } from 'lucide-react'
import { createBranchCourse, deleteBranchCourse, listAllBranchCourses, updateBranchCourse } from '../services/branchCourseService'
import { listBranchInstallmentTemplates } from '../services/branchInstallmentTemplateService'
import { useSuperAdminModuleRefresh } from '../realtime/useSuperAdminModuleRefresh'
import { SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'
import { CourseExcelUpload } from '../components/CourseExcelUpload'
import '../styles/SuperAdminCoursesPage.css'

const RUPEE = String.fromCharCode(0x20b9)
const money = (value) => `${RUPEE}${Number(value || 0).toLocaleString('en-IN')}`
function CourseTableSkeleton() {
  return Array.from({ length: 5 }, (_, index) => <tr className="super-admin-course-skeleton-row" key={`course-skeleton-${index}`} aria-hidden="true">{Array.from({ length: 7 }, (_, cellIndex) => <td key={cellIndex}><span /></td>)}</tr>)
}
function planAmountsForFee(plan, finalFee) {
  const source = (plan?.installments || []).map((amount) => Number(amount || 0))
  const sourceTotal = source.reduce((sum, amount) => sum + amount, 0)
  const target = Math.max(Math.round(Number(finalFee || 0)), 0)
  if (!source.length || !sourceTotal) {
    const count = Math.max(Number(plan?.installmentCount || 1), 1)
    if (count === 1) return [target]
    const base = Math.floor(target / count)
    return Array.from({ length: count }, (_, index) => index === count - 1 ? target - (base * (count - 1)) : base)
  }
  if (!target) return source.map(() => 0)
  const scaled = source.map((amount, index) => index === source.length - 1 ? 0 : Math.round(target * amount / sourceTotal))
  scaled[scaled.length - 1] = Math.max(target - scaled.slice(0, -1).reduce((sum, amount) => sum + amount, 0), 0)
  return scaled
}

function courseCodeParts(value) {
  const code = String(value || '')
  const match = code.match(/^(.*?)(\\d+)$/)
  return { prefix: match?.[1] || code, sequence: match?.[2] || '' }
}

function nextCourseCode(branch, courses) {
  const branchCode = String(branch?.branchId || branch?.id || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  const branchPrefix = branchCode.replace(/\d{3}$/, '')
  const prefix = `${branchPrefix ? (branchPrefix.startsWith('CIS') ? branchPrefix : `CIS${branchPrefix}`) : 'CIS'}COU`
  const branchCourses = courses.filter((course) => String(course.branchId || '') === String(branch?.id || branch?.branchId || ''))
  const maxSequence = branchCourses.reduce((max, course) => {
    const code = String(course.courseCode || '').replace(/[^A-Z0-9]/g, '').toUpperCase()
    const match = code.match(new RegExp(`^${prefix}(\\d+)$`))
    return match ? Math.max(max, Number(match[1]) || 0) : max
  }, 0)
  return `${prefix}${String(maxSequence + 1).padStart(3, '0')}`
}

export default function SuperAdminCoursesPage({ branches = [], onManageBranch }) {
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewCourse, setViewCourse] = useState(null)
  const [deleteCourseCandidate, setDeleteCourseCandidate] = useState(null)
  const [deletingCourse, setDeletingCourse] = useState(false)
  const [editingCourseId, setEditingCourseId] = useState('')
  const [editingCoursePlans, setEditingCoursePlans] = useState([])
  const [viewCourseTab, setViewCourseTab] = useState('basic')
  const [expandedViewModuleIds, setExpandedViewModuleIds] = useState([])
  const [expandedViewPlanIds, setExpandedViewPlanIds] = useState([])
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false)
  const [isExcelUploadOpen, setIsExcelUploadOpen] = useState(false)
  const [savingCourse, setSavingCourse] = useState(false)
  const [addCourseStep, setAddCourseStep] = useState(1)
  const [courseModules, setCourseModules] = useState([])
  const [paymentPlan, setPaymentPlan] = useState({ name: 'Standard Payment Plan', installmentCount: '1' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [activeModuleIndex, setActiveModuleIndex] = useState(null)
  const [selectedModuleIndex, setSelectedModuleIndex] = useState(0)
  const [moduleNameDraft, setModuleNameDraft] = useState('')
  const [submoduleDraft, setSubmoduleDraft] = useState('')
  const [editingSubmoduleIndex, setEditingSubmoduleIndex] = useState(null)
  const [moduleEditorStage, setModuleEditorStage] = useState('closed')
  const [installmentPlans, setInstallmentPlans] = useState([])
  const [selectedPlanIds, setSelectedPlanIds] = useState([])
  const [paymentPlansOpen, setPaymentPlansOpen] = useState(false)
  const [openPlanId, setOpenPlanId] = useState(null)
  const [loadingInstallmentPlans, setLoadingInstallmentPlans] = useState(false)
  const [courseForm, setCourseForm] = useState({ courseCode: '', name: '', courseType: '', mode: 'Offline', duration: '', hours: '', actualFees: '', registrationFees: '', discount: '', academicTestCount: '1', status: 'Active' })
  const pageSize = 5
  useSuperAdminModuleRefresh([SUPER_ADMIN_MODULE_EVENTS.COURSE_UPDATED, SUPER_ADMIN_MODULE_EVENTS.COURSE_ASSIGNED], async () => {
    const result = await listAllBranchCourses({ allBranches: true, limit: 100 })
    setCourses(Array.isArray(result?.data) ? result.data : [])
  })

  useEffect(() => {
    document.querySelectorAll('.super-admin-course-info').forEach((info) => {
      info.setAttribute('role', 'button')
      info.setAttribute('tabindex', '0')
      info.setAttribute('aria-label', 'Standard Course Fee information')
    })
    const closeTooltip = (event) => {
      if (event.target?.closest?.('.super-admin-course-info') || event.target?.closest?.('.super-admin-course-info-tooltip')) return
      document.querySelectorAll('.super-admin-course-info-tooltip').forEach((tooltip) => tooltip.remove())
    }
    const toggleTooltip = (event) => {
      const info = event.target?.closest?.('.super-admin-course-info')
      if (!info) return
      event.stopPropagation()
      const parent = info.parentElement
      const existing = parent?.querySelector('.super-admin-course-info-tooltip')
      if (existing) {
        existing.remove()
        return
      }
      const tooltip = document.createElement('span')
      tooltip.className = 'super-admin-course-info-tooltip'
      tooltip.setAttribute('role', 'tooltip')
      tooltip.textContent = 'The original course fee before discount or special pricing.'
      parent?.appendChild(tooltip)
    }
    const handleInfoKeyDown = (event) => {
      const info = event.target?.closest?.('.super-admin-course-info')
      if (!info || !['Enter', ' '].includes(event.key)) return
      event.preventDefault()
      info.click()
    }
    document.addEventListener('click', toggleTooltip)
    document.addEventListener('click', closeTooltip)
    document.addEventListener('keydown', handleInfoKeyDown)
    return () => {
      document.removeEventListener('click', toggleTooltip)
      document.removeEventListener('click', closeTooltip)
      document.removeEventListener('keydown', handleInfoKeyDown)
      document.querySelectorAll('.super-admin-course-info-tooltip').forEach((tooltip) => tooltip.remove())
    }
  }, [])

  useEffect(() => {
    let active = true
    listAllBranchCourses({ allBranches: true, limit: 100 })
      .then((result) => { if (active) setCourses(Array.isArray(result?.data) ? result.data : []) })
      .catch((nextError) => { if (active) setError(nextError?.message || 'Unable to load courses.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const refreshAfterImport = async () => {
      try {
        const result = await listAllBranchCourses({ allBranches: true, limit: 100 })
        setCourses(Array.isArray(result?.data) ? result.data : [])
      } catch (nextError) {
        setError(nextError?.message || 'Unable to refresh imported courses.')
      }
    }
    window.addEventListener('cispro:course-import-completed', refreshAfterImport)
    return () => window.removeEventListener('cispro:course-import-completed', refreshAfterImport)
  }, [])

  const branchOptions = useMemo(() => {
    const map = new Map()
    branches.forEach((branch) => map.set(String(branch.id || branch.branchId), branch.branchName || branch.branchId))
    courses.forEach((course) => map.set(String(course.branchId), course.branch?.branchName || course.branchId))
    return [...map.entries()].filter(([id]) => id && id !== 'undefined')
  }, [branches, courses])
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return courses.filter((course) => {
      const branchId = String(course.branchId || '')
      const status = String(course.status || 'ACTIVE').toLowerCase()
      return (branchFilter === 'all' || branchId === branchFilter) &&
        (statusFilter === 'all' || status === statusFilter) &&
        (!query || [course.courseCode, course.name, course.courseType, course.branch?.branchName].some((value) => String(value || '').toLowerCase().includes(query)))
    })
  }, [branchFilter, courses, search, statusFilter])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const selectedBranch = branches.find((branch) => String(branch.id || branch.branchId) === String(branchFilter))
  const openSelectedBranch = () => {
    setError('')
    setBranchFilter('all')
    setIsExcelUploadOpen(true)
  }
  const openAddCourse = () => {
    setError('')
    setBranchFilter('all')
    setEditingCourseId('')
    setEditingCoursePlans([])
    setCourseForm({ courseCode: '', name: '', courseType: '', mode: 'Offline', duration: '', hours: '', actualFees: '', registrationFees: '', discount: '', academicTestCount: '1', status: 'Active' })
    setFieldErrors({})
    setCourseModules([])
    setActiveModuleIndex(null)
    setModuleNameDraft('')
    setSubmoduleDraft('')
    setModuleEditorStage('closed')
    setPaymentPlan({ name: 'Standard Payment Plan', installmentCount: '1' })
    setInstallmentPlans([])
    setSelectedPlanIds([])
    setPaymentPlansOpen(false)
    setOpenPlanId(null)
    setAddCourseStep(1)
    setIsAddCourseOpen(true)
  }
  const openEditCourse = (course) => {
    const branch = branches.find((item) => String(item.id || item.branchId) === String(course.branchId)) || course.branch
    if (!branch) { setError('Branch details not found for this course.'); return }
    const models = Array.isArray(course.modules) ? course.modules : Array.isArray(course.models) ? course.models : []
    const plans = Array.isArray(course.paymentPlans) ? course.paymentPlans : course.installmentTemplate ? [course.installmentTemplate] : []
    setEditingCourseId(course.id)
    setEditingCoursePlans(plans)
    setBranchFilter(String(branch.id || branch.branchId))
    setCourseForm({ courseCode: course.courseCode || '', name: course.name || '', courseType: course.courseType || '', mode: course.mode || 'Offline', duration: String(course.duration || ''), hours: String(course.hours || ''), actualFees: String(course.actualFees ?? ''), registrationFees: String(course.registrationFees ?? ''), discount: String(course.discount ?? ''), academicTestCount: String(course.academicTestCount || 1), status: course.status || 'Active' })
    setCourseModules(models.map((module) => ({ name: module.name || module.title || '', submodules: (module.submodules || module.submodels || []).map((submodule) => submodule.title || submodule.name || String(submodule)) })))
    setSelectedPlanIds(plans.map((plan) => String(plan.templateId || plan.id || '')).filter(Boolean))
    setPaymentPlan({ name: plans[0]?.templateName || plans[0]?.planName || 'Standard Payment Plan', installmentCount: String(plans[0]?.installmentCount || 1) })
    setFieldErrors({})
    setError('')
    setAddCourseStep(1)
    setModuleEditorStage('closed')
    setIsAddCourseOpen(true)
  }
  const confirmDeleteCourse = async () => {
    if (!deleteCourseCandidate?.id || deletingCourse) return
    setDeletingCourse(true)
    try {
      await deleteBranchCourse(deleteCourseCandidate.id, deleteCourseCandidate.branchId)
      setCourses((current) => current.filter((course) => course.id !== deleteCourseCandidate.id))
      setDeleteCourseCandidate(null)
    } catch (nextError) {
      setError(nextError?.body?.message || nextError?.message || 'Unable to delete course.')
    } finally {
      setDeletingCourse(false)
    }
  }
  const startAddModule = () => {
    setActiveModuleIndex(null)
    setModuleNameDraft('')
    setSubmoduleDraft('')
    setModuleEditorStage('module')
  }
  const continueModule = () => {
    if (!moduleNameDraft.trim()) {
      setFieldErrors((current) => ({ ...current, moduleName: 'This field is required.' }))
      setError('')
      return
    }
    setFieldErrors((current) => ({ ...current, moduleName: '' }))
    setError('')
    setModuleEditorStage('submodules')
  }
  const addDraftSubmodules = () => {
    const names = [...new Set(submoduleDraft.split(/\r?\n/).map((name) => name.trim()).filter(Boolean))]
    if (!names.length) {
      setFieldErrors((current) => ({ ...current, submodules: 'This field is required.' }))
      setError('')
      return
    }
    setFieldErrors((current) => ({ ...current, submodules: '' }))
    const currentNames = activeModuleIndex == null ? [] : (courseModules[activeModuleIndex]?.submodules || [])
    const merged = editingSubmoduleIndex == null
      ? [...new Set([...currentNames, ...names])]
      : currentNames.map((name, index) => index === editingSubmoduleIndex ? names[0] : name)
    if (activeModuleIndex == null) {
      setCourseModules((current) => [...current, { name: moduleNameDraft.trim(), submodules: merged }])
      setActiveModuleIndex(courseModules.length)
    } else {
      setCourseModules((current) => current.map((module, index) => index === activeModuleIndex ? { ...module, submodules: merged } : module))
    }
    setSubmoduleDraft('')
    setEditingSubmoduleIndex(null)
    setError('')
  }
  const saveModule = () => {
    if (!moduleNameDraft.trim()) {
      setFieldErrors((current) => ({ ...current, moduleName: 'This field is required.' }))
      setError('')
      return
    }
    const currentNames = activeModuleIndex == null ? [] : (courseModules[activeModuleIndex]?.submodules || [])
    if (!currentNames.length) {
      setFieldErrors((current) => ({ ...current, submodules: 'This field is required.' }))
      setError('')
      return
    }
    if (activeModuleIndex == null) {
      setCourseModules((current) => [...current, { name: moduleNameDraft.trim(), submodules: currentNames }])
    } else {
      setCourseModules((current) => current.map((module, index) => index === activeModuleIndex ? { ...module, name: moduleNameDraft.trim(), submodules: currentNames } : module))
    }
    setModuleEditorStage('closed')
    setSelectedModuleIndex(activeModuleIndex == null ? Math.max(courseModules.length - 1, 0) : activeModuleIndex)
    setActiveModuleIndex(null)
    setModuleNameDraft('')
    setSubmoduleDraft('')
    setEditingSubmoduleIndex(null)
    setError('')
  }

  const saveCourse = async (event) => {
    event.preventDefault()
    if (addCourseStep !== 3) return
    if (!courseForm.courseType || !courseForm.name || !courseForm.mode || Number(courseForm.duration) <= 0 || Number(courseForm.hours) <= 0 || Number(courseForm.actualFees) < 0 || Number(courseForm.registrationFees) < 0 || Number(courseForm.academicTestCount) < 1) {
      setError('Please complete all required Basic Details fields.')
      setAddCourseStep(1)
      return
    }
    if (!courseModules.length || courseModules.some((module) => !module.name.trim() || !module.submodules.length || module.submodules.some((name) => !name.trim()))) {
      setError('Each module must have a name and at least one submodule.')
      setAddCourseStep(2)
      return
    }
    if (Number(paymentPlan.installmentCount) < 1) {
      setError('Please enter a valid installment count.')
      setAddCourseStep(3)
      return
    }
    if (!selectedPlanIds.length) {
      setError('Please select at least one payment plan.')
      setAddCourseStep(3)
      return
    }
    setSavingCourse(true)
    setError('')
    try {
      const installmentCount = Number(paymentPlan.installmentCount)
      const finalFee = Math.max(Number(courseForm.actualFees || 0) + Number(courseForm.registrationFees || 0) - Number(courseForm.discount || 0), 0)
      const payload = {
        ...courseForm,
        branchId: selectedBranch.id || selectedBranch.branchId,
        duration: Number(courseForm.duration),
        hours: Number(courseForm.hours),
        actualFees: Number(courseForm.actualFees),
        registrationFees: Number(courseForm.registrationFees),
        discount: Number(courseForm.discount || 0),
        academicTestCount: Number(courseForm.academicTestCount),
        status: courseForm.status,
        paymentPlans: installmentPlans.filter((plan) => selectedPlanIds.includes(String(plan.id))).map((plan) => ({
          type: plan.planType || 'custom',
          templateId: plan.id,
          templateName: plan.templateName,
          installmentCount: Number(plan.installmentCount || installmentCount),
          installments: planAmountsForFee(plan, finalFee),
          dueRule: plan.dueRule || 'Admission',
        })),
        models: courseModules.map((module) => ({ title: module.name, submodules: module.submodules.map((name) => ({ title: name })) })),
      }
      const saved = editingCourseId ? await updateBranchCourse(editingCourseId, payload) : await createBranchCourse(payload)
      setCourses((current) => editingCourseId
        ? current.map((course) => course.id === editingCourseId ? { ...course, ...saved, branch: saved.branch || selectedBranch } : course)
        : [{ ...saved, branch: saved.branch || selectedBranch }, ...current])
      setIsAddCourseOpen(false)
    } catch (nextError) {
      setError(nextError?.body?.message || nextError?.message || 'Unable to create course.')
    } finally {
      setSavingCourse(false)
    }
  }
  const goToNextCourseStep = () => {
    if (addCourseStep === 1) {
      const requiredFields = [
        ['courseType', 'Course Type'],
        ['name', 'Course Name'],
        ['mode', 'Mode'],
        ['duration', 'Duration (Months)'],
        ['hours', 'Hours'],
        ['actualFees', 'Standard Course Fee'],
        ['registrationFees', 'Registration Fee'],
        ['academicTestCount', 'Academic Test Count'],
      ]
      const missingFields = requiredFields.filter(([field]) => !String(courseForm[field] ?? '').trim())
      const nextErrors = Object.fromEntries(missingFields.map(([field]) => [field, 'This field is required.']))
      setFieldErrors(nextErrors)
      if (missingFields.length) {
        setError('')
        return
      }
      if (Number(courseForm.duration) <= 0) { setError('Duration must be greater than zero.'); return }
      if (Number(courseForm.hours) <= 0) { setError('Hours must be greater than zero.'); return }
      if (Number(courseForm.academicTestCount) < 1) { setError('Academic Test Count must be at least 1.'); return }
    }
    if (addCourseStep === 2) {
      if (!courseModules.length) { setError('At least one module is required.'); return }
      const invalidModule = courseModules.find((module) => !module.name.trim() || !module.submodules.length || module.submodules.some((name) => !name.trim()))
      if (invalidModule) { setError('Module Name / Submodule Name: This field is required.'); return }
    }
    setError('')
    setFieldErrors({})
    setAddCourseStep((step) => Math.min(3, step + 1))
  }


  const downloadCourses = () => {
    const headers = ['Course Code', 'Course Name', 'Branch', 'Type', 'Mode', 'Duration', 'Hours', 'Final Fee', 'Status']
    const rows = filtered.map((course) => [
      course.courseCode, course.name, course.branch?.branchName || course.branchId, course.courseType,
      course.mode, course.duration, course.hours, course.afterDiscount, course.status,
    ])
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'super-admin-courses.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    if (moduleEditorStage !== 'submodules') return

    const textarea = document.querySelector('.super-admin-course-submodule-editor textarea')
    if (textarea) textarea.placeholder = ['HTML Basics', 'CSS Basics', 'JavaScript'].join('\n')

    const cleanups = []
    document.querySelectorAll('.super-admin-course-saved-list span').forEach((item, index) => {
      const text = item.textContent || ''
      const name = courseModules[activeModuleIndex]?.submodules?.[index] || item.dataset.submoduleName || text.replace(/^\S+\s+/, '').replace(/EditDelete$/, '')
      item.dataset.submoduleName = name
      item.textContent = name
      item.classList.add('super-admin-course-saved-submodule')

      const editButton = document.createElement('button')
      editButton.type = 'button'
      editButton.textContent = 'Edit'
      editButton.title = 'Edit submodule'
      editButton.setAttribute('aria-label', 'Edit submodule')
      editButton.className = 'super-admin-course-saved-submodule-edit'
      const edit = () => {
        setEditingSubmoduleIndex(index)
        setSubmoduleDraft(courseModules[activeModuleIndex]?.submodules?.[index] || name)
      }
      editButton.addEventListener('click', edit)

      const deleteButton = document.createElement('button')
      deleteButton.type = 'button'
      deleteButton.textContent = 'Delete'
      deleteButton.title = 'Delete submodule'
      deleteButton.setAttribute('aria-label', 'Delete submodule')
      deleteButton.className = 'super-admin-course-saved-submodule-delete'
      const remove = () => setCourseModules((current) => current.map((module, moduleIndex) => moduleIndex === activeModuleIndex
        ? { ...module, submodules: module.submodules.filter((_, submoduleIndex) => submoduleIndex !== index) }
        : module))
      deleteButton.addEventListener('click', remove)

      item.append(editButton, deleteButton)
      cleanups.push(() => { editButton.removeEventListener('click', edit); deleteButton.removeEventListener('click', remove) })
    })

    const title = document.querySelector('.super-admin-course-editor-title')
    if (title && activeModuleIndex != null && !title.querySelector('input')) {
      const heading = title.querySelector('strong')
      if (heading) heading.textContent = 'Module Name'
      const input = document.createElement('input')
      input.type = 'text'
      input.value = moduleNameDraft
      input.className = 'super-admin-course-module-name-edit'
      const updateName = (event) => setModuleNameDraft(event.target.value)
      input.addEventListener('change', updateName)
      title.insertBefore(input, title.querySelector('span'))
      cleanups.push(() => input.removeEventListener('change', updateName))
    }

    return () => cleanups.forEach((cleanup) => cleanup())
  }, [activeModuleIndex, courseModules, moduleEditorStage, moduleNameDraft])

  useEffect(() => {
    if (moduleEditorStage !== 'closed') return
    const cleanups = []
    document.querySelectorAll('.super-admin-course-submodule-item').forEach((row, index) => {
      const editButton = [...row.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Edit')
      if (!editButton) return
      const edit = () => {
        setActiveModuleIndex(selectedModuleIndex)
        setModuleNameDraft(courseModules[selectedModuleIndex]?.name || '')
        setEditingSubmoduleIndex(index)
        setSubmoduleDraft(courseModules[selectedModuleIndex]?.submodules?.[index] || '')
        setModuleEditorStage('submodules')
      }
      editButton.addEventListener('click', edit)
      cleanups.push(() => editButton.removeEventListener('click', edit))
    })
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [courseModules, moduleEditorStage, selectedModuleIndex])

  useEffect(() => {
    if (addCourseStep !== 2) return
    const cleanups = []
    const addFieldError = (selector, key) => {
      const field = document.querySelector(selector)
      if (!field) return
      const label = field.closest('label')
      if (!label) return
      label.classList.toggle('has-error', Boolean(fieldErrors[key]))
      label.querySelector('.super-admin-course-inline-field-error')?.remove()
      if (fieldErrors[key]) {
        const message = document.createElement('small')
        message.className = 'super-admin-course-inline-field-error'
        message.textContent = fieldErrors[key]
        label.append(message)
      }
      const clear = () => setFieldErrors((current) => ({ ...current, [key]: '' }))
      field.addEventListener('change', clear)
      cleanups.push(() => field.removeEventListener('change', clear))
    }
    addFieldError('.super-admin-course-module-editor input', 'moduleName')
    addFieldError('.super-admin-course-submodule-editor textarea', 'submodules')
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [addCourseStep, fieldErrors, moduleEditorStage])

  useEffect(() => {
    if (!isAddCourseOpen) return
    const backdrop = document.querySelector('.super-admin-course-view-backdrop')
    if (!backdrop) return
    const blockOutsideClose = (event) => {
      if (event.target === backdrop) event.stopPropagation()
    }
    backdrop.addEventListener('click', blockOutsideClose)
    return () => backdrop.removeEventListener('click', blockOutsideClose)
  }, [isAddCourseOpen])

  useEffect(() => {
    if (!viewCourse) return
    const backdrop = document.querySelector('.super-admin-course-view-backdrop')
    const modal = backdrop?.querySelector('.super-admin-course-view-modal')
    if (!backdrop || !modal) return
    backdrop.classList.add('is-course-drawer')

    const create = (tag, className, text = '') => {
      const element = document.createElement(tag)
      if (className) element.className = className
      if (text) element.textContent = text
      return element
    }
    const branchName = viewCourse.branch?.branchName || viewCourse.branchName || viewCourse.branchId || '-'
    const modules = Array.isArray(viewCourse.modules) ? viewCourse.modules : []
    const plans = Array.isArray(viewCourse.paymentPlans) && viewCourse.paymentPlans.length
      ? viewCourse.paymentPlans
      : viewCourse.installmentTemplate ? [viewCourse.installmentTemplate] : []
    const finalFee = Number(viewCourse.afterDiscount ?? viewCourse.actualFees ?? 0)

    modal.replaceChildren()
    const close = create('button', 'super-admin-course-view-close', '×')
    close.type = 'button'
    close.setAttribute('aria-label', 'Close course details')
    close.addEventListener('click', (event) => {
      event.stopPropagation()
      setViewCourse(null)
    })
    const header = create('header', 'super-admin-course-drawer-header')
    const titleBlock = create('div')
    titleBlock.append(create('p', '', 'COURSE DETAILS'), create('h2', '', viewCourse.name || '-'), create('span', '', viewCourse.courseCode || '-'), create('small', 'super-admin-course-drawer-branch-name', `Branch: ${branchName}`))
    const status = create('span', `super-admin-course-drawer-status is-${String(viewCourse.status || 'ACTIVE').toLowerCase()}`, `• ${viewCourse.status || 'ACTIVE'}`)
    const editButton = create('button', 'super-admin-course-drawer-edit-button', 'Edit Course')
    editButton.type = 'button'
    editButton.addEventListener('click', (event) => {
      event.stopPropagation()
      setViewCourse(null)
      openEditCourse(viewCourse)
    })
    header.append(titleBlock, status, editButton)
    modal.append(close, header)

    const tabs = create('nav', 'super-admin-course-drawer-tabs')
    const tabItems = [['basic', 'Basic Details'], ['modules', 'Modules & Submodules'], ['payment', 'Payment Plan']]
    tabItems.forEach(([key, label]) => {
      const tab = create('button', viewCourseTab === key ? 'is-active' : '', label)
      tab.type = 'button'
      tab.addEventListener('click', () => setViewCourseTab(key))
      tabs.append(tab)
    })
    modal.append(tabs)

    const content = create('div', 'super-admin-course-drawer-content')
    if (viewCourseTab === 'basic') {
      const table = create('div', 'super-admin-course-drawer-details')
      const detailItems = [['Course Type', viewCourse.courseType], ['Mode', viewCourse.mode], ['Duration', viewCourse.duration ? `${viewCourse.duration} months` : '-'], ['Hours', viewCourse.hours ? `${viewCourse.hours} hours` : '-'], ['Standard Course Fee', money(viewCourse.actualFees)], ['Registration Fee', money(viewCourse.registrationFees)], ['Default Discount', money(viewCourse.discount)], ['Final Fee', money(finalFee)], ['Branch Name', branchName]]
      detailItems.forEach(([label, value]) => {
        const row = create('div')
        row.append(create('strong', '', label), create('span', '', value || '-'))
        table.append(row)
      })
      content.append(table)
    }
    if (viewCourseTab === 'modules') {
      content.append(create('p', 'super-admin-course-drawer-section-kicker', 'MODULES & SUBMODULES'), create('h3', '', `${modules.length} Total Modules`))
      const list = create('div', 'super-admin-course-drawer-module-list')
      modules.forEach((module, index) => {
        const card = create('article', 'super-admin-course-drawer-module-card')
        const moduleId = String(module.id || module.name || module.title || index)
        const submodules = module.submodules || module.submodels || []
        const isExpanded = expandedViewModuleIds.includes(moduleId)
        const moduleHeader = create('button', 'super-admin-course-drawer-module-trigger')
        moduleHeader.type = 'button'
        const moduleCopy = create('span')
        moduleCopy.append(create('div', 'super-admin-course-drawer-module-heading', `MODULE ${index + 1}`), create('strong', '', module.name || module.title || `Module ${index + 1}`), create('small', '', `${submodules.length} submodules`))
        moduleHeader.append(moduleCopy, create('span', 'super-admin-course-drawer-module-arrow', isExpanded ? '⌃' : '›'))
        moduleHeader.addEventListener('click', () => setExpandedViewModuleIds((current) => current.includes(moduleId) ? current.filter((id) => id !== moduleId) : [...current, moduleId]))
        card.append(moduleHeader)
        if (isExpanded) submodules.forEach((submodule, subIndex) => card.append(create('div', 'super-admin-course-drawer-submodule', `${String(subIndex + 1).padStart(2, '0')}  ${submodule.title || submodule.name || submodule}`)))
        list.append(card)
      })
      if (!modules.length) list.append(create('div', 'super-admin-course-payment-plan-empty', 'No modules found'))
      content.append(list)
    }
    if (viewCourseTab === 'payment') {
      const fee = create('div', 'super-admin-course-drawer-final-fee')
      fee.append(create('span', '', 'FINAL FEE'), create('strong', '', money(finalFee)))
      content.append(fee)
      const list = create('div', 'super-admin-course-drawer-plan-list')
      plans.forEach((plan, planIndex) => {
        const card = create('article', 'super-admin-course-drawer-plan-card')
        const planId = String(plan.id || plan.templateId || plan.templateName || `plan-${planIndex}`)
        const amounts = planAmountsForFee(plan, finalFee)
        const isExpanded = expandedViewPlanIds.includes(planId)
        const planHeader = create('button', 'super-admin-course-drawer-plan-trigger')
        planHeader.type = 'button'
        const planCopy = create('span')
        planCopy.append(create('strong', '', plan.templateName || plan.planName || 'Payment Plan'), create('small', '', 'INSTALLMENT PLAN'))
        planHeader.append(planCopy, create('span', 'super-admin-course-drawer-plan-arrow', isExpanded ? '⌃' : '›'))
        planHeader.addEventListener('click', () => setExpandedViewPlanIds((current) => current.includes(planId) ? current.filter((id) => id !== planId) : [...current, planId]))
        card.append(planHeader)
        if (isExpanded) {
          card.append(create('span', 'super-admin-course-drawer-plan-due-rule', plan.dueRule || 'Admission'))
          card.append(create('div', 'super-admin-course-drawer-plan-count', `${amounts.length || plan.installmentCount || 1} Installment${(amounts.length || plan.installmentCount || 1) > 1 ? 's' : ''}`))
          const rows = create('div', 'super-admin-course-drawer-plan-rows')
          amounts.forEach((amount, index) => { const row = create('div'); row.append(create('span', '', `Installment ${index + 1}`), create('b', '', money(amount))); rows.append(row) })
          const total = amounts.reduce((sum, amount) => sum + Number(amount || 0), 0)
          const totalRow = create('div', 'is-total'); totalRow.append(create('span', '', 'Total'), create('b', '', money(total))); rows.append(totalRow)
          card.append(rows)
        }
        list.append(card)
      })
      if (!plans.length) list.append(create('div', 'super-admin-course-payment-plan-empty', 'No payment plans found'))
      content.append(list)
    }
    modal.append(content)
    content.scrollTop = 0
    const blockOutsideClose = (event) => {
      if (event.target === backdrop) event.stopPropagation()
    }
    backdrop.addEventListener('click', blockOutsideClose)
    return () => {
      backdrop.removeEventListener('click', blockOutsideClose)
      backdrop.classList.remove('is-course-drawer')
    }
  }, [expandedViewModuleIds, expandedViewPlanIds, viewCourse, viewCourseTab])

  useEffect(() => {
    const rows = document.querySelectorAll('.super-admin-courses-table-wrap tbody tr')
    const cleanups = []
    rows.forEach((row, index) => {
      const course = visible[index]
      if (!course || row.querySelector('td[colspan]')) return
      row.classList.add('is-clickable')
      const openDrawer = (event) => {
        if (event.target.closest('button') || event.target.closest('a')) return
        setViewCourse(course)
      }
      row.addEventListener('click', openDrawer)
      const editButton = [...row.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Edit')
      const openEditor = (event) => {
        event.preventDefault()
        event.stopPropagation()
        openEditCourse(course)
      }
      editButton?.addEventListener('click', openEditor)
      const deleteButton = [...row.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Delete')
      const askDelete = (event) => {
        event.preventDefault()
        event.stopPropagation()
        setDeleteCourseCandidate(course)
      }
      deleteButton?.addEventListener('click', askDelete)
      const actionCell = row.querySelector('td:last-child')
      let closeMenu = () => {}
      let closeMenuOnLeave = () => {}
      let menuElement = null
      if (actionCell) {
        const menuButton = document.createElement('button')
        menuButton.type = 'button'
        menuButton.className = 'super-admin-course-actions-menu-button'
        menuButton.textContent = '⋮'
        menuButton.setAttribute('aria-label', 'Course actions')
        const menu = document.createElement('div')
        menu.className = 'super-admin-course-actions-menu'
        menu.hidden = true
        const addMenuItem = (label, handler, className = '') => {
          const item = document.createElement('button')
          item.type = 'button'
          item.className = className
          item.textContent = label
          item.addEventListener('click', (event) => { event.stopPropagation(); menu.hidden = true; handler(event) })
          menu.append(item)
        }
        addMenuItem('View', () => setViewCourse(course))
        addMenuItem('Edit', openEditor)
        addMenuItem('Delete', askDelete, 'is-danger')
        const openMenu = (event) => {
          event?.stopPropagation()
          menu.hidden = false
          const buttonRect = menuButton.getBoundingClientRect()
          menu.style.left = `${Math.max(8, buttonRect.right - 120)}px`
          menu.style.top = `${buttonRect.bottom + 5}px`
          menu.style.right = 'auto'
          window.requestAnimationFrame(() => {
            if (buttonRect.bottom + menu.offsetHeight + 5 > window.innerHeight) {
              menu.style.top = `${Math.max(8, buttonRect.top - menu.offsetHeight - 5)}px`
            }
          })
        }
        menuButton.addEventListener('click', openMenu)
        actionCell.addEventListener('mouseenter', openMenu)
        closeMenu = () => { menu.hidden = true }
        closeMenuOnLeave = (event) => {
          const relatedTarget = event.relatedTarget
          if (relatedTarget && (actionCell.contains(relatedTarget) || menu.contains(relatedTarget))) return
          closeMenu()
        }
        menuElement = menu
        actionCell.addEventListener('mouseleave', closeMenuOnLeave)
        menu.addEventListener('mouseleave', closeMenuOnLeave)
        actionCell.replaceChildren(menuButton, menu)
        document.addEventListener('click', closeMenu)
      }
      cleanups.push(() => {
        row.removeEventListener('click', openDrawer)
        editButton?.removeEventListener('click', openEditor)
        deleteButton?.removeEventListener('click', askDelete)
        document.removeEventListener('click', closeMenu)
        actionCell?.removeEventListener('mouseleave', closeMenuOnLeave)
        menuElement?.removeEventListener('mouseleave', closeMenuOnLeave)
      })
    })
    return () => cleanups.forEach((cleanup) => cleanup())
  // The row listeners are intentionally rebound only when the visible page changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (!isAddCourseOpen) return
    const modal = document.querySelector('.super-admin-course-form-modal')
    if (!modal) return
    const heading = modal.querySelector('h2')
    if (heading) heading.textContent = editingCourseId ? 'Edit Course' : 'Add Course'
    const submit = modal.querySelector('.super-admin-course-form-actions button[type="submit"]')
    if (submit && !savingCourse) submit.textContent = editingCourseId ? 'Update Course' : 'Save Course'
  }, [editingCourseId, isAddCourseOpen, savingCourse])

  useEffect(() => {
    if (!deleteCourseCandidate) return
    const backdrop = document.createElement('div')
    backdrop.className = 'super-admin-course-delete-backdrop'
    const dialog = document.createElement('section')
    dialog.className = 'super-admin-course-delete-dialog'
    const title = document.createElement('h3')
    title.textContent = 'Delete Course?'
    const message = document.createElement('p')
    message.textContent = `Are you sure you want to delete “${deleteCourseCandidate.name || deleteCourseCandidate.courseCode || 'this course'}”? This will remove it from both Super Admin and the branch dashboard.`
    const actions = document.createElement('div')
    actions.className = 'super-admin-course-delete-actions'
    const cancel = document.createElement('button')
    cancel.type = 'button'
    cancel.textContent = 'Cancel'
    const cancelDelete = () => setDeleteCourseCandidate(null)
    cancel.addEventListener('click', cancelDelete)
    const confirm = document.createElement('button')
    confirm.type = 'button'
    confirm.className = 'is-danger'
    confirm.textContent = deletingCourse ? 'Deleting...' : 'Delete Course'
    confirm.disabled = deletingCourse
    confirm.addEventListener('click', confirmDeleteCourse)
    actions.append(cancel, confirm)
    dialog.append(title, message, actions)
    backdrop.append(dialog)
    document.body.append(backdrop)
    return () => {
      cancel.removeEventListener('click', cancelDelete)
      confirm.removeEventListener('click', confirmDeleteCourse)
      backdrop.remove()
    }
  // The dialog is rebuilt when the selected course or loading state changes so its handlers use current state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleteCourseCandidate, deletingCourse])

  useEffect(() => {
    if (moduleEditorStage === 'module' && activeModuleIndex != null) {
      const timer = setTimeout(() => {
        setSubmoduleDraft('')
        setEditingSubmoduleIndex(null)
        setModuleEditorStage('submodules')
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [activeModuleIndex, moduleEditorStage])

  useEffect(() => {
    if (addCourseStep !== 3 || !selectedBranch) return
    let active = true
    listBranchInstallmentTemplates({ branchId: selectedBranch.id || selectedBranch.branchId, limit: 100, status: 'ACTIVE' })
      .then((result) => {
        if (!active) return
        const availablePlans = (result?.data || []).filter((plan) => !plan.branchCourseId)
        setInstallmentPlans([...availablePlans, ...editingCoursePlans.filter((plan) => !availablePlans.some((item) => String(item.id) === String(plan.id)))])
      })
      .catch(() => { if (active) setInstallmentPlans([]) })
      .finally(() => { if (active) setLoadingInstallmentPlans(false) })
    return () => { active = false }
  }, [addCourseStep, editingCoursePlans, selectedBranch])

  useEffect(() => {
    if (addCourseStep !== 3) return
    const container = document.querySelector('.super-admin-course-payment-form')
    if (!container) return

    const finalFee = Math.max(Number(courseForm.actualFees || 0) + Number(courseForm.registrationFees || 0) - Number(courseForm.discount || 0), 0)
    const selectedPlans = installmentPlans.filter((plan) => selectedPlanIds.includes(String(plan.id)))
    const create = (tag, className, text = '') => {
      const element = document.createElement(tag)
      if (className) element.className = className
      if (text) element.textContent = text
      return element
    }

    container.replaceChildren()
    const grid = create('div', 'super-admin-course-payment-plan-grid')
    const feeLabel = create('label', 'super-admin-course-payment-fee-field')
    feeLabel.append(create('span', '', 'Final Fee'))
    const feeInput = create('input')
    feeInput.readOnly = true
    feeInput.value = money(finalFee)
    feeLabel.append(feeInput, create('small', '', 'Read only'))
    grid.append(feeLabel)

    const planLabel = create('label', 'super-admin-course-payment-plan-field')
    planLabel.append(create('span', '', 'Installment Plans'))
    const dropdown = create('div', `super-admin-course-payment-plan-dropdown${paymentPlansOpen ? ' is-open' : ''}`)
    const trigger = create('button', 'super-admin-course-payment-plan-trigger')
    trigger.type = 'button'
    const triggerCopy = create('span', 'super-admin-course-payment-plan-trigger-copy')
    triggerCopy.append(create('strong', '', selectedPlanIds.length ? `${selectedPlanIds.length} selected` : 'Select installment plans'))
    if (selectedPlanIds.length) triggerCopy.append(create('small', '', 'Plans selected'))
    trigger.append(triggerCopy, create('span', 'super-admin-course-payment-plan-chevron', paymentPlansOpen ? '⌃' : '⌄'))
    trigger.addEventListener('click', () => setPaymentPlansOpen((open) => !open))
    dropdown.append(trigger)
    if (paymentPlansOpen) {
      const panel = create('div', 'super-admin-course-payment-plan-dropdown-panel')
      const panelHeader = create('div', 'super-admin-course-payment-plan-panel-header')
      panelHeader.append(create('strong', '', 'Select installment plans'))
      const selectAll = create('button', '', selectedPlanIds.length === installmentPlans.length && installmentPlans.length ? 'Clear all' : 'Select all')
      selectAll.type = 'button'
      selectAll.addEventListener('click', () => {
        const nextIds = selectedPlanIds.length === installmentPlans.length ? [] : installmentPlans.map((plan) => String(plan.id))
        setSelectedPlanIds(nextIds)
        if (nextIds.length) setError('')
      })
      const closeDropdown = create('button', 'super-admin-course-payment-plan-close', 'Close')
      closeDropdown.type = 'button'
      closeDropdown.addEventListener('click', () => setPaymentPlansOpen(false))
      const panelActions = create('div', 'super-admin-course-payment-plan-panel-actions')
      panelActions.append(selectAll, closeDropdown)
      panelHeader.append(panelActions)
      panel.append(panelHeader)
      if (loadingInstallmentPlans || !installmentPlans.length) panel.append(create('div', 'super-admin-course-payment-plan-empty', loadingInstallmentPlans ? 'Loading plans...' : 'No payment plans found'))
      installmentPlans.forEach((plan) => {
        const id = String(plan.id)
        const option = create('label', `super-admin-course-payment-plan-option${selectedPlanIds.includes(id) ? ' is-selected' : ''}`)
        const checkbox = create('input')
        checkbox.type = 'checkbox'
        checkbox.checked = selectedPlanIds.includes(id)
        checkbox.addEventListener('change', () => {
          setSelectedPlanIds((current) => {
            const nextIds = checkbox.checked ? [...new Set([...current, id])] : current.filter((value) => value !== id)
            if (nextIds.length) setError('')
            return nextIds
          })
        })
        option.append(checkbox, create('span', '', plan.templateName || plan.planName || 'Installment Plan'))
        panel.append(option)
      })
      dropdown.append(panel)
    }
    planLabel.append(dropdown)
    if (error === 'Please select at least one payment plan.') {
      dropdown.classList.add('has-error')
      planLabel.append(create('small', 'super-admin-course-payment-plan-error', 'Please select at least one payment plan.'))
      const topError = document.querySelector('.super-admin-course-form-error')
      if (topError) topError.style.display = 'none'
    }
    grid.append(planLabel)
    container.append(grid)

    const selectedSection = create('section', 'super-admin-course-selected-plans')
    selectedSection.append(create('h3', '', `Selected Plans (${selectedPlans.length})`))
    const list = create('div', 'super-admin-course-selected-plan-list')
    selectedPlans.forEach((plan) => {
      const id = String(plan.id)
      const card = create('article', `super-admin-course-selected-plan-card${openPlanId === id ? ' is-open' : ''}`)
      const header = create('button', 'super-admin-course-selected-plan-trigger')
      header.type = 'button'
      const copy = create('span', '')
      copy.append(create('strong', '', plan.templateName || plan.planName || 'Installment Plan'), create('small', '', 'INSTALLMENT PLAN'))
      header.append(copy, create('span', 'super-admin-course-selected-plan-arrow', openPlanId === id ? '⌃' : '›'))
      header.addEventListener('click', () => setOpenPlanId((current) => current === id ? null : id))
      card.append(header)
      if (openPlanId === id) {
        card.append(create('span', 'super-admin-course-selected-plan-due-rule', plan.dueRule || 'Admission'))
        const amounts = planAmountsForFee(plan, finalFee)
        const count = Number(plan.installmentCount || amounts.length || 0)
        card.append(create('div', 'super-admin-course-selected-plan-count', `${count} Installments`))
        const table = create('div', 'super-admin-course-selected-plan-table')
        amounts.forEach((amount, index) => {
          const row = create('div', '', '')
          row.append(create('span', '', `Installment ${index + 1}`), create('strong', '', money(amount)))
          table.append(row)
        })
        const total = amounts.reduce((sum, amount) => sum + Number(amount || 0), 0)
        const totalRow = create('div', 'is-total')
        totalRow.append(create('span', '', 'Total'), create('strong', '', money(total)))
        table.append(totalRow)
        card.append(table)
      }
      list.append(card)
    })
    if (!selectedPlans.length) list.append(create('div', 'super-admin-course-payment-plan-empty', 'Select at least one installment plan'))
    selectedSection.append(list)
    container.append(selectedSection)
  }, [addCourseStep, courseForm.actualFees, courseForm.discount, courseForm.registrationFees, error, installmentPlans, loadingInstallmentPlans, openPlanId, paymentPlansOpen, selectedPlanIds])

  useEffect(() => {
    if (!isAddCourseOpen) return undefined
    const modal = document.querySelector('.super-admin-course-form-modal')
    if (!modal || modal.querySelector('.super-admin-course-branch-selector')) return undefined
    const label = document.createElement('label')
    label.className = 'super-admin-course-branch-selector'
    label.textContent = 'Branch Name *'
    const select = document.createElement('select')
    select.required = true
    select.innerHTML = '<option value="all">Select branch</option>'
    branches.filter((branch) => String(branch.status || '').toLowerCase() !== 'inactive').forEach((branch) => {
      const option = document.createElement('option')
      option.value = branch.id || branch.branchId
      option.textContent = branch.branchName || branch.branchId
      select.appendChild(option)
    })
    select.value = branchFilter
    select.addEventListener('change', (event) => {
      const nextBranchId = event.target.value
      setBranchFilter(nextBranchId)
      const branch = branches.find((item) => String(item.id || item.branchId) === nextBranchId)
      setCourseForm((current) => ({ ...current, courseCode: branch ? nextCourseCode(branch, courses) : '' }))
    })
    label.appendChild(select)
    const anchor = modal.querySelector('.super-admin-course-required-badge') || modal.querySelector('.super-admin-course-stepper')
    anchor?.parentNode?.insertBefore(label, anchor)
    modal.querySelectorAll('input, textarea, select, form button').forEach((control) => {
      if (control !== select && !control.classList.contains('super-admin-course-view-close')) control.disabled = !selectedBranch
    })
    return () => { label.remove() }
  }, [branches, branchFilter, courses, isAddCourseOpen, selectedBranch])

  useEffect(() => {
    if (!isAddCourseOpen || addCourseStep !== 1) return undefined
    const input = document.querySelector('.super-admin-course-form-modal .super-admin-course-id-group input')
    if (!input) return undefined
    input.readOnly = false
    input.inputMode = 'numeric'
    const onInput = (event) => {
      const sequence = String(event.target.value || '').replace(/\D/g, '')
      const prefix = courseCodeParts(courseForm.courseCode).prefix
      setCourseForm((current) => ({ ...current, courseCode: `${prefix}${sequence}` }))
      setFieldErrors((current) => ({ ...current, courseCode: '' }))
    }
    input.addEventListener('input', onInput)
    return () => input.removeEventListener('input', onInput)
  }, [addCourseStep, courseForm.courseCode, isAddCourseOpen])

  return <section className="super-admin-courses-page">
    <header className="super-admin-courses-header">
      <div><p>ACADEMIC OPERATIONS</p><h1>Course Management</h1><span>View and manage courses across all active branches.</span></div>
      <div className="super-admin-courses-actions"><button type="button" onClick={downloadCourses}><Download size={16} />Download Courses</button><button type="button" className="super-admin-courses-manage-button" onClick={openAddCourse}>+ Add Course</button><button type="button" className="super-admin-courses-upload-button" onClick={openSelectedBranch}>Excel Upload</button><strong>Saved courses: {filtered.length}</strong></div>
    </header>
    <div className="super-admin-courses-toolbar">
      <label><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search Courses" /></label>
      <select value={branchFilter} onChange={(event) => { setBranchFilter(event.target.value); setPage(1) }}><option value="all">All branches</option>{branchOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
    </div>
    {error ? <div className="super-admin-courses-error">{error}</div> : null}
    <div className="super-admin-courses-table-wrap"><table><thead><tr><th>S.No</th><th>Course Code</th><th>Course Name</th><th>Branch Name</th><th>Final Fee</th><th>Status</th><th>Actions</th></tr></thead><tbody>{loading ? <CourseTableSkeleton /> : visible.length ? visible.map((course, index) => <tr key={course.id}><td>{(safePage - 1) * pageSize + index + 1}</td><td><strong>{course.courseCode || '-'}</strong></td><td><strong>{course.name || '-'}</strong></td><td><strong>{course.branch?.branchName || course.branchName || course.branchId || '-'}</strong></td><td>{money(course.afterDiscount || course.actualFees)}</td><td><span className={`super-admin-course-status is-${String(course.status || 'ACTIVE').toLowerCase()}`}>{course.status || 'ACTIVE'}</span></td><td><button type="button" className="super-admin-course-view" onClick={() => setViewCourse(course)}>View</button><button type="button" className="super-admin-course-manage" onClick={() => { const branch = branches.find((item) => String(item.id || item.branchId) === String(course.branchId)); if (branch && onManageBranch) onManageBranch(branch) }}>Edit</button><button type="button" className="super-admin-course-delete" onClick={() => { const branch = branches.find((item) => String(item.id || item.branchId) === String(course.branchId)); if (branch && onManageBranch) onManageBranch(branch) }}>Delete</button></td></tr>) : <tr><td colSpan="7">No courses found.</td></tr>}</tbody></table></div>
    {filtered.length > pageSize ? <div className="super-admin-courses-pagination"><span>Page {safePage} of {pageCount}</span><div><button type="button" disabled={safePage === 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button type="button" disabled={safePage === pageCount} onClick={() => setPage((current) => current + 1)}>Next</button></div></div> : null}
    {viewCourse ? <div className="super-admin-course-view-backdrop" onClick={() => setViewCourse(null)}><section className="super-admin-course-view-modal" onClick={(event) => event.stopPropagation()}><button type="button" className="super-admin-course-view-close" onClick={() => setViewCourse(null)}><X size={18} /></button><p>COURSE DETAILS</p><h2>{viewCourse.name}</h2><span>{viewCourse.courseCode} - {viewCourse.branch?.branchName || viewCourse.branchId}</span><dl><div><dt>Course Type</dt><dd>{viewCourse.courseType || '-'}</dd></div><div><dt>Mode</dt><dd>{viewCourse.mode || '-'}</dd></div><div><dt>Duration</dt><dd>{viewCourse.duration ? `${viewCourse.duration} months` : '-'}</dd></div><div><dt>Hours</dt><dd>{viewCourse.hours || '-'}</dd></div><div><dt>Standard Fee</dt><dd>{money(viewCourse.actualFees)}</dd></div><div><dt>Final Fee</dt><dd>{money(viewCourse.afterDiscount || viewCourse.actualFees)}</dd></div></dl><h3>Description</h3><p className="super-admin-course-description">{viewCourse.description || 'No description available.'}</p></section></div> : null}
    {isAddCourseOpen ? <div className="super-admin-course-view-backdrop" onClick={() => !savingCourse && setIsAddCourseOpen(false)}><section className="super-admin-course-form-modal" onClick={(event) => event.stopPropagation()}><button type="button" className="super-admin-course-view-close" onClick={() => !savingCourse && setIsAddCourseOpen(false)}><X size={18} /></button><p>COURSE ENTRY</p><h2>Add Course</h2><span>Selected branch: {selectedBranch?.branchName || selectedBranch?.branchId}</span><small className="super-admin-course-required-badge">Required fields marked *</small><div className="super-admin-course-stepper"><button type="button" className={addCourseStep === 1 ? 'is-active' : ''} onClick={() => setAddCourseStep(1)}>1. Basic Details</button><button type="button" className={addCourseStep === 2 ? 'is-active' : ''} onClick={() => setAddCourseStep(2)}>2. Modules &amp; Submodules</button><button type="button" className={addCourseStep === 3 ? 'is-active' : ''} onClick={() => setAddCourseStep(3)}>3. Payment Plan</button></div>{error ? <div className="super-admin-course-form-error" role="alert">{error}</div> : null}<form onSubmit={saveCourse}>{addCourseStep === 1 ? <div className="super-admin-course-form-grid"><label className={fieldErrors.courseCode ? 'has-error' : ''}>Course ID *<div className="super-admin-course-id-group"><span>{courseCodeParts(courseForm.courseCode).prefix}</span><input required readOnly value={courseCodeParts(courseForm.courseCode).sequence} /></div><small>Unique identifier used for reports and integrations</small></label><label className={fieldErrors.courseType ? 'has-error' : ''}>Course Type *<input required placeholder="e.g. Fullstack" value={courseForm.courseType} onChange={(event) => { setCourseForm({ ...courseForm, courseType: event.target.value }); setFieldErrors((current) => ({ ...current, courseType: '' })) }} />{fieldErrors.courseType ? <small>{fieldErrors.courseType}</small> : <small>Type a new category or select an existing one</small>}</label><label className={fieldErrors.name ? 'has-error' : ''}>Course Name *<input required placeholder="Enter Course Name" value={courseForm.name} onChange={(event) => { setCourseForm({ ...courseForm, name: event.target.value }); setFieldErrors((current) => ({ ...current, name: '' })) }} />{fieldErrors.name ? <small>{fieldErrors.name}</small> : <small>Required field</small>}</label><label className={fieldErrors.mode ? 'has-error' : ''}>Mode *<div className="super-admin-course-mode-options">{['Online', 'Offline', 'Hybrid'].map((mode) => <button type="button" className={courseForm.mode === mode ? 'is-selected' : ''} onClick={() => { setCourseForm({ ...courseForm, mode }); setFieldErrors((current) => ({ ...current, mode: '' })) }} key={mode}><span>{courseForm.mode === mode ? <Check size={14} /> : null}</span>{mode}</button>)}</div>{fieldErrors.mode ? <small>{fieldErrors.mode}</small> : <small>Online / Offline / Hybrid</small>}</label><label className={fieldErrors.duration ? 'has-error' : ''}>Duration (Months) *<div className="super-admin-course-input-suffix"><input required type="number" min="1" value={courseForm.duration} onChange={(event) => { setCourseForm({ ...courseForm, duration: event.target.value }); setFieldErrors((current) => ({ ...current, duration: '' })) }} /><span>{Number(courseForm.duration) === 1 ? 'month' : 'months'}</span></div>{fieldErrors.duration ? <small>{fieldErrors.duration}</small> : <small>Numbers only</small>}</label><label className={fieldErrors.hours ? 'has-error' : ''}>Hours *<div className="super-admin-course-input-suffix"><input required type="number" min="1" value={courseForm.hours} onChange={(event) => { setCourseForm({ ...courseForm, hours: event.target.value }); setFieldErrors((current) => ({ ...current, hours: '' })) }} /><span>hours</span></div>{fieldErrors.hours ? <small>{fieldErrors.hours}</small> : <small>Numbers only</small>}</label><label className={fieldErrors.actualFees ? 'has-error' : ''}><span>Standard Course Fee * <em className="super-admin-course-info">i</em></span><input required type="number" min="0" value={courseForm.actualFees} onChange={(event) => { setCourseForm({ ...courseForm, actualFees: event.target.value }); setFieldErrors((current) => ({ ...current, actualFees: '' })) }} />{fieldErrors.actualFees ? <small>{fieldErrors.actualFees}</small> : null}</label><label className={fieldErrors.registrationFees ? 'has-error' : ''}>Registration Fee *<input required type="number" min="0" value={courseForm.registrationFees} onChange={(event) => { setCourseForm({ ...courseForm, registrationFees: event.target.value }); setFieldErrors((current) => ({ ...current, registrationFees: '' })) }} />{fieldErrors.registrationFees ? <small>{fieldErrors.registrationFees}</small> : null}</label><label>Default Discount<input type="number" min="0" value={courseForm.discount} onChange={(event) => setCourseForm({ ...courseForm, discount: event.target.value })} /></label><label className={fieldErrors.academicTestCount ? 'has-error' : ''}>Academic Test Count *<input required type="number" min="1" value={courseForm.academicTestCount} onChange={(event) => { setCourseForm({ ...courseForm, academicTestCount: event.target.value }); setFieldErrors((current) => ({ ...current, academicTestCount: '' })) }} />{fieldErrors.academicTestCount ? <small>{fieldErrors.academicTestCount}</small> : null}</label><label>Final Fee<input readOnly value={money(Math.max(Number(courseForm.actualFees || 0) + Number(courseForm.registrationFees || 0) - Number(courseForm.discount || 0), 0))} /></label><label>Status *<select value={courseForm.status} onChange={(event) => setCourseForm({ ...courseForm, status: event.target.value })}><option>Active</option><option>Inactive</option></select></label></div> : null}{addCourseStep === 2 ? <div className="super-admin-course-modules super-admin-course-modules-flow"><div className="super-admin-course-module-flow-header"><div><h3>Modules</h3><span>{courseModules.length} saved</span></div><button type="button" className="super-admin-course-outline-button" onClick={startAddModule}>+ Add Module</button></div>{moduleEditorStage === 'module' ? <div className="super-admin-course-module-editor"><strong>Module {courseModules.length + 1}</strong><label>Module Name *<input autoFocus placeholder="Enter module name" value={moduleNameDraft} onChange={(event) => setModuleNameDraft(event.target.value)} /></label><div className="super-admin-course-editor-actions"><button type="button" onClick={() => setModuleEditorStage('closed')}>Cancel</button><button type="button" onClick={continueModule}>Continue</button></div></div> : null}{moduleEditorStage === 'submodules' ? <div className="super-admin-course-submodule-editor"><div className="super-admin-course-editor-title"><strong>Module: {moduleNameDraft}</strong><span>{activeModuleIndex == null ? 0 : (courseModules[activeModuleIndex]?.submodules || []).length} saved</span></div><label>Add Submodules *<textarea rows="6" placeholder={'HTML Basics\\nCSS Basics\\nJavaScript'} value={submoduleDraft} onChange={(event) => setSubmoduleDraft(event.target.value)} /><small>Enter one submodule per line</small></label><div className="super-admin-course-editor-actions"><button type="button" onClick={() => setModuleEditorStage('module')}>Back</button><button type="button" onClick={addDraftSubmodules}>Add Submodules</button></div>{activeModuleIndex != null && courseModules[activeModuleIndex]?.submodules?.length ? <div className="super-admin-course-saved-list">{courseModules[activeModuleIndex].submodules.map((name) => <span key={name}>Ã¢Å“â€œ {name}</span>)}</div> : null}<button type="button" className="super-admin-course-save-module" onClick={saveModule}>Save Module</button></div> : null}{moduleEditorStage === 'closed' && courseModules.length ? <div className="super-admin-course-module-workspace"><aside className="super-admin-course-module-list-panel"><div className="super-admin-course-panel-heading"><strong>Modules ({courseModules.length})</strong><span>Total: 100.00%</span></div>{courseModules.map((module, index) => <button type="button" className={`super-admin-course-module-list-item${selectedModuleIndex === index ? ' is-selected' : ''}`} key={module.name + index} onClick={() => setSelectedModuleIndex(index)}><span className="super-admin-course-module-number">{index + 1}</span><span><strong>{module.name}</strong><small>{module.submodules.length} submodules</small></span><b>100.00%</b><em onClick={(event) => { event.stopPropagation(); setActiveModuleIndex(index); setModuleNameDraft(module.name); setModuleEditorStage('module') }}>Edit</em></button>)}<div className="super-admin-course-module-total"><strong>Module Total</strong><b>100.00%</b></div></aside><section className="super-admin-course-submodule-panel">{courseModules[selectedModuleIndex] ? <><div className="super-admin-course-panel-heading"><div><small>Module: {courseModules[selectedModuleIndex].name}</small><strong>Submodules ({courseModules[selectedModuleIndex].submodules.length})</strong></div><span>100.00%</span></div><div className="super-admin-course-submodule-list">{courseModules[selectedModuleIndex].submodules.map((name, subIndex) => <div className="super-admin-course-submodule-item" key={name + subIndex}><span className="super-admin-course-module-number">{subIndex + 1}</span><strong>{name}</strong><b>100.00%</b><button type="button" onClick={() => { setActiveModuleIndex(selectedModuleIndex); setModuleNameDraft(courseModules[selectedModuleIndex].name); setModuleEditorStage('submodules') }}>Edit</button><button type="button" onClick={() => setCourseModules((current) => current.map((module, index) => index === selectedModuleIndex ? { ...module, submodules: module.submodules.filter((_, itemIndex) => itemIndex !== subIndex) } : module))}>Delete</button></div>)}</div><button type="button" className="super-admin-course-outline-button" onClick={() => { setActiveModuleIndex(selectedModuleIndex); setModuleNameDraft(courseModules[selectedModuleIndex].name); setModuleEditorStage('submodules') }}>+ Add Submodules</button></> : null}</section></div> : null}</div> : null}{addCourseStep === 3 ? <div className="super-admin-course-payment-form"><label>Final Fee<input readOnly value={money(Math.max(Number(courseForm.actualFees || 0) + Number(courseForm.registrationFees || 0) - Number(courseForm.discount || 0), 0))} /></label><label>Payment Plan Name<input value={paymentPlan.name} onChange={(event) => setPaymentPlan({ ...paymentPlan, name: event.target.value })} /></label><label>Installment Count *<input required type="number" min="1" value={paymentPlan.installmentCount} onChange={(event) => setPaymentPlan({ ...paymentPlan, installmentCount: event.target.value })} /></label><p>Installment amounts will be calculated against the final fee.</p></div> : null}<div className="super-admin-course-form-actions">{addCourseStep > 1 ? <button type="button" onClick={() => setAddCourseStep((step) => step - 1)} disabled={savingCourse}>Back</button> : <button type="button" onClick={() => setIsAddCourseOpen(false)} disabled={savingCourse}>Cancel</button>}{addCourseStep < 3 ? <button type="button" onClick={goToNextCourseStep} disabled={savingCourse}>Next</button> : <button type="submit" disabled={savingCourse}>{savingCourse ? 'Saving...' : 'Save Course'}</button>}</div></form></section></div> : null}

    {isExcelUploadOpen ? <CourseExcelUpload autoOpen branches={branches.filter((branch) => String(branch.status || '').toLowerCase() !== 'inactive')} selectedBranchId={selectedBranch?.id || selectedBranch?.branchId || ''} onBranchChange={(nextBranchId) => setBranchFilter(nextBranchId)} branchId={selectedBranch?.id || selectedBranch?.branchId || ''} branchCourses={courses.filter((course) => String(course.branchId || '') === String(selectedBranch?.id || selectedBranch?.branchId || ''))} onClose={() => setIsExcelUploadOpen(false)} onImported={async () => { const result = await listAllBranchCourses({ allBranches: true, limit: 100 }); setCourses(Array.isArray(result?.data) ? result.data : []) }} /> : null}
  </section>
}
























