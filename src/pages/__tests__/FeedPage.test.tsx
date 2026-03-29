import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import FeedPage from '../FeedPage'

describe('FeedPage', () => {
  it('renders feed title', () => {
    render(<FeedPage />)
    expect(screen.getByText(/Лента публикаций/i)).toBeInTheDocument()
  })
})