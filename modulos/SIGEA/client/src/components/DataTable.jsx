import { Fragment, useMemo, useState } from 'react'
import EmptyState from './EmptyState.jsx'

export default function DataTable ({
  columns,
  rows,
  rowKey = 'id',
  emptyMessage = 'Sin registros para mostrar.',
  searchable = true,
  searchPlaceholder = 'Buscar...',
  pageSize = 8,
  groupBy,
  renderGroupHeader,
}) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return rows

    return rows.filter((row) => columns.some((column) => {
      const value = column.value ? column.value(row) : row[column.key]
      return String(value ?? '').toLowerCase().includes(term)
    }))
  }, [columns, rows, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * pageSize
  const visibleRows = filtered.slice(start, start + pageSize)

  const visibleGroups = useMemo(() => {
    if (!groupBy) return null

    const groups = []
    const index = new Map()

    for (const row of visibleRows) {
      const key = groupBy(row)
      if (!index.has(key)) {
        const group = { key, rows: [] }
        index.set(key, group)
        groups.push(group)
      }
      index.get(key).rows.push(row)
    }

    return groups
  }, [groupBy, visibleRows])

  return (
    <div className="card">
      {searchable && (
        <div className="card-header d-flex justify-content-between align-items-center gap-2 flex-wrap">
          <div className="input-group" style={{ maxWidth: 320 }}>
            <span className="input-group-text bg-white text-muted">
              <i className="bx bx-search"></i>
            </span>
            <input
              className="form-control"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <span className="text-muted small">{filtered.length} registro(s)</span>
        </div>
      )}

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.header}>{column.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState message={emptyMessage} />
                </td>
              </tr>
            )}
            {groupBy && visibleGroups
              ? visibleGroups.map((group) => (
                <Fragment key={group.key}>
                  <tr className="table-group-row">
                    <td colSpan={columns.length}>
                      {renderGroupHeader
                        ? renderGroupHeader(group.key, group.rows)
                        : group.key}
                    </td>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row[rowKey]}>
                      {columns.map((column) => (
                        <td key={column.header} className={column.className}>
                          {column.render ? column.render(row) : row[column.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))
              : visibleRows.map((row) => (
                <tr key={row[rowKey]}>
                  {columns.map((column) => (
                    <td key={column.header} className={column.className}>
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {filtered.length > pageSize && (
        <div className="card-footer d-flex justify-content-between align-items-center">
          <span className="text-muted small">
            Página {currentPage} de {totalPages}
          </span>
          <div className="btn-group btn-group-sm">
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Anterior
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
