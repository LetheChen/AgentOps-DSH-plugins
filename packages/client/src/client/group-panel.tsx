/**
 * Overview page for one AgentOps sidebar group.
 *
 * The sidebar exposes each group as a top-level entry and expands its child
 * pages while the group is active. This page is the group's landing surface:
 * it lists the child pages as cards and opens the selected main panel through
 * the injected layout callback.
 *
 * @module @agentops-dsh/dsh-client/group-panel
 */

import type { ReactElement } from 'react'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'

import type { MENU_NS } from './menu-locales.js'

/** One child page card rendered on a group overview. */
export interface AgentOpsGroupCard {
  /** Main-panel id opened by this card. */
  readonly id: string
  /** Locale-aware visible card label. */
  readonly label: () => string
  /** Panel glyph shown beside the label. */
  readonly icon: (props: { readonly size?: number }) => ReactElement
}

/** Injected and localized props of an AgentOps group overview panel. */
export interface AgentOpsGroupPanelProps {
  readonly t: PropsLocale<typeof MENU_NS>['t']
  readonly title: () => string
  readonly cards: readonly AgentOpsGroupCard[]
  readonly openPanel: (id: string) => void
}

/**
 * Render the group heading and a grid of child-page cards.
 * @param props - Localized title, cards, and navigation callback.
 * @returns The group overview page.
 */
export function AgentOpsGroupPanel({ t, title, cards, openPanel }: AgentOpsGroupPanelProps): ReactElement {
  return (
    <div className="ao-page agentops-surface ao-group-page" data-agentops-group-panel>
      <header className="ao-page-header">
        <div className="ao-page-heading">
          <h1 className="ao-page-title">{title()}</h1>
          <p className="ao-page-description">{t('group.description')}</p>
        </div>
      </header>
      <div className="ao-group-grid">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.id}
              type="button"
              className="ao-card ao-group-card"
              data-agentops-group-card={card.id}
              onClick={() => { openPanel(card.id) }}
            >
              <span className="ao-group-card-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <span className="ao-group-card-title">{card.label()}</span>
              <span className="ao-group-card-arrow" aria-hidden="true">→</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
