import { useEffect, useState } from 'react'

function FeedPage() {
  const [posts, setPosts] = useState<any[]>([])

  useEffect(() => {
    setPosts([
      { id: 1, title: 'Пост 1', content: 'Контент поста' },
      { id: 2, title: 'Пост 2', content: 'Еще контент' },
    ])
  }, [])

  return (
    <div>
      <h1>Лента публикаций</h1>

      {posts.map((post) => (
        <div key={post.id}>
          <h3>{post.title}</h3>
          <p>{post.content}</p>
        </div>
      ))}
    </div>
  )
}

export default FeedPage