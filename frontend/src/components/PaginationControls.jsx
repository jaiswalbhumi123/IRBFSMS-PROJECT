/**
 * Reusable table pagination bar shared across employee and admin modules.
 */
export default function PaginationControls({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemLabel = 'items',
  accentColor = '#2563eb'
}) {
  if (!totalItems || totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 16,
        paddingTop: 14,
        borderTop: '1px solid #e2e8f0',
        flexWrap: 'wrap',
        gap: 10
      }}
    >
      <span style={{ fontSize: '13px', color: '#64748b' }}>
        Showing <strong>{indexOfFirst + 1}</strong> to{' '}
        <strong>{Math.min(indexOfLast, totalItems)}</strong> of{' '}
        <strong>{totalItems}</strong> {itemLabel}
      </span>

      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
          disabled={currentPage === 1}
          style={{
            padding: '5px 12px',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            background: currentPage === 1 ? '#f8fafc' : '#fff',
            color: currentPage === 1 ? '#94a3b8' : '#334155',
            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 600
          }}
        >
          ← Prev
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <button
            type="button"
            key={page}
            onClick={() => onPageChange(page)}
            style={{
              padding: '5px 10px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              background: currentPage === page ? accentColor : '#fff',
              color: currentPage === page ? '#fff' : '#334155',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 13
            }}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage === totalPages || totalPages === 0}
          style={{
            padding: '5px 12px',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            background: currentPage === totalPages || totalPages === 0 ? '#f8fafc' : '#fff',
            color: currentPage === totalPages || totalPages === 0 ? '#94a3b8' : '#334155',
            cursor: currentPage === totalPages || totalPages === 0 ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 600
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
