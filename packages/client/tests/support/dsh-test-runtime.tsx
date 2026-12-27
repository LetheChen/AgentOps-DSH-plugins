/**
 * Test-only stand-ins for the DSH client test runtime. The full DSH helper
 * boots browser bundles and requires the complete DSH runtime workspace; the
 * standalone plugin only needs translation helpers and the two shell-overlay
 * slot cases used by its client tests.
 */

import { useSyncExternalStore, type ComponentType, type ReactElement } from 'react'
import { render, type RenderResult } from '@testing-library/react'

interface Registration {
  readonly name: string
  readonly options: {
    readonly id?: string
    readonly inject?: () => Record<string, unknown>
  }
  readonly Component: ComponentType<Record<string, unknown>>
}

interface ObservableSnapshot {
  getSnapshot(): unknown
  subscribe(listener: () => void): () => void
}

function bindHooks(injected: Record<string, unknown>): Record<string, unknown> {
  const hooks = injected.hooks
  if (hooks === null || typeof hooks !== 'object') return injected
  const resolved: Record<string, unknown> = { ...injected }
  for (const [name, source] of Object.entries(hooks as Record<string, ObservableSnapshot>)) {
    const hookName = `use${name.charAt(0).toUpperCase()}${name.slice(1)}`
    resolved[hookName] = <T,>(selector: (value: unknown) => T): T => useSyncExternalStore(
      listener => source.subscribe(listener),
      () => selector(source.getSnapshot()),
    )
  }
  return resolved
}

function BoundRegistration({ registration }: { readonly registration: Registration }): ReactElement {
  const injected = registration.options.inject?.() ?? {}
  const props = bindHooks(injected)
  const Component = registration.Component
  return <Component {...props} />
}

/** Minimal slot runtime implementing the surface used by client feedback tests. */
export class SlotTestRuntime {
  readonly registrations = new Map<string, Registration[]>()
  private rootRender: ((context: { renderSlot: (name: string, props: Record<string, unknown>) => ReactElement[] }) => ReactElement) | undefined
  private view: RenderResult | undefined

  readonly slots = {
    entries: (name: string): Registration[] => this.registrations.get(name) ?? [],
    inject: (_name: string, create: () => unknown): unknown => create(),
    register: (options: Registration['options'] & { readonly name: string }, Component: ComponentType<Record<string, unknown>>): (() => void) => {
      const registration: Registration = { name: options.name, options, Component }
      const entries = this.registrations.get(options.name) ?? []
      entries.push(registration)
      this.registrations.set(options.name, entries)
      return () => {
        const index = entries.indexOf(registration)
        if (index >= 0) entries.splice(index, 1)
      }
    },
  }

  readonly root = {
    declare: async (
      _spec: Record<string, unknown>,
      renderRoot: (context: { renderSlot: (name: string, props: Record<string, unknown>) => ReactElement[] }) => ReactElement,
    ): Promise<() => void> => {
      this.rootRender = renderRoot
      return () => {}
    },
  }

  static async create(): Promise<SlotTestRuntime> {
    return new SlotTestRuntime()
  }

  async mount(plugin: { apply(ctx: { slots: SlotTestRuntime['slots'] }): void }): Promise<{ dispose(): void }> {
    plugin.apply({ slots: this.slots })
    return { dispose: () => {} }
  }

  renderRoot(): RenderResult {
    if (this.rootRender === undefined) throw new Error('SlotTestRuntime: root was not declared')
    const renderSlot = (name: string): ReactElement[] => (this.registrations.get(name) ?? [])
      .map((registration, index) => <BoundRegistration key={registration.options.id ?? `${name}-${index}`} registration={registration} />)
    this.view?.unmount()
    this.view = render(this.rootRender({ renderSlot }))
    return this.view
  }

  dispose(): void {
    this.view?.unmount()
    this.registrations.clear()
    this.rootRender = undefined
  }
}

/** Resolve a key through the supplied dictionaries, falling back to the key itself. */
export function makeTranslate(...dicts: readonly Record<string, string>[]): (key: string, params?: Record<string, unknown>) => string {
  return (key, params) => {
    let template = key
    for (const dict of dicts) {
      const hit = dict[key]
      if (hit !== undefined) {
        template = hit
        break
      }
    }
    if (params === undefined) return template
    return template.replace(/\{(\w+)\}/g, (match, name: string) => name in params ? String(params[name]) : match)
  }
}
