import { describeArticleList, huDate } from "../../support/article-list-tests";
import { BLOG_PATHS, MAIN_BLOG_POST, MAIN_BLOG_POST_DESCRIPTION_WORD, PAGED_BLOG_POSTS } from "../../support/articles";
import { isoDateIn } from "../../support/content-list";

// Docs: docs-site/src/content/docs/blog/blog-bongeszese.mdx
// The blog posts are created by global-setup.ts - see support/articles.ts

describeArticleList({
  title: "Blog böngészése",
  collection: "blogs",
  listPath: BLOG_PATHS.list,
  entryPath: BLOG_PATHS.post,
  main: MAIN_BLOG_POST,
  descriptionWord: MAIN_BLOG_POST_DESCRIPTION_WORD,
  // Only the ASCII letters change case: the database lower-cases nothing else (SQLite)
  titleWord: "MIT vigyél",
  paged: PAGED_BLOG_POSTS,
  // A blog post shows the date the editors set (displayedDate), on the card and the page alike
  cardDate: (post) => huDate(isoDateIn(post.displayedIn!)),
  pageDate: (post) => huDate(isoDateIn(post.displayedIn!)),
  useCases: { list: "UC-BLOG-01", search: "UC-BLOG-02", pagination: "UC-BLOG-03" },
});
