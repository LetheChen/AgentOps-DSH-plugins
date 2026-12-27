// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { makeTranslate } from '@deepseek-ai/dsh-client-test-runtime'

import { zh } from '../src/client/menu-locales.js'
import { AgentOpsGroupPanel, type AgentOpsGroupCard } from '../src/client/group-panel.js'

afterEach(() => {
  cleanup()
})

const t = makeTranslate(zh)

function card(id: string, label: string): AgentOpsGroupCard {
  return {
    id,
    label: () => label,
    icon: ({ size }) => <svg data-testid={`icon-${id}`} width={size} height={size} />,
  }
}

describe('AgentOps group overview panel', () => {
  it('renders the group title, description, and every child card', () => {
    render(
      <AgentOpsGroupPanel
        t={t}
        title={() => '智能体管理'}
        cards={[card('agentops-workflows', '工作流管理'), card('agentops-agents', 'Agent 管理')]}
        openPanel={() => {}}
      />,
    )

    expect(screen.getByRole('heading', { name: '智能体管理' })).toBeDefined()
    expect(screen.getByText(t('group.description'))).toBeDefined()
    expect(screen.getByRole('button', { name: /工作流管理/ })).toBeDefined()
    expect(screen.getByRole('button', { name: /Agent 管理/ })).toBeDefined()
    expect(screen.getByTestId('icon-agentops-workflows')).toBeDefined()
    expect(screen.getByTestId('icon-agentops-agents')).toBeDefined()
  })

  it('opens the selected child panel and passes its id', () => {
    const openPanel = vi.fn<(id: string) => void>()
    render(
      <AgentOpsGroupPanel
        t={t}
        title={() => '智能体管理'}
        cards={[card('agentops-workflows', '工作流管理'), card('agentops-agents', 'Agent 管理')]}
        openPanel={openPanel}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Agent 管理/ }))
    expect(openPanel).toHaveBeenCalledTimes(1)
    expect(openPanel).toHaveBeenCalledWith('agentops-agents')
  })

  it('renders an empty grid when a section has no child cards', () => {
    render(
      <AgentOpsGroupPanel
        t={t}
        title={() => '空分组'}
        cards={[]}
        openPanel={() => {}}
      />,
    )

    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.getByRole('heading', { name: '空分组' })).toBeDefined()
  })
})
