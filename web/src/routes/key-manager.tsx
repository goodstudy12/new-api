import { createFileRoute } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  WebPreview,
  WebPreviewBody,
  WebPreviewNavigation,
} from '@/components/ai-elements/web-preview'
import { PublicLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { KEY_MANAGER_URL } from '@/hooks/use-top-nav-links'

export const Route = createFileRoute('/key-manager')({
  component: KeyManager,
})

function KeyManager() {
  const { t } = useTranslation()

  return (
    <PublicLayout showMainContainer={false}>
      <main className='h-dvh pt-16'>
        <WebPreview
          className='rounded-none border-0'
          defaultUrl={KEY_MANAGER_URL}
        >
          <WebPreviewNavigation className='justify-between px-4'>
            <h1 className='text-sm font-medium'>{t('Key manager')}</h1>
            <Button
              variant='ghost'
              size='sm'
              nativeButton={false}
              render={
                <a
                  href={KEY_MANAGER_URL}
                  target='_blank'
                  rel='noopener noreferrer'
                />
              }
            >
              <ExternalLink />
              {t('Open in new tab')}
            </Button>
          </WebPreviewNavigation>
          {window.location.protocol !== 'https:' && (
            <WebPreviewBody
              title={t('Key manager')}
              referrerPolicy='no-referrer'
            />
          )}
        </WebPreview>
      </main>
    </PublicLayout>
  )
}
