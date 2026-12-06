/**
 * Shared domain types.
 *
 * The blog content comes from a headless CMS over GraphQL, so the shapes below
 * mirror the queries in `data/blog/blog_data.ts` rather than being invented.
 */

/** One entry in the blog listing (`postsConnection.edges[]`). */
export interface PostNode {
  createdAt: string;
  updatedAt: string;
  slug: string;
  title: string;
  metaDescription: string | null;
}

export interface PostEdge {
  node: PostNode;
}

interface PostAuthor {
  bio: string | null;
  author: string;
  id: string;
  photo: { url: string | null } | null;
}

interface PostCategory {
  name: string;
  slug: string;
}

/** A single blog post, as returned by the `post(where: …)` query. */
export interface Post {
  author: PostAuthor | null;
  createdAt: string;
  publishedAt: string | null;
  updatedAt: string;
  slug: string;
  title: string;
  metaDescription: string | null;
  featuredImage: { url: string | null } | null;
  categories: PostCategory[];
  content: { raw: string | null; markdown: string | null } | null;
  /** Raw markdown of the post body; absent when the CMS has no body yet. */
  markdown: string | null;
}

/** A project entry shown on the timeline. */
export interface Project {
  title: string;
  description: string;
  link?: string;
}

/** A newsletter subscriber, as returned by the Mailchimp list endpoint. */
export interface Subscriber {
  id: string;
  email_address: string;
  full_name: string | null;
  vip: boolean;
  last_changed: string;
}

/** Payload of `GET /api/subscribers`. */
export interface SubscribersResponse {
  members: Subscriber[];
  total_items: number;
  error?: string;
}

/** A navigation or social link. */
export interface NavLink {
  href: string;
  label: string;
}

/** The `button` prop accepted by the page hero. */
export interface HeaderButtonConfig {
  title: string;
  href?: string;
  external?: boolean;
  highEmphasis?: boolean;
  onClick?: () => void;
}
