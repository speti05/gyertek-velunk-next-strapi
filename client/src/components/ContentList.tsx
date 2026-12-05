import { getTexts } from "@/i18n/texts";
import { getRequestLocale } from "@/data/locale";
import { ArticleProps, ContentCollectionType, CustomSearchParams, EventProps } from "@/types";
import { getContent } from "@/data/loaders";

import { PaginationComponent } from "@/components/PaginationComponent";
import { SearchNoSSR } from "@/components/SearchNoSSR";
import { removeAccents } from "@/utils/text-utils";
import { ContentListHeadline } from "@/components/ContentListHeadline";
import { EmptyContent } from "@/components/EmptyContent";

interface ContentListProps {
  headline: string;
  searchParams: CustomSearchParams;
  query?: string;
  pageSize?: number;
  featured?: boolean;
  /** The card decides its own base path - see EventCard, BlogCard, BlogPostCard. */
  component: React.ComponentType<ArticleProps>;
  headlineAlignment?: "center" | "right" | "left";
  showSearch?: boolean;
  searchPlaceHolder?: string;
  page?: string;
  showPagination?: boolean;
  contentCollectionType: ContentCollectionType;
  isMainContentOfTheScreen?: boolean;
  overlay?: React.ReactNode;
}

async function loader<Type>(
  path: string,
  featured?: boolean,
  query?: string,
  page?: string,
  pageSize?: number
) {
  const { data, meta } = await getContent(path, featured, query, page, pageSize);
  return {
    data: (data as Type[]) || [],
    pageCount: meta?.pagination?.pageCount || 1,
  };
}

export async function ContentList({
  headline,
  pageSize,
  searchParams,
  featured,
  component,
  headlineAlignment = "center",
  showSearch,
  searchPlaceHolder,
  showPagination,
  contentCollectionType,
  isMainContentOfTheScreen = false,
  overlay,
}: Readonly<ContentListProps>) {
  const { CONTENT_LIST_EMPTY_TITLE, CONTENT_LIST_EMPTY_DESCRIPTION } = getTexts(await getRequestLocale());
  const pageParam = `${contentCollectionType}Page`;
  const path = `/api/${contentCollectionType}`;
  const queryParam = `${contentCollectionType}Query`;
  const page = searchParams?.[pageParam] || "1";
  const query = searchParams?.[queryParam] || "";
  const { data, pageCount } = await loader<EventProps>(path, featured, query, page, pageSize);
  const Component = component;

  const navigationId = removeAccents(headline);

  return (
    // data-collection tells the lists apart for the e2e tests (e2e/support/tours.ts)
    <section className="content-items content-items container" data-collection={contentCollectionType}>
      <ContentListHeadline
        headline={headline}
        alignment={headlineAlignment}
        isMain={isMainContentOfTheScreen}
        navigationId={navigationId}
      />
      <div className="content-items__body">
        {!!showSearch && (
          <SearchNoSSR
            placeHolder={searchPlaceHolder}
            contentCollectionType={contentCollectionType}
          />
        )}
        <div className="content-items__container--card">
          {data.length > 0 ? (
            data.map((article) => (
              <Component key={article.documentId} {...article} />
            ))
          ) : (
            <EmptyContent
              title={CONTENT_LIST_EMPTY_TITLE}
              description={CONTENT_LIST_EMPTY_DESCRIPTION}
            />
          )}
        </div>
        {showPagination && <PaginationComponent pageCount={pageCount} pageParam={pageParam} />}
        {overlay}
      </div>
    </section>
  );
}
