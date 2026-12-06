import { GraphQLClient, gql } from "graphql-request";
import type { Post, PostEdge } from "../../types/domain";

const GRAPHQL_ENDPOINT =
  process.env.GRAPHCMS_ENDPOINT ||
  "https://api-ap-northeast-1.graphcms.com/v2/ckvxh19hm3h4r01z0b5udb1ao/master";

const REQUEST_TIMEOUT_MS = 8000;

/**
 * A CMS outage must never break a deploy or a page render, so every request is
 * time-boxed and every failure resolves to an empty result.
 */
const fetchWithTimeout = (
  url: string,
  options: RequestInit = {}
): Promise<Response> =>
  fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

/**
 * graphql-request also types `fetch` to accept a full `Request`, whose default
 * stringification would be "[object Object]". Only the URL is meaningful here,
 * so each of the three accepted input forms is read explicitly.
 */
const toUrlString = (input: RequestInfo | URL): string => {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
};

// The wrapper is a plain (url, init) implementation, which satisfies the
// narrower half of graphql-request's overloads.
const client = new GraphQLClient(GRAPHQL_ENDPOINT, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) =>
    fetchWithTimeout(toUrlString(input), init),
});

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

interface PostsQueryResult {
  postsConnection: { edges: PostEdge[] | null } | null;
}

interface PostDetailsQueryResult {
  post: Post | null;
}

/** The shape of a GraphQL error we care about for logging. */
const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Runs a CMS query, degrading to `fallback` with one warning on any failure. */
const safely = async <T>(
  scope: string,
  request: () => Promise<T>,
  fallback: T
): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    console.warn(`[blog] ${scope}: ${errorMessage(error)}`);
    return fallback;
  }
};

export const getPosts = (): Promise<PostEdge[]> =>
  safely<PostEdge[]>(
    "Could not load posts",
    async () => {
      const result = await client.request<PostsQueryResult>(POSTS_QUERY);
      const edges = result.postsConnection?.edges;

      // A malformed edge should be skipped rather than crash a page render.
      return Array.isArray(edges)
        ? edges.filter((edge) => Boolean(edge?.node?.slug))
        : [];
    },
    []
  );

export const getPostDetails = (slug: string | undefined): Promise<Post | null> => {
  if (!slug) return Promise.resolve(null);

  return safely<Post | null>(
    `Could not load post "${slug}"`,
    async () => {
      const result = await client.request<PostDetailsQueryResult>(
        POST_DETAILS_QUERY,
        { slug }
      );
      return result.post ?? null;
    },
    null
  );
};
