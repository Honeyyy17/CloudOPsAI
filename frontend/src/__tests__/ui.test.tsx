import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Badge, Kpi } from '../components/ui'
describe('ui components',()=>{
  it('renders badge + kpi',()=>{
    render(<div><Badge value="critical"/><Kpi label="CPU" value="42%" sub="host"/></div>)
    expect(screen.getByText('critical')).toBeInTheDocument()
    expect(screen.getByText('42%')).toBeInTheDocument()
  })
})
