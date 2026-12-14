import { render, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test, vi } from 'vitest'

import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { Route } from '@/routes/key-manager'

vi.mock('@/hooks/use-status', () => ({ useStatus: () => ({ status: {} }) }))
vi.mock('@/components/layout', () => ({
  PublicLayout: (props: { children: ReactNode }) => props.children,
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const target = 'http://8.136.12.96:9003/key-manager'

test('HTTP 顶栏进入嵌入页，并保留独立打开入口', () => {
  const { result } = renderHook(useTopNavLinks)
  const link = result.current.find((item) => item.title === 'Key manager')
  expect(link?.href).toBe('/key-manager')
  const Page = Route.options.component
  if (!Page) throw new Error('缺少管理页面组件')
  render(<Page />)
  expect(screen.getByTitle('Key manager').getAttribute('src')).toBe(target)
  const open = screen.getByRole('button', { name: 'Open in new tab' })
  expect(open.getAttribute('href')).toBe(target)
  expect(open.getAttribute('target')).toBe('_blank')
})

test('HTTPS 顶栏直接打开外部页面，避免混合内容拦截', () => {
  vi.stubGlobal('window', { location: { protocol: 'https:' } })
  try {
    const { result } = renderHook(useTopNavLinks)
    const link = result.current.find((item) => item.title === 'Key manager')
    expect(link).toMatchObject({ href: target, external: true })
  } finally {
    vi.unstubAllGlobals()
  }
})
