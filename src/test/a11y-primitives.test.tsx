import { describe, expect, it, afterEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { I18nProvider } from '../lib/i18n'
import { DataTable } from '../components/ui/data'
import { OtpInput, TabPanel, Tabs } from '../components/ui/primitives'

afterEach(cleanup)

/* ---------------- R34: DataTable keyboard path ---------------- */

describe('R34 — DataTable rows are reachable by keyboard', () => {
  it('renders the primary cell as a button that opens the row with Enter and Space', async () => {
    const onRowClick = vi.fn()
    const rows = [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }]
    render(
      <I18nProvider>
        <DataTable caption="Demo" rows={rows} rowKey={(r) => r.id} onRowClick={onRowClick} columns={[{ key: 'name', header: 'Name', render: (r) => r.name }, { key: 'id', header: 'Id', render: (r) => r.id }]} />
      </I18nProvider>,
    )
    const table = screen.getByRole('table', { name: 'Demo' })
    const beta = within(table).getByRole('button', { name: 'Beta' })
    const user = userEvent.setup()
    beta.focus()
    await user.keyboard('{Enter}')
    expect(onRowClick).toHaveBeenCalledTimes(1)
    expect(onRowClick).toHaveBeenLastCalledWith(rows[1])
    await user.keyboard(' ')
    expect(onRowClick).toHaveBeenCalledTimes(2)
    // Mouse users can still click anywhere on the row.
    fireEvent.click(within(table).getByText('a'))
    expect(onRowClick).toHaveBeenLastCalledWith(rows[0])
  })
})

/* ---------------- R35: OTP slots stay put ---------------- */

function Otp({ initial = '' }: { initial?: string }) {
  const [v, setV] = useState(initial)
  return (
    <>
      <OtpInput label="Code" value={v} onChange={setV} />
      <output data-testid="value">{v}</output>
    </>
  )
}

const slots = () => Array.from({ length: 6 }, (_, i) => (screen.getByLabelText(`Code ${i + 1}`) as HTMLInputElement).value)

describe('R35 — OtpInput keeps digits in their slots', () => {
  it('clearing a middle slot does not shift the following digits', () => {
    render(<Otp />)
    '123456'.split('').forEach((d, i) => fireEvent.change(screen.getByLabelText(`Code ${i + 1}`), { target: { value: d } }))
    expect(screen.getByTestId('value').textContent).toBe('123456')
    fireEvent.change(screen.getByLabelText('Code 3'), { target: { value: '' } })
    expect(slots()).toEqual(['1', '2', '', '4', '5', '6'])
    expect(screen.getByTestId('value').textContent).toBe('12456')
    fireEvent.change(screen.getByLabelText('Code 3'), { target: { value: '9' } })
    expect(slots()).toEqual(['1', '2', '9', '4', '5', '6'])
    expect(screen.getByTestId('value').textContent).toBe('129456')
  })

  it('typing in slot 5 with two digits entered lands in slot 5', () => {
    render(<Otp initial="12" />)
    fireEvent.change(screen.getByLabelText('Code 5'), { target: { value: '7' } })
    expect(slots()).toEqual(['1', '2', '', '', '7', ''])
    expect(document.activeElement).toBe(screen.getByLabelText('Code 6'))
  })

  it('still accepts a pasted code and auto-advances', () => {
    render(<Otp />)
    fireEvent.paste(screen.getByLabelText('Code 1'), { clipboardData: { getData: () => '98-76 54' } })
    expect(slots()).toEqual(['9', '8', '7', '6', '5', '4'])
    expect(screen.getByTestId('value').textContent).toBe('987654')
  })

  it('phone autofill of the whole code into the first box fills every box', () => {
    render(<Otp />)
    fireEvent.change(screen.getByLabelText('Code 1'), { target: { value: '424242' } })
    expect(slots()).toEqual(['4', '2', '4', '2', '4', '2'])
    expect(screen.getByTestId('value').textContent).toBe('424242')
  })

  it('two fast digits in one box spread to the next box', () => {
    render(<Otp initial="1" />)
    fireEvent.change(screen.getByLabelText('Code 2'), { target: { value: '23' } })
    expect(slots()).toEqual(['1', '2', '3', '', '', ''])
    expect(document.activeElement).toBe(screen.getByLabelText('Code 4'))
  })

  it('replacing a filled box keeps only the new digit', () => {
    render(<Otp initial="123" />)
    fireEvent.change(screen.getByLabelText('Code 2'), { target: { value: '29' } })
    expect(slots()).toEqual(['1', '9', '3', '', '', ''])
  })
})

/* ---------------- R36: Tabs keyboard model ---------------- */

function DemoTabs({ dir }: { dir: 'ltr' | 'rtl' }) {
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a')
  return (
    <div dir={dir}>
      <Tabs idBase="demo" label="Sections" value={tab} onChange={setTab} tabs={[{ id: 'a', label: 'One' }, { id: 'b', label: 'Two' }, { id: 'c', label: 'Three' }]} />
      <TabPanel idBase="demo" tabId={tab}>Panel {tab}</TabPanel>
    </div>
  )
}

describe('R36 — Tabs: roving tabindex, arrow keys (RTL-aware), Home/End, panel association', () => {
  it('only the selected tab is tabbable and it controls a labelled tabpanel', () => {
    render(<DemoTabs dir="ltr" />)
    const [one, two, three] = screen.getAllByRole('tab')
    expect([one.tabIndex, two.tabIndex, three.tabIndex]).toEqual([0, -1, -1])
    const panel = screen.getByRole('tabpanel', { name: 'One' })
    expect(one).toHaveAttribute('aria-controls', panel.id)
    expect(panel).toHaveAttribute('aria-labelledby', one.id)
  })

  it('ArrowRight/ArrowLeft move in LTR, Home/End jump, focus follows selection', async () => {
    render(<DemoTabs dir="ltr" />)
    const user = userEvent.setup()
    await user.tab()
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel b')
    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus() // wraps
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'One' }).tabIndex).toBe(0)
    expect(screen.getByRole('tab', { name: 'Three' }).tabIndex).toBe(-1)
  })

  it('in RTL ArrowLeft goes to the next tab and ArrowRight to the previous', async () => {
    render(<DemoTabs dir="rtl" />)
    const user = userEvent.setup()
    await user.tab()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel b')
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus()
  })
})
