"use server";

import { getPageBySlug } from "@/data/loaders";
import { notFound } from "next/navigation";
import { SetPageAlternates, type Localization } from "@/context/page-alternates-context";
import { BlockRenderer } from "@/components/BlockRenderer";
import { PageParams } from "@/types";
import { ContentListHeadline } from "@/components/ContentListHeadline";

async function loader(slug: string) {
  const { data } = await getPageBySlug(slug);
  if (!data?.length) {
    return notFound();
  }
  return {
    blocks: data[0]?.blocks,
    title: data[0]?.title as string,
    localizations: data[0]?.localizations as Localization[] | undefined,
    headlineBackgroundUrl: data[0]?.pageHeadlineBackground?.url as string | undefined,
  };
}

export default async function DynamicPageRoute({
  params,
  searchParams,
}: PageParams & { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const { blocks, title, localizations, headlineBackgroundUrl } = await loader(slug);
  return (
    <>
      <SetPageAlternates localizations={localizations} />
      <ContentListHeadline
        headline={title}
        isMain={true}
        backgroundImageUrl={headlineBackgroundUrl}
      />
      <BlockRenderer blocks={blocks} searchParams={await searchParams} />
    </>
  );
}
