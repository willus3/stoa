import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}))

import ConceptCard from '@/components/ConceptCard.jsx'

const concept = {
  id: '1',
  slug: 'dichotomy-of-control',
  name: 'Dichotomy of Control',
  summary: 'Only your judgments and actions are truly yours.',
  philosopher: 'Epictetus',
  dailyLoop: 'morning',
}

describe('ConceptCard', () => {
  it('renders the concept name', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('Dichotomy of Control')).toBeInTheDocument()
  })

  it('renders the one-line summary', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('Only your judgments and actions are truly yours.')).toBeInTheDocument()
  })

  it('renders the philosopher name', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('Epictetus')).toBeInTheDocument()
  })

  it('links to the concept detail page', () => {
    render(<ConceptCard concept={concept} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/concepts/dichotomy-of-control')
  })

  it('displays the daily loop badge', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('morning')).toBeInTheDocument()
  })
})
