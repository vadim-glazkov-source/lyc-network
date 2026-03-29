export type Post = {
  id: string
  title: string
  content: string
  createdAt: string
  author: string
}

export type PostsResponse = {
  items: Post[]
  page: number
  limit: number
  total: number
  totalPages: number
}