"use client";
import { FC, useTransition } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import CustomButton from "@/components/custom-ui-components/custom-button/custom-button";
import CustomIcon from "@/components/custom-ui-components/custom-icon/custom-icon";
import InlineSpinner from "@/components/custom-ui-components/custom-circular-progress/inline-spinner";
import { useTexts } from "@/context/locale-context";
import { scrollWindowTo } from "@/utils/scroll";

/** Room left between the fixed header and the top of the list after a page turn. */
const SCROLL_GAP_PX = 16;

/**
 * Brings the top of the paged list (the section the pager sits in) back into view, just below
 * the fixed header - the pager is at the bottom of the list, so the new page would otherwise
 * start off-screen. Measured on click: the page is scrolled by then, so the header is already
 * in its collapsed state, which is the one it keeps after the scroll.
 */
function scrollToListTop(pager: HTMLElement) {
  const list = pager.closest("section") ?? pager;
  const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
  scrollWindowTo(list.getBoundingClientRect().top + window.scrollY - Math.max(headerBottom, 0) - SCROLL_GAP_PX);
}

// Props interface for the main pagination component
interface PaginationProps {
  pageCount: number; // Total number of pages
  pageParam?: string; // Customize the query param name
}

// Props interface for the arrow buttons
interface PaginationArrowProps {
  direction: "left" | "right"; // Direction of the arrow
  href: string | null; // URL to navigate to - null when there is no page in that direction
  label: string; // Accessible name - the button only holds an icon
}

// Arrow button component for navigation
const PaginationArrow: FC<PaginationArrowProps> = ({ direction, href, label }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isLeft = direction === "left";

  return (
    <CustomButton
      onClick={(e) => {
        e.preventDefault();
        if (!href || isPending) return;
        // Client-side navigation without Next's own scroll handling, which would jump to the
        // top of the whole page - the list's top is where the new page starts
        startTransition(() => {
          router.push(href, { scroll: false });
        });
        scrollToListTop(e.currentTarget);
      }}
      variant="contained"
      color="primary"
      size="large"
      disableElevation
      // No page in that direction
      disabled={!href}
      aria-label={label}
      // Not the button's own `loading`: that disables it, and paging on by keyboard would lose the focus
      aria-busy={isPending || undefined}
      className="pagination-arrow"
    >
      {isPending ? (
        <InlineSpinner />
      ) : (
        <CustomIcon name={isLeft ? "chevronLeft" : "chevronRight"} fontSize="inherit" />
      )}
    </CustomButton>
  );
};

export function PaginationComponent({ pageCount, pageParam = "page" }: Readonly<PaginationProps>) {
  const { PAGINATION_PAGE_LABEL, PAGINATION_NAV_ARIA, PAGINATION_PREVIOUS_ARIA, PAGINATION_NEXT_ARIA } = useTexts();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Use the custom pageParam instead of hardcoded "page"
  const currentPage = Number(searchParams.get(pageParam)) || 1;

  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set(pageParam, pageNumber.toString());
    return `${pathname}?${params.toString()}`;
  };

  // A single page needs no pager
  if (pageCount <= 1) return null;

  return (
    <nav role="navigation" aria-label={PAGINATION_NAV_ARIA} className="pagination-nav">
      <ul className="pagination-list">
        {/* Left arrow */}
        <li>
          <PaginationArrow
            direction="left"
            href={currentPage > 1 ? createPageURL(currentPage - 1) : null}
            label={PAGINATION_PREVIOUS_ARIA}
          />
        </li>
        {/* Current page indicator */}
        <li>
          <span className="page-number">
            {PAGINATION_PAGE_LABEL} {currentPage} / {pageCount}
          </span>
        </li>
        {/* Right arrow */}
        <li>
          <PaginationArrow
            direction="right"
            href={currentPage < pageCount ? createPageURL(currentPage + 1) : null}
            label={PAGINATION_NEXT_ARIA}
          />
        </li>
      </ul>
    </nav>
  );
}
