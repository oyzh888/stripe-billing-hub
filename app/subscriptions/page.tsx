import { stripe, PRODUCTS } from '@/lib/stripe'

async function getSubscriptions() {
  const subscriptions = await stripe.subscriptions.list({
    status: 'all',
    limit: 100,
    expand: ['data.customer', 'data.items.data.price.product'],
  })

  return subscriptions.data.map(sub => {
    const customer = sub.customer as { email?: string; name?: string; id: string }
    const item = sub.items.data[0]
    const stripeProduct = item?.price?.product as { id: string; name: string }
    const product = PRODUCTS.find(p => p.stripeProductId === stripeProduct?.id)

    return {
      id: sub.id,
      status: sub.status,
      customerEmail: customer?.email || customer?.id || '—',
      customerName: customer?.name || '',
      productName: product?.name || stripeProduct?.name || '未知产品',
      productColor: product?.color || '#6b7280',
      amount: (item?.price?.unit_amount || 0) / 100,
      currency: item?.price?.currency || 'cny',
      interval: item?.price?.recurring?.interval || '',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      currentPeriodEnd: new Date(((sub as any).current_period_end ?? 0) * 1000).toLocaleDateString('zh-CN'),
      created: new Date(sub.created * 1000).toLocaleDateString('zh-CN'),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      cancelAtPeriodEnd: (sub as any).cancel_at_period_end ?? false,
    }
  })
}

const statusConfig: Record<string, { label: string; className: string }> = {
  active:   { label: '活跃',   className: 'bg-green-500/20 text-green-400' },
  past_due: { label: '逾期',   className: 'bg-red-500/20 text-red-400' },
  canceled: { label: '已取消', className: 'bg-gray-500/20 text-gray-400' },
  trialing: { label: '试用中', className: 'bg-blue-500/20 text-blue-400' },
  unpaid:   { label: '未付款', className: 'bg-yellow-500/20 text-yellow-400' },
  paused:   { label: '已暂停', className: 'bg-orange-500/20 text-orange-400' },
}

export default async function SubscriptionsPage() {
  const subscriptions = await getSubscriptions()
  const activeCount = subscriptions.filter(s => s.status === 'active').length

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">订阅列表</h1>
          <p className="text-gray-400 text-sm">
            共 {subscriptions.length} 条记录，其中 {activeCount} 个活跃
          </p>
        </div>
        <a
          href="https://dashboard.stripe.com/subscriptions"
          target="_blank"
          rel="noreferrer"
          className="text-sm text-gray-400 hover:text-white border border-gray-700 px-4 py-2 rounded-lg transition-colors"
        >
          在 Stripe 查看 →
        </a>
      </div>

      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700 bg-gray-900/50">
              <th className="px-4 py-3 text-left text-gray-400 font-medium">用户</th>
              <th className="px-4 py-3 text-left text-gray-400 font-medium">产品</th>
              <th className="px-4 py-3 text-left text-gray-400 font-medium">金额</th>
              <th className="px-4 py-3 text-left text-gray-400 font-medium">状态</th>
              <th className="px-4 py-3 text-left text-gray-400 font-medium">下次续费</th>
              <th className="px-4 py-3 text-left text-gray-400 font-medium">创建时间</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">暂无订阅记录</td>
              </tr>
            ) : (
              subscriptions.map(sub => {
                const statusInfo = statusConfig[sub.status] || { label: sub.status, className: 'bg-gray-500/20 text-gray-400' }
                return (
                  <tr key={sub.id} className="border-b border-gray-700/50 hover:bg-gray-700/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-white">{sub.customerName || sub.customerEmail}</div>
                      {sub.customerName && <div className="text-gray-500 text-xs">{sub.customerEmail}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.productColor }} />
                        <span className="text-gray-300">{sub.productName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-white font-medium">
                      ¥{sub.amount}
                      <span className="text-gray-500 text-xs ml-1">
                        /{sub.interval === 'year' ? '年' : sub.interval === 'month' ? '月' : sub.interval}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${statusInfo.className}`}>
                        {statusInfo.label}
                      </span>
                      {sub.cancelAtPeriodEnd && (
                        <span className="text-xs text-orange-400 ml-1">（到期取消）</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-400">{sub.currentPeriodEnd}</td>
                    <td className="px-4 py-3 text-gray-500">{sub.created}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
