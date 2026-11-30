import { request } from './apiClient'

const COURSE_PAGE_LIMIT = 5
const courseListCache = new Map()
const courseListInflight = new Map()

function makeCacheKey(query = {}) {
  return JSON.stringify(query || {})
}

function getCachedResult(cache, key) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > Number(import.meta.env.VITE_LIST_CACHE_TTL_MS || 60000)) {
    cache.delete(key)
    return null
  }
  return entry.value
}

function setCachedResult(cache, key, value) {
  cache.set(key, {
    timestamp: Date.now(),
    value,
  })
}

export function clearBranchCourseListCache() {
  courseListCache.clear()
  courseListInflight.clear()
}

function unwrapData(response) {
  if (!response) return null
  return response.data ?? response
}

function normalizeText(value) {
  return String(value ?? '').trim()
}

function getBranchCourseSubmodelSource(model = {}) {
  return model?.submodels || model?.subModels || model?.submodules || model?.subModules || []
}

function deriveAfterDiscount(course) {
  const actualFees = Number(course?.actualFees)
  const registrationFees = Number(course?.registrationFees)
  const discount = Number(course?.discount)

  if (Number.isFinite(actualFees) && Number.isFinite(registrationFees) && Number.isFinite(discount)) {
    return String(Math.max(actualFees + registrationFees - discount, 0))
  }

  return ''
}

function normalizeBranchCourseSubmodels(submodels) {
  if (!Array.isArray(submodels) || !submodels.length) return []
  return submodels.map((submodel, index) => ({
    ...submodel,
    id: submodel?.id || `submodel-${index + 1}`,
    name: normalizeText(submodel?.name || submodel?.title || submodel?.submodelName),
    percentage: submodel?.percentage ?? '',
  }))
}

function normalizeBranchCourseModels(models) {
  if (!Array.isArray(models) || !models.length) return []
  return models.map((model, index) => ({
    ...model,
    id: model?.id || `model-${index + 1}`,
    name: normalizeText(model?.name || model?.title || model?.modelName),
    percentage: model?.percentage ?? '',
    submodels: normalizeBranchCourseSubmodels(getBranchCourseSubmodelSource(model)),
  }))
}

function normalizeBranchInstallmentTemplate(template) {
  if (!template) return null

  const installments = Array.isArray(template.installments)
    ? template.installments
    : Array.isArray(template.installmentAmounts)
      ? template.installmentAmounts
      : []

  return {
    ...template,
    id: template.id || '',
    branchId: template.branchId || '',
    branchCourseId: template.branchCourseId || '',
    templateName: normalizeText(template.templateName || template.planName),
    installmentCount: Number(template.installmentCount || installments.length || 0),
    installments: installments.map((value) => normalizeText(value)),
    dueRule: normalizeText(template.dueRule),
    allowCustomization: Boolean(template.allowCustomization ?? true),
    status: template.status || 'Active',
    createdAt: template.createdAt || '',
    updatedAt: template.updatedAt || '',
  }
}

function normalizeBranchCoursePaymentPlan(plan) {
  if (!plan) return null

  const installments = Array.isArray(plan.installments)
    ? plan.installments
    : Array.isArray(plan.installmentAmounts)
      ? plan.installmentAmounts
      : []

  const installmentCount = Number(plan.installmentCount || installments.length || 0)
  const planType = String(plan.planType || plan.type || (installmentCount <= 1 ? 'FULL_PAYMENT' : 'CUSTOM'))
    .trim()
    .toUpperCase()

  return {
    ...plan,
    id: plan.id || '',
    templateId: plan.templateId || '',
    templateName: normalizeText(plan.templateName || plan.planName),
    planType,
    type: String(plan.type || '').trim().toLowerCase() === 'custom' ? 'custom' : 'template',
    installmentCount,
    installments: installments.map((value) => normalizeText(value)),
    dueRule: normalizeText(plan.dueRule || 'Admission'),
    allowCustomization: Boolean(plan.allowCustomization ?? true),
    status: plan.status || 'Active',
  }
}

function normalizeBranchCoursePaymentPlanList(plans) {
  if (!Array.isArray(plans)) return []

  const seenIds = new Set()
  const seenNames = new Set()

  return plans
    .map(normalizeBranchCoursePaymentPlan)
    .filter(Boolean)
    .filter((plan) => {
      const id = String(plan.templateId || plan.id || '').trim().toLowerCase()
      const name = String(plan.templateName || '').trim().replace(/\s+/g, ' ').toLowerCase()
      if ((id && seenIds.has(id)) || (name && seenNames.has(name))) return false
      if (id) seenIds.add(id)
      if (name) seenNames.add(name)
      return true
    })
}

function normalizeBranchCourseFacultyList(facultyList) {
  if (!Array.isArray(facultyList) || !facultyList.length) return []

  return facultyList
    .map((faculty) => {
      const id = String(
        faculty?.id ||
        faculty?.facultyId ||
        faculty?.facultyUserId ||
        faculty?.userId ||
        '',
      ).trim()
      const name = normalizeText(faculty?.name || faculty?.facultyName || faculty?.fullName)

      if (!id && !name) return null

      return {
        ...faculty,
        id: id || name,
        facultyId: faculty?.facultyId || id || '',
        facultyUserId: faculty?.facultyUserId || faculty?.userId || id || '',
        name: name || id,
        email: normalizeText(faculty?.email || faculty?.facultyEmail),
        phone: normalizeText(faculty?.phone || faculty?.facultyPhone),
        status: faculty?.status || faculty?.recordStatus || 'ACTIVE',
      }
    })
    .filter(Boolean)
}

export function normalizeBranchCourse(course) {
  if (!course) return null

  const paymentPlans = normalizeBranchCoursePaymentPlanList(
    course.paymentPlans || course.paymentPlanSelections || course.installmentPlans || [],
  )
  const assignedFaculty = normalizeBranchCourseFacultyList(
    course.assignedFaculty || course.branchFaculties || course.facultyAssignments || [],
  )

  const resolvedId = String(
    course.id ||
    course.branchCourseId ||
    course.dbId ||
    '',
  ).trim()

  return {
    ...course,
    id: resolvedId || '',
    courseCode: normalizeText(course.courseCode),
    courseType: normalizeText(course.courseType || course.type),
    academicTestCount: Number(course.academicTestCount || 0),
    name: normalizeText(course.name || course.courseName),
    description: normalizeText(course.description),
    mode: normalizeText(course.mode),
    duration: course.duration ?? '',
    hours: course.hours ?? '',
    actualFees: course.actualFees ?? '',
    registrationFees: course.registrationFees ?? '',
    discount: course.discount ?? '',
    afterDiscount: course.afterDiscount ?? deriveAfterDiscount(course),
    status: course.status || 'Inactive',
    batches: Number(course.batches || 0),
    students: Number(course.students || 0),
    models: normalizeBranchCourseModels(course.models || course.courseModels || course.modules || []),
    assignedFaculty,
    paymentPlans,
    paymentPlanSelections: paymentPlans,
    installmentTemplate: normalizeBranchInstallmentTemplate(
      course.installmentTemplate || course.branchInstallmentTemplate || paymentPlans[0] || null,
    ),
    createdAt: course.createdAt || '',
    updatedAt: course.updatedAt || '',
  }
}

export function normalizeBranchCourseList(courses) {
  if (Array.isArray(courses)) return courses.map(normalizeBranchCourse).filter(Boolean)
  if (Array.isArray(courses?.data)) return normalizeBranchCourseList(courses.data)
  if (Array.isArray(courses?.items)) return normalizeBranchCourseList(courses.items)
  if (Array.isArray(courses?.results)) return normalizeBranchCourseList(courses.results)
  if (courses?.data && typeof courses.data === 'object') return normalizeBranchCourseList(courses.data)
  return []
}

function buildSearchParams(query = {}) {
  const params = new URLSearchParams()
  const page = Number.isInteger(Number(query.page)) && Number(query.page) > 0 ? Number(query.page) : 1
  const limit =
    Number.isInteger(Number(query.limit)) && Number(query.limit) > 0
      ? Math.min(Number(query.limit), 100)
      : COURSE_PAGE_LIMIT

  params.set('page', String(page))
  params.set('limit', String(limit))
  if (query.allBranches) params.set('allBranches', 'true')
  if (query.branchId) params.set('branchId', String(query.branchId))

  const search = String(query.search ?? '').trim()
  if (search) params.set('search', search)

  const status = String(query.status ?? '').trim()
  if (status) params.set('status', status)

  const sortBy = String(query.sortBy ?? '').trim()
  if (sortBy) params.set('sortBy', sortBy)

  const sortOrder = String(query.sortOrder ?? '').trim()
  if (sortOrder) params.set('sortOrder', sortOrder)

  return params
}

export async function listBranchCourses(query = {}) {
  const params = buildSearchParams(query)
  const cacheKey = makeCacheKey(query)
  const cached = getCachedResult(courseListCache, cacheKey)
  if (cached) {
    return cached
  }

  if (courseListInflight.has(cacheKey)) {
    return courseListInflight.get(cacheKey)
  }

  try {
    const pending = request(`/branch-courses?${params.toString()}`).then((response) => {
      const result = {
        data: normalizeBranchCourseList(unwrapData(response)),
        meta: response?.meta ?? response?.data?.meta ?? null,
      }

      setCachedResult(courseListCache, cacheKey, result)
      return result
    })

    courseListInflight.set(cacheKey, pending)
    return await pending
  } catch (error) {
    if (error?.status === 401) {
      return {
        data: [],
        meta: null,
      }
    }

    throw error
  } finally {
    courseListInflight.delete(cacheKey)
  }
}

// The course table is paginated, but callers such as the Course Type
// autocomplete need the complete branch-scoped course set.
export async function listAllBranchCourses(query = {}) {
  const requestedLimit = Number(query.limit)
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0
    ? Math.min(requestedLimit, 100)
    : 100
  const collectedCourses = []
  let page = 1
  let lastMeta

  while (page <= 100) {
    const result = await listBranchCourses({ ...query, page, limit })
    const pageCourses = Array.isArray(result?.data) ? result.data : []
    collectedCourses.push(...pageCourses)
    lastMeta = result?.meta || null

    const reportedTotalPages = Number(result?.meta?.totalPages)
    const totalPages = Number.isFinite(reportedTotalPages) && reportedTotalPages > 0
      ? reportedTotalPages
      : pageCourses.length < limit
        ? page
        : page + 1
    page += 1
    if (page > totalPages) break
  }

  const uniqueCourses = []
  const seenCourseIds = new Set()
  collectedCourses.forEach((course, index) => {
    const courseKey = String(course?.id || `${course?.courseCode || ''}:${course?.name || ''}:${index}`).trim().toLowerCase()
    if (seenCourseIds.has(courseKey)) return
    seenCourseIds.add(courseKey)
    uniqueCourses.push(course)
  })

  return {
    data: uniqueCourses,
    meta: {
      ...(lastMeta || {}),
      page: 1,
      limit,
      total: uniqueCourses.length,
      totalPages: 1,
    },
  }
}

export async function getBranchCourse(courseId) {
  const id = String(courseId || '').trim()
  if (!id) return null

  const response = await request(`/branch-courses/${encodeURIComponent(id)}`)
  return normalizeBranchCourse(unwrapData(response))
}

export async function createBranchCourse(payload) {
  const response = await request('/branch-courses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

  clearBranchCourseListCache()
  return normalizeBranchCourse(unwrapData(response))
}

export async function updateBranchCourse(courseId, payload) {
  const response = await request(`/branch-courses/${courseId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })

  clearBranchCourseListCache()
  return normalizeBranchCourse(unwrapData(response))
}

export async function deleteBranchCourse(courseId, branchId = '') {
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''
  const response = await request(`/branch-courses/${courseId}${query}`, {
    method: 'DELETE',
  })

  clearBranchCourseListCache()
  return normalizeBranchCourse(unwrapData(response))
}

export async function assignFacultyToBranchCourse(
  courseId,
  facultyIds = [],
) {
  const response = await request(
    `/branch-courses/${courseId}/assign-faculty`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        facultyIds,
      }),
    },
  )

  clearBranchCourseListCache()

  return normalizeBranchCourse(
    unwrapData(response),
  )
}
