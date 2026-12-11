import { ChevronLeft, ChevronRight } from 'lucide-react'

export function getPageNumberWindow(totalPages, currentPage, visiblePageCount = 2) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1)
  const safeCurrentPage = Math.min(Math.max(1, Number(currentPage) || 1), safeTotalPages)
  const pageCount = Math.max(1, Math.min(safeTotalPages, Math.floor(Number(visiblePageCount) || 2)))
  const start = Math.min(
    Math.max(1, safeCurrentPage - Math.floor((pageCount - 1) / 2)),
    Math.max(1, safeTotalPages - pageCount + 1),
  )
  return Array.from({ length: pageCount }, (_, index) => start + index)
}

function buildPageList(totalPages, currentPage, visiblePageCount = 7) {
  if (visiblePageCount === 3) {
    if (totalPages <= 3) return Array.from({ length: totalPages }, (_, index) => index + 1)
    if (currentPage <= 2) return [1, 2, 3, 'right-ellipsis', totalPages]
    if (currentPage === 3) return [2, 3, 'right-ellipsis', totalPages]
    if (currentPage >= totalPages - 2) return [1, 'left-ellipsis', totalPages - 2, totalPages - 1, totalPages]
    return [1, 'left-ellipsis', currentPage - 1, currentPage, currentPage + 1, 'right-ellipsis', totalPages]
  }

  if (visiblePageCount < 7) {
    return getPageNumberWindow(totalPages, currentPage, visiblePageCount)
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push('left-ellipsis')
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < totalPages - 1) pages.push('right-ellipsis')
  pages.push(totalPages)
  return pages
}

export function PaginationBar({
  currentPage,
  totalPages,
  pageList: pageListProp,
  onPageChange,
  className = '',
  label = 'Pagination',
  previousLabel = 'Back',
  nextLabel = 'Next',
  showSummary = true,
  summaryText,
  visiblePageCount = 7,
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1)
  const safeCurrentPage = Math.min(Math.max(1, Number(currentPage) || 1), safeTotalPages)
  const pageList = Array.isArray(pageListProp) && pageListProp.length
    ? pageListProp
    : buildPageList(safeTotalPages, safeCurrentPage, visiblePageCount)

  if (safeTotalPages <= 1) return null

  return (
    <div className={`pagination-bar ${className}`.trim()} aria-label={label}>
      <button
        type="button"
        className="pagination-bar-button"
        onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
        disabled={safeCurrentPage <= 1}
      >
        <ChevronLeft size={18} />
        <span>{previousLabel}</span>
      </button>

      <div className="pagination-bar-pages">
        {pageList.map((page, index) =>
          typeof page === 'number' ? (
            <button
              key={page}
              type="button"
              className={`pagination-bar-page ${safeCurrentPage === page ? 'active' : ''}`.trim()}
              aria-current={safeCurrentPage === page ? 'page' : undefined}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          ) : (
            <span key={`${page}-${index}`} className="pagination-bar-dots">
              ...
            </span>
          ),
        )}
      </div>

      <button
        type="button"
        className="pagination-bar-button"
        onClick={() => onPageChange(Math.min(safeTotalPages, safeCurrentPage + 1))}
        disabled={safeCurrentPage >= safeTotalPages}
      >
        <span>{nextLabel}</span>
        <ChevronRight size={18} />
      </button>

      {showSummary ? (
        <div className="pagination-bar-summary" aria-hidden="true">
          {summaryText || [safeCurrentPage, 'of', safeTotalPages].join(' ')}
        </div>
      ) : null}
    </div>
  )
}
