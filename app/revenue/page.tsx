import { stripe, PRODUCTS } from '@/lib/stripe'

async function getRevenueData() {
  // 获取最近 90 天的收款记录
  const since = Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60

  const charges = await stripe.charges.list({
    limit: 100,
    created: { gte: since },
  })

  // 按产品聚合收入
  const revenueByProduct: Record<string, { name: string; color: string; total: number; count: number }> = {}
  PRODUCTS.forEach(p => {
    revenueByProduct[p.id] = { name: p.name, color: p.color, total: 0, count: 0 }
  })
  let unknownRevenue = 0

  // 按月聚合（最近 3 个月）
  const monthlyRevenue: Record<string, number> = {}

  for (const charge of charges.data) {
    if (!charge.paid || charge.refunded) continue
    const amount = charge.amount / 100

    // 尝试通过 invoice 获取产品信息
    let matched = false
    const chargeAny = charge as unknown as { invoice?: string | null }
    if (chargeAny.invoice && typeof chargeAny.invoice === 'string') {
      try {
        const invoice = await stripe.invoices.retrieve(chargeAny.invoice)
        for (const line of invoice.lines.data) {
          const lineAny = line as unknown as { price?: { product?: { id: string } } }
          const stripeProduct = lineAny.price?.product as { id: string } | null
          const product = PRODUCTS.find(p => p.stripeProductId === stripeProduct?.id)
          if (product) {
            revenueByProduct[product.id].total += amount
            revenueByProduct[product.id].count++
            matched = true
            break
          }
        }
      } catch { /* ignore */ }
    }
    if (!matched) unknownRevenue += amount

    // 月度汇总
    const month = new Date(charge.created * 1000).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })
    monthlyRevenue[month] = (monthlyRevenue[month] || 0) + amount
  }

  // 总收入
  const totalRevenue = Object.values(revenueByProduct).reduce((s, p) => s + p.total, 0) + unknownRevenue

  return { revenueByProduct, monthlyRevenue, totalRevenue, unknownRevenue }
}

export default async function RevenuePage() {
  const { revenueByProduct, monthlyRevenue, totalRevenue } = await getRevenueData()

  const months = Object.keys(monthlyRevenue).sort()
  const maxMonthRevenue = Math.max(...Object.values(monthlyRevenue), 1)

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-1">收入分析</h1>
      <p className="text-gray-400 text-sm mb-8">最近 90 天收入统计</p>

      {/* 总收入卡片 */}
      <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-500/20 rounded-xl p-6 mb-8">
        <div className="text-gray-400 text-sm mb-1">90 天总收入</div>
        <div className="text-4xl font-bold text-green-400">¥{totalRevenue.toFixed(2)}</div>
      </div>

      {/* 各产品收入 */}
      <h2 className="text-lg font-semibold text-white mb-4">各产品收入占比</h2>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {Object.entries(revenueByProduct).map(([id, data]) => {
          const percentage = totalRevenue > 0 ? (data.total / totalRevenue) * 100 : 0
          return (
            <div key={id} className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.color }} />
                  <span className="text-white font-medium">{data.name}</span>
                </div>
                <span className="text-gray-500 text-sm">{data.count} 笔</span>
              </div>
              <div className="text-2xl font-bold text-white mb-2">¥{data.total.toFixed(2)}</div>
              {/* 进度条 */}
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${percentage}%`, backgroundColor: data.color }}
                />
              </div>
              <div className="text-gray-500 text-xs mt-1">{percentage.toFixed(1)}%</div>
            </div>
          )
        })}
      </div>

      {/* 月度收入趋势（柱状图）*/}
      {months.length > 0 && (
        <>
          <h2 className="text-lg font-semibold text-white mb-4">月度收入趋势</h2>
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
            <div className="flex items-end gap-4 h-40">
              {months.map(month => {
                const revenue = monthlyRevenue[month] || 0
                const height = (revenue / maxMonthRevenue) * 100
                return (
                  <div key={month} className="flex-1 flex flex-col items-center gap-2">
                    <div className="text-xs text-gray-400">¥{revenue.toFixed(0)}</div>
                    <div className="w-full flex items-end justify-center" style={{ height: '100px' }}>
                      <div
                        className="w-full bg-green-500/60 hover:bg-green-500/80 rounded-t-md transition-all"
                        style={{ height: `${Math.max(height, 2)}%` }}
                      />
                    </div>
                    <div className="text-xs text-gray-500 text-center">{month}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {months.length === 0 && (
        <div className="text-center text-gray-500 py-12">
          暂无收入数据。配置 Stripe 密钥并有真实收款后，数据将显示在这里。
        </div>
      )}
    </div>
  )
}
