import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import EveningPrompt from '@/components/EveningPrompt.jsx'

const allConcepts = [
  { slug: 'amor-fati', name: 'Amor Fati' },
  { slug: 'memento-mori', name: 'Memento Mori' },
  { slug: 'equanimity', name: 'Equanimity' },
]

describe('EveningPrompt', () => {
  it('renders the question', () => {
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    expect(screen.getByText('What did you do well today?')).toBeInTheDocument()
  })

  it('renders the current text in the textarea', () => {
    render(
      <EveningPrompt
        question="What did you do well today?"
        text="I stayed calm."
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    expect(screen.getByDisplayValue('I stayed calm.')).toBeInTheDocument()
  })

  it('calls onTextChange when the textarea changes', () => {
    const onTextChange = vi.fn()
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={onTextChange}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New reflection' } })
    expect(onTextChange).toHaveBeenCalledWith('New reflection')
  })

  it('renders a chip for each tagged concept', () => {
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={['amor-fati']}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    expect(screen.getByText('Amor Fati')).toBeInTheDocument()
  })

  it('calls onRemoveConcept when a chip remove button is clicked', () => {
    const onRemoveConcept = vi.fn()
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={['amor-fati']}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={onRemoveConcept}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /remove amor fati/i }))
    expect(onRemoveConcept).toHaveBeenCalledWith('amor-fati')
  })

  it('calls onAddConcept when a concept is selected from the picker', () => {
    const onAddConcept = vi.fn()
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={onAddConcept}
        onRemoveConcept={vi.fn()}
      />
    )
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'amor-fati' } })
    expect(onAddConcept).toHaveBeenCalledWith('amor-fati')
  })
})
