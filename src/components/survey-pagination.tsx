import { Fragment } from "react";
import { Button } from "@/components/ui/button";

function getPageNumbers(page: number, lastPage: number) {
  if (lastPage <= 7) {
    return Array.from({ length: lastPage }, (_, index) => index + 1);
  }

  const firstMiddlePage = Math.min(Math.max(page - 1, 2), lastPage - 3);
  return [
    1,
    firstMiddlePage,
    firstMiddlePage + 1,
    firstMiddlePage + 2,
    lastPage,
  ];
}

type SurveyPaginationProps = {
  page: number;
  lastPage: number;
  onPageChange: (page: number) => void;
};

export function SurveyPagination({
  page,
  lastPage,
  onPageChange,
}: SurveyPaginationProps) {
  const pageNumbers = getPageNumbers(page, lastPage);

  return (
    <nav
      aria-label="募集一覧のページ移動"
      className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
    >
      <Button
        type="button"
        variant="outline"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
      >
        前へ
      </Button>
      {pageNumbers.map((number, index) => (
        <Fragment key={number}>
          {index > 0 && number - pageNumbers[index - 1] > 1 && (
            <span aria-hidden="true" className="text-muted-foreground">
              …
            </span>
          )}
          <Button
            type="button"
            variant={number === page ? "default" : "outline"}
            className="min-w-8"
            aria-current={number === page ? "page" : undefined}
            aria-label={`${number}ページ目`}
            onClick={() => onPageChange(number)}
          >
            {number}
          </Button>
        </Fragment>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={page === lastPage}
        onClick={() => onPageChange(page + 1)}
      >
        次へ
      </Button>
    </nav>
  );
}
