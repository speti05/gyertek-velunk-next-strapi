import type { Locale } from '../src/i18n/get-strapi-texts';

const getPreviewPathname = (uid: string, { document }: { locale?: Locale; document: Record<string, unknown> }): string | null => {
  const { slug } = document as { slug?: string };

  switch (uid) {
    case 'api::article.article':
      return slug ? `/beszamolok/${slug}` : null;
    case 'api::event.event':
      return slug ? `/turaink/${slug}` : null;
    case 'api::blog.blog':
      return slug ? `/blog/${slug}` : null;
    case 'api::page.page':
      return slug ? `/${slug}` : null;
    case 'api::home-page.home-page':
      return '/';
    default:
      return null;
  }
};

export default ({ env }) => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET'),
  },
  apiToken: {
    salt: env('API_TOKEN_SALT'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT'),
    },
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
  },
  preview: {
    enabled: true,
    config: {
      allowedOrigins: env('CLIENT_URL'),
      async handler(uid: string, { documentId, locale, status }: { documentId: string; locale?: Locale; status: string }) {
        // The newsletter has no page on the website; Strapi renders the e-mail itself.
        if (uid === 'api::newsletter.newsletter') {
          const params = new URLSearchParams({ secret: env('PREVIEW_SECRET'), status });
          return `/api/newsletters/${encodeURIComponent(documentId)}/preview?${params.toString()}`;
        }

        // Resolve the slug from the same version that is being previewed, so entries
        // that have never been published still produce a preview URL.
        const document = await strapi
          .documents(uid as Parameters<typeof strapi.documents>[0])
          .findOne({ documentId, status: status as 'draft' | 'published' });
        const pathname = getPreviewPathname(uid, { locale, document });

        if (!pathname) return null;

        const urlSearchParams = new URLSearchParams({
          url: pathname,
          secret: env('PREVIEW_SECRET'),
          status,
        });

        return `${env('CLIENT_URL')}/api/preview?${urlSearchParams.toString()}`;
      },
    },
  },
});
