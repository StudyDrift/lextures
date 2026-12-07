import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ExternalLink } from 'lucide-react'
import { Button } from '../../components/ui'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { fetchMyEntitlements, fetchMyTransactions, formatMoney, homeschoolMonthlyPriceLabel, openBillingPortal, startHomeschoolCheckout, transactionStatusLabel, visibleTransactions, type Entitlement, type Transaction } from '../../lib/billing-api'
import { invoiceDownloadUrl } from '../../lib/tax-api'
import { authorizedFetch } from '../../lib/api'
import { LmsPage } from './lms-page'
import { useIsFamilyAccount } from '../../hooks/use-family-account'
import { MARKETING_SITE_ORIGIN } from '../../lib/marketing-site'

type MeProfile = { id: string; email: string }

function entitlementLabel(e: Entitlement): string {
  switch (e.entitlementType) {
    case 'course_purchase':
      return 'Course purchase'
    case 'subscription_monthly':
      return 'Monthly subscription'
    case 'subscription_annual':
      return 'Annual subscription'
    default:
      return e.entitlementType
  }
}

export default function BillingSettingsPage() {
  const { t, i18n } = useTranslation('billing')
  const { ffStripeBilling, ffPaymentsEnabled, ffCourseMarketplace, loading: featuresLoading } = usePlatformFeatures()
  const isFamily = useIsFamilyAccount()
  const [entitlements, setEntitlements] = useState<Entitlement[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [me, setMe] = useState<MeProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)
  const [upgradeLoading, setUpgradeLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [items, txItems, meRes] = await Promise.all([
        fetchMyEntitlements(),
        ffPaymentsEnabled ? fetchMyTransactions() : Promise.resolve([]),
        authorizedFetch('/api/v1/me'),
      ])
      setEntitlements(items)
      setTransactions(visibleTransactions(txItems))
      if (meRes.ok) {
        setMe((await meRes.json()) as MeProfile)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load billing settings.')
    } finally {
      setLoading(false)
    }
  }, [ffPaymentsEnabled])

  useEffect(() => {
    if (featuresLoading || (!ffStripeBilling && !ffPaymentsEnabled)) return
    void load()
  }, [featuresLoading, ffStripeBilling, ffPaymentsEnabled, load])

  const activeSubscription = entitlements.find((e) => e.entitlementType.startsWith('subscription'))

  async function handleManageSubscription() {
    setPortalLoading(true)
    setError(null)
    try {
      const url = await openBillingPortal(`${window.location.origin}/me/billing`)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open billing portal.')
    } finally {
      setPortalLoading(false)
    }
  }

  async function handleUpgrade() {
    setUpgradeLoading(true)
    setError(null)
    try {
      const url = await startHomeschoolCheckout()
      window.location.assign(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('billing.plan.upgradeError'))
      setUpgradeLoading(false)
    }
  }

  const homeschoolPrice = homeschoolMonthlyPriceLabel(i18n.language)
  const renewalLabel = activeSubscription?.validUntil
    ? new Date(activeSubscription.validUntil).toLocaleDateString(i18n.language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : ''

  if (featuresLoading) {
    return <p>Loading…</p>
  }

  if (!ffStripeBilling && !ffPaymentsEnabled) {
    return (
      <LmsPage title="Billing">
        <p role="alert">{t('billing.disabled.body')}</p>
        {isFamily ? (
          <p className="mt-2 text-sm text-fg-muted">
            {t('billing.disabled.familyBody')}{' '}
            <a
              href={`${MARKETING_SITE_ORIGIN}/pricing`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent-fg underline-offset-2 hover:underline"
            >
              {t('billing.disabled.pricingLink')}
            </a>
          </p>
        ) : null}
      </LmsPage>
    )
  }

  return (
    <LmsPage
      title="Billing"
      description="Manage your subscription, payment method, and purchase history."
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
          >
            {error}
          </p>
        ) : null}

        <section className="rounded-xl border border-border-default bg-surface-raised p-5 shadow-sm dark:border-border-subtle dark:bg-surface-raised">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium text-fg-default">{t('billing.plan.heading')}</h2>
              {activeSubscription ? (
                <>
                  <p className="mt-1 text-sm text-success-fg" data-testid="billing-plan-status">
                    {activeSubscription.entitlementType === 'subscription_monthly'
                      ? t('billing.plan.active')
                      : `Active — ${entitlementLabel(activeSubscription)}`}
                  </p>
                  {renewalLabel ? (
                    <p className="mt-1 text-sm text-fg-muted" data-testid="billing-plan-renews">
                      {t('billing.plan.renews', { date: renewalLabel })}
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="mt-1 text-sm text-fg-muted">{t('billing.plan.none')}</p>
              )}
              <p className="mt-2 max-w-prose text-sm text-fg-muted" data-testid="billing-plan-includes">
                {activeSubscription ? t('billing.plan.includesActive') : t('billing.plan.includes')}
                {ffCourseMarketplace ? (
                  <>
                    {' '}
                    <Link to="/marketplace" className="font-medium text-accent-fg hover:underline">
                      {t('billing.plan.browseMarketplace')}
                    </Link>
                  </>
                ) : null}
              </p>
            </div>
            {activeSubscription ? (
              <Button
                type="button"
                onClick={() => void handleManageSubscription()}
                loading={portalLoading}
                data-testid="billing-manage"
              >
                {t('billing.plan.manage')}
                <ExternalLink className="h-4 w-4" aria-hidden />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => void handleUpgrade()}
                loading={upgradeLoading}
                data-testid="billing-upgrade-homeschool"
              >
                {t('billing.plan.upgrade', { price: homeschoolPrice })}
              </Button>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border-default bg-surface-raised p-5 shadow-sm dark:border-border-subtle dark:bg-surface-raised">
          <h2 className="text-lg font-medium text-fg-default">Purchase history</h2>
          {ffCourseMarketplace ? (
            <p className="mt-1 text-sm text-fg-muted">
              <Link
                to="/me/purchases"
                className="font-medium text-accent-fg hover:text-indigo-500 dark:text-indigo-300"
              >
                View marketplace purchases
              </Link>
            </p>
          ) : null}
          {loading ? (
            <p className="mt-4 text-sm text-fg-muted">Loading…</p>
          ) : transactions.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-default text-fg-muted dark:border-border-default dark:text-fg-muted">
                    <th className="py-2 pr-4 font-medium">Provider</th>
                    <th className="py-2 pr-4 font-medium">Amount</th>
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-border-subtle">
                      <td className="py-3 pr-4 capitalize">{tx.provider}</td>
                      <td className="py-3 pr-4">{formatMoney(tx.amountCents, tx.currency)}</td>
                      <td className="py-3 pr-4">{new Date(tx.createdAt).toLocaleDateString()}</td>
                      <td className="py-3">{transactionStatusLabel(tx.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : entitlements.length === 0 ? (
            <p className="mt-4 text-sm text-fg-muted">No purchases yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-default text-fg-muted dark:border-border-default dark:text-fg-muted">
                    <th className="py-2 pr-4 font-medium">Type</th>
                    <th className="py-2 pr-4 font-medium">Amount</th>
                    <th className="py-2 pr-4 font-medium">Tax</th>
                    <th className="py-2 pr-4 font-medium">Valid from</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 font-medium">Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {entitlements.map((e) => (
                    <tr key={e.id} className="border-b border-border-subtle">
                      <td className="py-3 pr-4">{entitlementLabel(e)}</td>
                      <td className="py-3 pr-4">{formatMoney(e.amountPaidCents, e.currency)}</td>
                      <td className="py-3 pr-4">
                        {e.taxAmountCents ? formatMoney(e.taxAmountCents, e.currency) : '—'}
                      </td>
                      <td className="py-3 pr-4">{new Date(e.validFrom).toLocaleDateString()}</td>
                      <td className="py-3 pr-4 capitalize">{e.status}</td>
                      <td className="py-3">
                        {e.invoiceId ? (
                          <a
                            href={invoiceDownloadUrl(e.invoiceId)}
                            className="text-sm font-medium text-accent-fg hover:underline"
                            onClick={async (ev) => {
                              ev.preventDefault()
                              const res = await authorizedFetch(`/api/v1/invoices/${e.invoiceId}`)
                              if (!res.ok) return
                              const blob = await res.blob()
                              const url = URL.createObjectURL(blob)
                              const a = document.createElement('a')
                              a.href = url
                              a.download = `invoice-${e.invoiceId}.pdf`
                              a.click()
                              URL.revokeObjectURL(url)
                            }}
                          >
                            Download
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {me ? (
            <p className="mt-4 text-xs text-fg-subtle">Signed in as {me.email}</p>
          ) : null}
        </section>
      </div>
    </LmsPage>
  )
}
