/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'

import { SettingsPageProvider } from '../../components/settings-page-context'
import { TokenLimitSection } from '../token-limit-section'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('拒绝无效 ID，并允许单独保存或清空限制名单', async () => {
  const update = vi
    .spyOn(api, 'put')
    .mockResolvedValue({ data: { success: true } })
  const user = userEvent.setup()
  const actions = document.createElement('div')
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsPageProvider actionsContainer={actions}>
        <TokenLimitSection
          defaultValues={{
            'token_setting.max_user_tokens': 20,
            'token_setting.creation_blocked_user_ids': '12',
          }}
        />
      </SettingsPageProvider>
    </QueryClientProvider>
  )
  container.appendChild(actions)
  const input = screen.getByRole('textbox')
  const save = screen.getByRole('button')
  expect(input).toHaveValue('12')
  await user.type(input, ',invalid')
  await user.click(save)
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(update).not.toHaveBeenCalled()

  await user.clear(input)
  await user.type(input, '12, 30')
  await user.click(save)
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith('/api/option/', {
      key: 'token_setting.creation_blocked_user_ids',
      value: '12, 30',
    })
  )
  await user.clear(input)
  await user.click(save)
  await waitFor(() =>
    expect(update).toHaveBeenLastCalledWith('/api/option/', {
      key: 'token_setting.creation_blocked_user_ids',
      value: '',
    })
  )
})
