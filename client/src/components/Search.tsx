"use client";

import { useTexts } from "@/context/locale-context";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import CustomTextInput from "@/components/custom-ui-components/custom-text-input/custom-text-input";
import { ContentCollectionType } from "@/types";

interface SearchProps {
  placeHolder?: string;
  contentCollectionType: ContentCollectionType;
}

export function Search({ placeHolder, contentCollectionType }: Readonly<SearchProps>) {
  const { SEARCH_PLACEHOLDER } = useTexts();
  // Get access to URL search parameters, routing, and current pathname
  const searchParams = useSearchParams();
  const { replace } = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  // Create a debounced search handler that only triggers 300ms after the user stops typing
  const handleSearch = useDebouncedCallback((term: string) => {
    // Create a new URLSearchParams instance with current params
    const params = new URLSearchParams(searchParams);
    // Reset to first page whenever search term changes
    params.set(`${contentCollectionType}Page`, "1");

    // Update URL search parameters based on search term
    if (term) {
      params.set(`${contentCollectionType}Query`, term);
    } else {
      params.delete(`${contentCollectionType}Query`);
    }

    // Update the URL without triggering a page refresh
    // scroll: false prevents the page from jumping to top
    startTransition(() => {
      replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }, 300);

  return (
    <div className="search">
      <CustomTextInput
        type="text"
        loading={isPending}
        placeholder={placeHolder ?? SEARCH_PLACEHOLDER}
        // Call handleSearch whenever input value changes
        onChange={(e) => handleSearch(e.target.value)}
        // Initialize input with existing search query from URL
        defaultValue={searchParams.get(`${contentCollectionType}Query`)?.toString()}
      />
    </div>
  );
}
