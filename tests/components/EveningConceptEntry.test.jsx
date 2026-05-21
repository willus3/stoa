import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import EveningConceptEntry from '@/components/EveningConceptEntry.jsx'

const concept = { slug: 'amor-fati', name: 'Amor Fati' }

describe('EveningConceptEntry', () => {
  it('renders the concept name', () => {
    render(
      <EveningConceptEntry
        concept={concept}
        comment=""
        onCommentChange={vi.fn()}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByText('Amor Fati')).toBeInTheDocument()
  })

  it('renders the current comment value in the textarea', () => {
    render(
      <EveningConceptEntry
        concept={concept}
        comment="A great lesson."
        onCommentChange={vi.fn()}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByDisplayValue('A great lesson.')).toBeInTheDocument()
  })

  it('calls onCommentChange with new value when textarea changes', () => {
    const onCommentChange = vi.fn()
    render(
      <EveningConceptEntry
        concept={concept}
        comment=""
        onCommentChange={onCommentChange}
        onRemove={vi.fn()}
      />
    )
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New note' } })
    expect(onCommentChange).toHaveBeenCalledWith('New note')
  })

  it('calls onRemove when the remove button is clicked', () => {
    const onRemove = vi.fn()
    render(
      <EveningConceptEntry
        concept={concept}
        comment=""
        onCommentChange={vi.fn()}
        onRemove={onRemove}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /remove amor fati/i }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
