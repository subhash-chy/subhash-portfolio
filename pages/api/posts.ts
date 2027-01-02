import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod } from "../../lib/api";
import { getPosts } from "../../data/blog/blog_data";
import type { PostEdge } from "../../types/domain";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<PostEdge[]>
) {
  if (!allowMethod(req, res, "GET")) return;

  try {
    const posts = await getPosts();
    // getPosts() already degrades to [] when the CMS is unreachable
    return res.status(200).json(posts);
  } catch {
    return res.status(200).json([]);
  }
}
