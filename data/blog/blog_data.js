import { GraphQLClient, gql } from "graphql-request";

const GRAPHQL_ENDPOINT =
  process.env.GRAPHCMS_ENDPOINT ||
  "https://api-ap-northeast-1.graphcms.com/v2/ckvxh19hm3h4r01z0b5udb1ao/master";

const REQUEST_TIMEOUT_MS = 8000;

/**
 * A CMS outage must never break a deploy or a page render, so every request is
 * time-boxed and every failure resolves to an empty result.
 */
const fetchWithTimeout = (url, options = {}) =>
  fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

const client = new GraphQLClient(GRAPHQL_ENDPOINT, { fetch: fetchWithTimeout });

const POSTS_QUERY = gql`
  query Posts {
    postsConnection(orderBy: createdAt_DESC) {
      edges {
        node {
          createdAt
          updatedAt
          slug
          title
          metaDescription
        }
      }
    }
  }
`;

const POST_DETAILS_QUERY = gql`
  query PostDetails($slug: String!) {
    post(where: { slug: $slug }) {
      author {
        bio
        author
        id
        photo {
          url
        }
      }
      createdAt
      publishedAt
      updatedAt
      slug
      title
      metaDescription
      featuredImage {
        url
      }
      categories {
        name
        slug
      }
      content {
        raw
        markdown
      }
      markdown
    }
  }
`;

/** Runs a CMS query, degrading to `fallback` with one warning on any failure. */
const safely = async (scope, request, fallback) => {
  try {
    return await request();
  } catch (error) {
    console.warn(`[blog] ${scope}: ${error.message}`);
    return fallback;
  }
};

export const getPosts = () =>
  safely(
    "Could not load posts",
    async () => {
      const result = await client.request(POSTS_QUERY);
      const edges = result?.postsConnection?.edges;

      // A malformed edge should be skipped rather than crash a page render.
      return Array.isArray(edges)
        ? edges.filter((edge) => Boolean(edge?.node?.slug))
        : [];
    },
    []
  );

export const getPostDetails = (slug) => {
  if (!slug) return null;

  return safely(
    `Could not load post "${slug}"`,
    async () => {
      const result = await client.request(POST_DETAILS_QUERY, { slug });
      return result?.post ?? null;
    },
    null
  );
};
