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
      markdown
      aiGenerated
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

/**
 * Whether a CMS edge carries everything the listing renders.
 *
 * This is checked once, here, rather than in each consumer: the listing sorts by
 * `createdAt` and prints `title`, so a node with a slug but a null title used to
 * render the word "null" and a missing date sorted as 1970. Enforcing the
 * invariant at the boundary lets the page assume a usable node.
 */
const isRenderableEdge = (edge: PostEdge | null | undefined): edge is PostEdge => {
  const node: unknown = edge?.node;
  if (typeof node !== "object" || node === null) return false;

  const slug: unknown = Reflect.get(node, "slug");
  const title: unknown = Reflect.get(node, "title");
  const createdAt: unknown = Reflect.get(node, "createdAt");

  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    typeof title === "string" &&
    typeof createdAt === "string" &&
    !Number.isNaN(new Date(createdAt).getTime())
  );
};

export const getPosts = (): Promise<PostEdge[]> =>
  safely<PostEdge[]>(
    "Could not load posts",
    async () => {
      const result = await client.request<PostsQueryResult>(POSTS_QUERY);
      const edges = result.postsConnection?.edges;

      // A malformed edge should be skipped rather than crash a page render.
      return Array.isArray(edges) ? edges.filter(isRenderableEdge) : [];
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
      const post = result.post ?? null;

      // The page renders `title` and dates unconditionally, so a post missing
      // them is treated as not found rather than crashing the render.
      if (!post || typeof post.title !== "string") return null;

      return post;
    },
    null
  );
};
