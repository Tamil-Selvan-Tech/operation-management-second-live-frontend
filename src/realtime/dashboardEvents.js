export const SUPER_ADMIN_DASHBOARD_EVENTS = Object.freeze({
  OVERVIEW_INVALIDATED: 'dashboard.overview.invalidated',
  MANAGEMENT_INVALIDATED: 'dashboard.management.invalidated',
})

export const SUPER_ADMIN_CONNECTION_READY_EVENT = 'super-admin:connection-ready'
export const BRANCH_ADMIN_CONNECTION_READY_EVENT = 'branch-admin:connection-ready'
export const FACULTY_CONNECTION_READY_EVENT = 'faculty:connection-ready'

export const SUPER_ADMIN_MODULE_EVENTS = Object.freeze({
  FEE_CREATED: 'fee.created', FEE_UPDATED: 'fee.updated', PAYMENT_CREATED: 'payment.created', PAYMENT_UPDATED: 'payment.updated',
  PAYMENT_VERIFIED: 'payment.verified', PAYMENT_REJECTED: 'payment.rejected', INSTALLMENT_UPDATED: 'installment.updated',
  ADMISSION_PAYMENT_UPDATED: 'admission.payment.updated', LEAD_UPDATED: 'lead.updated', ADMISSION_UPDATED: 'admission.updated',
  USER_UPDATED: 'user.updated', USER_STATUS_UPDATED: 'user.status.updated', USER_ROLE_UPDATED: 'user.role.updated',
  BRANCH_ADMIN_UPDATED: 'branch-admin.updated', SALES_ADMIN_UPDATED: 'sales-admin.updated', FACULTY_UPDATED: 'faculty.updated',
  STUDENT_UPDATED: 'student.updated', STUDENT_COMPLETED: 'student.completed', COURSE_UPDATED: 'course.updated', COURSE_ASSIGNED: 'course.assigned',
  EXAM_UPDATED: 'exam.updated', EXAM_RESULT_UPDATED: 'exam.result.updated', FACULTY_LEAVE_UPDATED: 'faculty.leave.updated',
  INSTITUTE_LEAVE_UPDATED: 'institute.leave.updated', SALES_ADMIN_LEAVE_UPDATED: 'sales-admin.leave.updated',
  STUDENT_DISCONTINUATION_UPDATED: 'student.discontinuation.updated', REPORT_GENERATION_UPDATED: 'report.generation.updated',
  REPORT_DOWNLOAD_UPDATED: 'report.download.updated',
})

export const BRANCH_ADMIN_DASHBOARD_EVENTS = Object.freeze({
  INVALIDATED: 'branch.dashboard.invalidated',
})
