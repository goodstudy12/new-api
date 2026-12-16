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
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { StaticDataTable } from '@/components/data-table/static/static-data-table'
import { StaticRowActions } from '@/components/data-table/static/static-row-actions'
import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getEnabledModels } from '@/features/channels/api'
import { validGroupModelRatios } from '@/lib/group-model-ratios'
import { requireServerSuccess } from '@/lib/server-error-message'

type Rule = { group: string; model: string; ratio: number }
type EditorProps = {
  value: string
  onChange: (value: string) => void
  groups: string[]
  user?: boolean
}

export function GroupModelRatioEditor({
  value,
  onChange,
  groups,
  user = false,
}: EditorProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<Rule | 'new' | null>(null)
  const rules = useMemo(() => {
    try {
      const parsed: Record<string, Record<string, number>> = JSON.parse(value)
      return validGroupModelRatios(parsed, user) ? parsed : null
    } catch {
      return null
    }
  }, [value, user])
  const title = t('Group and model multipliers')
  if (!rules) {
    return (
      <p role='alert' className='text-destructive text-sm'>
        {title} · {t('JSON structure is invalid')}
      </p>
    )
  }
  const rows = Object.entries(rules).flatMap(([group, models]) =>
    Object.entries(models).map(([model, ratio]) => ({ group, model, ratio }))
  )
  // 只改动当前规则，保留未出现在候选列表中的旧模型与其他分组。
  function commit(previous: Rule | null, next?: Rule) {
    const updated = { ...rules }
    if (previous) {
      const models = { ...updated[previous.group] }
      delete models[previous.model]
      if (Object.keys(models).length) updated[previous.group] = models
      else delete updated[previous.group]
    }
    if (next) {
      const models = Object.hasOwn(updated, next.group)
        ? updated[next.group]
        : {}
      onChange(
        JSON.stringify(
          { ...updated, [next.group]: { ...models, [next.model]: next.ratio } },
          null,
          2
        )
      )
    } else onChange(JSON.stringify(updated, null, 2))
    setDraft(null)
  }
  return (
    <section
      aria-label={title}
      className='min-w-0 space-y-3 rounded-xl border p-4'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='text-sm font-medium'>{title}</h3>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => setDraft('new')}
        >
          <Plus />
          {t('Add rule')}
        </Button>
      </div>
      <p className='text-muted-foreground text-xs'>
        {user
          ? t('User rules take priority over group pricing.')
          : t(
              'Specific models take priority over all models. Set the multiplier to 0 for free use.'
            )}
      </p>
      <StaticDataTable
        data={rows}
        getRowKey={(row) => JSON.stringify([row.group, row.model])}
        emptyContent={t('No rules yet')}
        tableProps={{ 'aria-label': title }}
        columns={[
          {
            id: 'group',
            header: t('Group'),
            cell: (row) => (row.group === '*' ? t('All Groups') : row.group),
          },
          {
            id: 'model',
            header: t('Model'),
            cell: (row) => (row.model === '*' ? t('All models') : row.model),
          },
          {
            id: 'ratio',
            header: t('Multiplier'),
            cell: (row) => (
              <span className='font-mono tabular-nums'>
                {row.ratio === 0 ? t('Free') : `${row.ratio}×`}
              </span>
            ),
          },
          {
            id: 'actions',
            header: t('Actions'),
            className: 'w-20 text-right',
            cell: (row) => (
              <StaticRowActions
                editLabel={t('Edit')}
                deleteLabel={t('Delete rule')}
                menuLabel={t('Open menu')}
                onEdit={() => setDraft(row)}
                onDelete={() => commit(row)}
              />
            ),
          },
        ]}
      />
      {draft && (
        <RuleDialog
          groups={groups}
          user={user}
          rows={rows}
          initial={draft === 'new' ? null : draft}
          onCancel={() => setDraft(null)}
          onApply={(next) => commit(draft === 'new' ? null : draft, next)}
        />
      )}
    </section>
  )
}

function RuleDialog({
  groups,
  user,
  rows,
  initial,
  onCancel,
  onApply,
}: {
  groups: string[]
  user: boolean
  rows: Rule[]
  initial: Rule | null
  onCancel: () => void
  onApply: (rule: Rule) => void
}) {
  const { t } = useTranslation()
  const id = useId()
  const [group, setGroup] = useState(initial?.group ?? '')
  const [model, setModel] = useState(initial?.model ?? '')
  const [ratio, setRatio] = useState(String(initial?.ratio ?? 1))
  const { data } = useQuery({
    queryKey: ['enabled-models'],
    queryFn: async () => requireServerSuccess(await getEnabledModels()),
    staleTime: 300000,
    retry: false,
  })
  const groupNames = new Set([...groups, ...rows.map((row) => row.group)])
  if (user) groupNames.add('*')
  else groupNames.delete('*')
  const models = useMemo(() => {
    const names = new Set([
      '*',
      ...(Array.isArray(data?.data) ? data.data : []),
      ...rows.map((row) => row.model),
    ])
    return [...names].map((value) => ({
      value,
      label: value === '*' ? t('All models') : value,
    }))
  }, [data, rows, t])
  const name = model.trim()
  const duplicate = rows.some(
    (row) =>
      row.group === group &&
      row.model === name &&
      (initial?.group !== group || initial.model !== name)
  )
  const amount = Number(ratio)
  const invalid = !ratio.trim() || !Number.isFinite(amount) || amount < 0
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
      title={initial ? t('Edit Rule') : t('Add rule')}
      description={t('Group and model multipliers')}
      contentClassName='sm:max-w-md'
      bodyClassName='space-y-4'
      footer={
        <>
          <Button type='button' variant='outline' onClick={onCancel}>
            {t('Cancel')}
          </Button>
          <Button
            type='button'
            disabled={!group || !name || invalid || duplicate}
            onClick={() => onApply({ group, model: name, ratio: amount })}
          >
            {t('Apply')}
          </Button>
        </>
      }
    >
      <div className='space-y-2'>
        <Label htmlFor={`${id}-group`}>{t('Group')}</Label>
        <Combobox
          id={`${id}-group`}
          aria-label={t('Group')}
          placeholder={t('Select a group')}
          options={[...groupNames].map((value) => ({
            value,
            label: value === '*' ? t('All Groups') : value,
          }))}
          value={group}
          onValueChange={(v) => setGroup(v ?? '')}
        />
      </div>
      <div className='space-y-2'>
        <Label htmlFor={`${id}-model`}>{t('Model')}</Label>
        <Combobox
          id={`${id}-model`}
          aria-label={t('Model')}
          options={models}
          value={model}
          onValueChange={(v) => setModel(v ?? '')}
          placeholder={t('Select model')}
          aria-invalid={duplicate}
        />
        {duplicate && (
          <p className='text-destructive text-xs' role='alert'>
            {t('This group already has a rule for this model.')}
          </p>
        )}
      </div>
      <div className='space-y-2'>
        <Label htmlFor={`${id}-ratio`}>{t('Multiplier')}</Label>
        <Input
          id={`${id}-ratio`}
          type='number'
          min='0'
          step='any'
          inputMode='decimal'
          value={ratio}
          onChange={(e) => setRatio(e.target.value)}
          aria-invalid={invalid}
        />
        {invalid && (
          <p role='alert' className='text-destructive text-xs'>
            {t('Billing values must be finite and non-negative.')}
          </p>
        )}
        {!invalid && amount === 0 && (
          <p className='text-muted-foreground text-xs'>{t('Free')}</p>
        )}
      </div>
    </Dialog>
  )
}
