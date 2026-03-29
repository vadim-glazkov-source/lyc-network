type PostCardProps = {
  title: string
  content: string
  author: string
}

function PostCard({ title, content, author }: PostCardProps) {
  return (
    <article className="card post-card">
      <div className="post-meta">
        <span>{author}</span>
        <span>Недавно</span>
      </div>

      <h3>{title}</h3>
      <p>{content}</p>
    </article>
  )
}

export default PostCard