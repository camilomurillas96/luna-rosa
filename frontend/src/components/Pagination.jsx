import React from 'react';

const getPageItems = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis-end', totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      'ellipsis-start',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    'ellipsis-start',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis-end',
    totalPages,
  ];
};

const Pagination = ({ itemsPerPage, totalItems, paginate, currentPage }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  if (totalPages <= 1) return null;

  const pageItems = getPageItems(currentPage, totalPages);

  return (
    <nav className="pagination-container" aria-label="Paginación">
      <div className="pagination-info">
        Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong> ({totalItems} registros)
      </div>
      <ul className="pagination">
        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
          <button
            type="button"
            onClick={() => currentPage > 1 && paginate(currentPage - 1)}
            disabled={currentPage === 1}
            className="page-link page-nav"
            aria-label="Página anterior"
          >
            ‹ Anterior
          </button>
        </li>

        {pageItems.map((item) => {
          if (typeof item === 'string') {
            return (
              <li key={item} className="page-item ellipsis" aria-hidden="true">
                <span className="page-ellipsis">…</span>
              </li>
            );
          }

          return (
            <li key={item} className={`page-item ${currentPage === item ? 'active' : ''}`}>
              <button
                type="button"
                onClick={() => paginate(item)}
                className="page-link"
                aria-current={currentPage === item ? 'page' : undefined}
              >
                {item}
              </button>
            </li>
          );
        })}

        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
          <button
            type="button"
            onClick={() => currentPage < totalPages && paginate(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="page-link page-nav"
            aria-label="Página siguiente"
          >
            Siguiente ›
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Pagination;
