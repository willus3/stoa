import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}))

import MorningConceptCard from '@/components/MorningConceptCard.jsx'

const concept = {
  slug: 'amor-fati',
  name: 'Amor Fati',
  summary: 'Love your fate.',
}

describe('MorningConceptCard', () => {
  it('renders the concept name', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.getByText('Amor Fati')).toBeInTheDocument()
  })

  it('renders the summary', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.getByText('Love your fate.')).toBeInTheDocument()
  })

  it('links to the concept detail page', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/concepts/amor-fati')
  })

  it('shows a done indicator when done is true', () => {
    render(<MorningConceptCard concept={concept} done={true} />)
    expect(screen.getByTestId('done-indicator')).toBeInTheDocument()
  })

  it('does not show done indicator when done is false', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.queryByTestId('done-indicator')).not.toBeInTheDocument()
  })
})
