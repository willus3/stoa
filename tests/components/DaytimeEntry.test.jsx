import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import DaytimeEntry from '@/components/DaytimeEntry.jsx'

const concept = { slug: 'amor-fati', name: 'Amor Fati' }

describe('DaytimeEntry', () => {
  it('renders the concept name', () => {
    render(
      <DaytimeEntry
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
      <DaytimeEntry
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
      <DaytimeEntry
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
      <DaytimeEntry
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
