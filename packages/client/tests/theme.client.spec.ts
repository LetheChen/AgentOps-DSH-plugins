// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { applyAgentOpsTheme, resolveTheme } from '../src/client/styles/all.js'

afterEach(() => {
  document.body.removeAttribute('data-ds-dark-theme')
  document.documentElement.removeAttribute('data-ds-theme-source')
  document.body.innerHTML = ''
})

describe('AgentOps surface theme', () => {
  it('follows the host resolved scheme under the system preference', () => {
    document.documentElement.dataset.dsThemeSource = 'system'
    document.body.setAttribute('data-ds-dark-theme', '')
    expect(resolveTheme()).toBe('dark')
    document.body.removeAttribute('data-ds-dark-theme')
    expect(resolveTheme()).toBe('light')
  })

  it('stamps the resolved palette onto every surface root', () => {
    document.documentElement.dataset.dsThemeSource = 'system'
    document.body.innerHTML = '<div class="agentops-surface"></div><div class="agentops-theme-scope"></div>'
    document.body.removeAttribute('data-ds-dark-theme')
    applyAgentOpsTheme('auto')
    for (const element of document.querySelectorAll<HTMLElement>('.agentops-surface, .agentops-theme-scope')) {
      expect(element.dataset.theme).toBe('light')
    }
    document.body.setAttribute('data-ds-dark-theme', '')
    applyAgentOpsTheme('auto')
    for (const element of document.querySelectorAll<HTMLElement>('.agentops-surface, .agentops-theme-scope')) {
      expect(element.dataset.theme).toBe('dark')
    }
  })

  it('keeps an explicit palette when one is requested', () => {
    document.body.innerHTML = '<div class="agentops-surface"></div>'
    document.body.removeAttribute('data-ds-dark-theme')
    applyAgentOpsTheme('dark')
    expect(document.querySelector<HTMLElement>('.agentops-surface')?.dataset.theme).toBe('dark')
    applyAgentOpsTheme('light')
    expect(document.querySelector<HTMLElement>('.agentops-surface')?.dataset.theme).toBe('light')
  })
})
