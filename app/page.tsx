import { stripe, PRODUCTS } from '@/lib/stripe'

async function getDashboardData() {
  try {
    // 获取所有产品的活跃订阅数和 MRR
    const subscriptions = await stripe.subscriptions.list({
      status: 'active',
      limit: 100,
      expand: ['data.items.data.price.product'],
    })

    // 按产品聚合
    const productStats: Record<string, { count: number; mrr: number }> = {}
    PRODUCTS.forEach(p => { productStats[p.id] = { count: 0, mrr: 0 } })

    for (const sub of subscriptions.data) {
      for (const item of sub.items.data) {
        const stripeProduct = item.price.product as { id: string; metadata?: Record<string, string> }
        const product = PRODUCTS.find(p => p.stripeProductId === stripeProduct.id)
        if (product) {
          productStats[product.id].count++
          const amount = (item.price.unit_amount || 0) / 100
          // 换算为月收入（年付 ÷ 12）
          const mrr = item.price.recurring?.interval === 'year' ? amount / 12 : amount
          productStats[product.id].mrr += mrr
        }
      }
    }

    // 最近收款（最近 10 笔）
    const charges = await stripe.charges.list({ limit: 10 })
    const recentCharges = charges.data
      .filter(c => c.paid)
      .map(c => ({
        id: c.id,
        amount: c.amount / 100,
        currency: c.currency,
        description: c.description || '',
        customer: typeof c.customer === 'string' ? c.customer : c.customer?.id || '',
        created: new Date(c.created * 1000).toLocaleString('zh-CN'),
      }))

    return { productStats, recentCharges, totalActiveSubscriptions: subscriptions.data.length }
  } catch (e) {
    console.error('Stripe error:', e)
    return { productStats: {}, recentCharges: [], totalActiveSubscriptions: 0 }
  }
}

export default async function DashboardPage() {
  const { productStats, recentCharges, totalActiveSubscriptions } = await getDashboardData()
  const totalMRR = Object.values(productStats).reduce((sum, s) => sum + s.mrr, 0)

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-1">总览</h1>
      <p className="text-gray-400 text-sm mb-8">所有产品的订阅和收入汇总</p>

      {/* 核心指标 */}
      <div className="grid grid-cols-3 gap-5 mb-8">
        {[
          { label: '活跃订阅总数', value: totalActiveSubscriptions, unit: '个', color: 'text-blue-400' },
          { label: '月均经常性收入', value: `¥${totalMRR.toFixed(0)}`, unit: '/月', color: 'text-green-400' },
          { label: '产品数量', value: PRODUCTS.length, unit: '个', color: 'text-purple-400' },
        ].map(metric => (
          <div key={metric.label} className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
            <div className={`text-3xl font-bold ${metric.color}`}>
              {metric.value}<span className="text-base font-normal text-gray-500 ml-1">{metric.unit}</span>
            </div>
            <div className="text-gray-400 text-sm mt-1">{metric.label}</div>
          </div>
        ))}
      </div>

      {/* 各产品数据 */}
      <h2 className="text-lg font-semibold text-white mb-4">各产品订阅状态</h2>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {PRODUCTS.map(product => {
          const stats = productStats[product.id] || { count: 0, mrr: 0 }
          return (
            <div key={product.id} className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold text-white">{product.name}</div>
                  <div className="text-gray-500 text-xs mt-0.5">{product.description}</div>
                </div>
                <div
                  className="w-3 h-3 rounded-full mt-1"
                  style={{ backgroundColor: product.color }}
                />
              </div>
              <div className="flex gap-6 mt-3">
                <div>
                  <div className="text-xl font-bold text-white">{stats.count}</div>
                  <div className="text-gray-500 text-xs">活跃订阅</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-green-400">¥{stats.mrr.toFixed(0)}</div>
                  <div className="text-gray-500 text-xs">MRR</div>
                </div>
              </div>
              {product.stripeProductId ? (
                <div className="mt-3 text-xs text-gray-600 font-mono">{product.stripeProductId}</div>
              ) : (
                <div className="mt-3 text-xs text-yellow-600">⚠️ 未配置 Stripe Product ID</div>
              )}
            </div>
          )
        })}
      </div>

      {/* 最近收款 */}
      <h2 className="text-lg font-semibold text-white mb-4">最近收款记录</h2>
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        {recentCharges.length === 0 ? (
          <div className="p-6 text-center text-gray-500">暂无收款记录</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700 bg-gray-900/50">
                <th className="px-4 py-3 text-left text-gray-400 font-medium">时间</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">金额</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">说明</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Charge ID</th>
              </tr>
            </thead>
            <tbody>
              {recentCharges.map(charge => (
                <tr key={charge.id} className="border-b border-gray-700/50 hover:bg-gray-700/20 transition-colors">
                  <td className="px-4 py-3 text-gray-400">{charge.created}</td>
                  <td className="px-4 py-3 text-green-400 font-medium">
                    ¥{charge.amount} {charge.currency.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-gray-300">{charge.description || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">{charge.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
