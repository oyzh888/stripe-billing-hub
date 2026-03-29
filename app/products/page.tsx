import { stripe, PRODUCTS } from '@/lib/stripe'

async function getProductDetails() {
  const details = await Promise.all(
    PRODUCTS.map(async (product) => {
      if (!product.stripeProductId) {
        return { ...product, prices: [], activeSubscriptions: 0 }
      }
      try {
        const [stripeProduct, prices, subscriptions] = await Promise.all([
          stripe.products.retrieve(product.stripeProductId),
          stripe.prices.list({ product: product.stripeProductId, active: true }),
          stripe.subscriptions.list({
            status: 'active',
            limit: 100,
          }),
        ])

        // 统计此产品的活跃订阅数
        let activeSubscriptions = 0
        for (const sub of subscriptions.data) {
          for (const item of sub.items.data) {
            if (item.price.product === product.stripeProductId) {
              activeSubscriptions++
            }
          }
        }

        return {
          ...product,
          stripeActive: stripeProduct.active,
          prices: prices.data.map(p => ({
            id: p.id,
            amount: (p.unit_amount || 0) / 100,
            currency: p.currency,
            interval: p.recurring?.interval,
            intervalCount: p.recurring?.interval_count,
            nickname: p.nickname,
          })),
          activeSubscriptions,
        }
      } catch {
        return { ...product, prices: [], activeSubscriptions: 0, error: '无法获取 Stripe 数据' }
      }
    })
  )
  return details
}

export default async function ProductsPage() {
  const products = await getProductDetails()

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">产品管理</h1>
          <p className="text-gray-400 text-sm">当前接入 Billing Hub 的所有产品</p>
        </div>
        <a
          href="https://dashboard.stripe.com/products"
          target="_blank"
          rel="noreferrer"
          className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors"
        >
          在 Stripe 创建新产品 →
        </a>
      </div>

      <div className="space-y-4">
        {products.map(product => (
          <div
            key={product.id}
            className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: product.color + '33', border: `1px solid ${product.color}44` }}
                >
                  {product.name[0]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-lg">{product.name}</span>
                    {'stripeActive' in product && (
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        product.stripeActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {product.stripeActive ? '● 运营中' : '● 已停用'}
                      </span>
                    )}
                  </div>
                  <div className="text-gray-400 text-sm mt-1">{product.description}</div>
                  {product.url && (
                    <a href={product.url} target="_blank" rel="noreferrer"
                       className="text-blue-400 text-xs hover:underline mt-1 block">
                      {product.url}
                    </a>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-white">{product.activeSubscriptions}</div>
                <div className="text-gray-500 text-xs">活跃订阅</div>
              </div>
            </div>

            {/* 价格方案 */}
            {'prices' in product && product.prices.length > 0 && (
              <div className="mt-5">
                <div className="text-xs text-gray-500 mb-2">价格方案</div>
                <div className="flex gap-3 flex-wrap">
                  {product.prices.map((price: {
                    id: string; amount: number; currency: string;
                    interval?: string; intervalCount?: number; nickname?: string | null
                  }) => (
                    <div key={price.id}
                         className="bg-gray-900/80 border border-gray-700 rounded-lg px-3 py-2 text-sm">
                      <span className="text-white font-medium">
                        ¥{price.amount} {price.currency.toUpperCase()}
                      </span>
                      {price.interval && (
                        <span className="text-gray-500 ml-1">
                          / {price.intervalCount === 1 ? '' : price.intervalCount}
                          {price.interval === 'year' ? '年' : price.interval === 'month' ? '月' : price.interval}
                        </span>
                      )}
                      {price.nickname && (
                        <span className="text-gray-600 ml-2 text-xs">({price.nickname})</span>
                      )}
                      <div className="text-gray-600 font-mono text-xs mt-0.5">{price.id}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stripe Product ID */}
            <div className="mt-4 flex items-center gap-4 text-xs">
              {product.stripeProductId ? (
                <span className="text-gray-600 font-mono">
                  Stripe ID: {product.stripeProductId}
                </span>
              ) : (
                <span className="text-yellow-600">
                  ⚠️ 未配置 Stripe Product ID — 请在 lib/stripe.ts 中填写
                </span>
              )}
              {'error' in product && (
                <span className="text-red-400">{String(product.error)}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 添加产品说明 */}
      <div className="mt-8 bg-blue-500/10 border border-blue-500/20 rounded-xl p-5">
        <div className="text-blue-400 font-semibold mb-2">➕ 如何接入新产品</div>
        <ol className="text-gray-400 text-sm space-y-1 list-decimal list-inside">
          <li>在 Stripe Dashboard 创建新 Product，复制 Product ID</li>
          <li>在 <code className="bg-gray-800 px-1 rounded text-gray-300">lib/stripe.ts</code> 的 PRODUCTS 数组中添加一条记录</li>
          <li>在 <code className="bg-gray-800 px-1 rounded text-gray-300">.env</code> 中添加对应的 Product ID 环境变量</li>
          <li>重启服务，新产品自动出现在所有页面</li>
        </ol>
      </div>
    </div>
  )
}
