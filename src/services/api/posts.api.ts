import { posts } from '../../mocks/data/posts'
import type { PostsResponse } from '../../types/post'

export const getPosts = async (page: number, limit: number): Promise<PostsResponse> => {
  const start = (page - 1) * limit
  const end = start + limit
  const items = posts.slice(start, end)

  return {
    items,
    page,
    limit,
    total: posts.length,
    totalPages: Math.ceil(posts.length / limit),
  }
}