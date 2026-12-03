type PaginationProps = {
  totalPages: number;
  currentPage?: number;
  onPageChange: (page: number) => void;
};

const Pagination = ({
  totalPages,
  currentPage = 1,
  onPageChange,
}: PaginationProps) => {
  const pages = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])]
    .filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);

  return (
    <nav aria-label="Product pages" className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Go to previous page"
        className="store-secondary"
      >
        Previous
      </button>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          aria-current={page === currentPage ? "page" : undefined}
          className={`min-w-11 min-h-11 px-2 font-bold text-sm rounded-control border transition-colors ${
            page === currentPage
              ? "bg-primary text-white border-primary"
              : "border-border text-text hover:border-primary hover:text-primary"
          }`}
        >
          {page}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="Go to next page"
        className="store-secondary"
      >
        Next
      </button>
    </nav>
  );
};

export default Pagination;
