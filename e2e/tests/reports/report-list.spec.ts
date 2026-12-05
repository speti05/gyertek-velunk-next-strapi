import { formatDateRange } from "@client/utils/format-date";
import { describeArticleList, huDate } from "../../support/article-list-tests";
import { MAIN_REPORT, MAIN_REPORT_DESCRIPTION_WORD, PAGED_REPORTS, REPORT_PATHS } from "../../support/articles";
import { isoDateIn } from "../../support/content-list";

// Docs: docs-site/src/content/docs/beszamolok/beszamolok-bongeszese.mdx
// The reports are created by global-setup.ts - see support/articles.ts

describeArticleList({
  title: "Beszámolók böngészése",
  collection: "articles",
  listPath: REPORT_PATHS.list,
  entryPath: REPORT_PATHS.report,
  main: MAIN_REPORT,
  descriptionWord: MAIN_REPORT_DESCRIPTION_WORD,
  titleWord: "bükkben",
  paged: PAGED_REPORTS,
  // The card shows the first day of the tour, the page the whole range
  cardDate: (report) => huDate(isoDateIn(report.startIn!)),
  pageDate: (report) => formatDateRange(isoDateIn(report.startIn!), isoDateIn(report.endIn!), "hu")!,
  useCases: { list: "UC-REPORT-01", search: "UC-REPORT-02", pagination: "UC-REPORT-03" },
});
