export default function DocsPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-1">Stripe 完全教程</h1>
      <p className="text-gray-400 text-sm mb-10">从零到生产：公司所有收费产品的 Stripe 使用指南</p>

      <div className="space-y-10 text-sm leading-relaxed">

        {/* 核心概念 */}
        <section>
          <h2 className="text-lg font-bold text-white mb-4 pb-2 border-b border-gray-800">
            📦 核心概念
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { term: 'Product', def: '你卖的东西，例如"AI Agent 设计课 Pro"。一个 Product 可以有多个 Price。' },
              { term: 'Price', def: '定价方案。同一个产品可以有多个价格（月付/年付/不同档位）。' },
              { term: 'Customer', def: '你的客户。Stripe 会存储他们的邮箱、支付方式、订阅历史。' },
              { term: 'Subscription', def: '客户对某个 Price 的持续订阅关系，有状态（active/canceled 等）。' },
              { term: 'Checkout Session', def: 'Stripe 托管的支付页面。用户点击"购买"跳转到这里完成支付。' },
              { term: 'Webhook', def: 'Stripe 向你的服务器推送事件通知，例如"支付成功"、"订阅取消"。' },
              { term: 'Invoice', def: '每次计费都会生成一张发票，记录收款金额和状态。' },
              { term: 'Payment Intent', def: '一次支付意图，追踪一次付款的整个生命周期。' },
            ].map(({ term, def }) => (
              <div key={term} className="bg-gray-800/50 border border-gray-700/30 rounded-lg p-3">
                <div className="text-blue-400 font-mono font-semibold mb-1">{term}</div>
                <div className="text-gray-400 text-xs leading-relaxed">{def}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 收费流程 */}
        <section>
          <h2 className="text-lg font-bold text-white mb-4 pb-2 border-b border-gray-800">
            🔄 标准订阅收费流程
          </h2>
          <div className="bg-gray-900 rounded-xl p-5 font-mono text-xs text-gray-300 leading-loose">
            <div className="text-green-400">// 1. 用户点击"购买" → 后端创建 Checkout Session</div>
            <div>POST /api/stripe/checkout</div>
            <div className="text-gray-600">  → stripe.checkout.sessions.create(&#123;</div>
            <div className="text-gray-600">      mode: 'subscription',</div>
            <div className="text-gray-600">      line_items: [&#123; price: PRICE_ID, quantity: 1 &#125;],</div>
            <div className="text-gray-600">      success_url: '/success',</div>
            <div className="text-gray-600">      cancel_url: '/pricing',</div>
            <div className="text-gray-600">      metadata: &#123; product_id: 'your-product-id' &#125;,</div>
            <div className="text-gray-600">    &#125;)</div>
            <div className="mt-3 text-green-400">// 2. 用户跳转到 Stripe 页面完成支付</div>
            <div>stripe.com/pay/... → 用户填写卡号</div>
            <div className="mt-3 text-green-400">// 3. Stripe 向你的 Webhook 推送事件</div>
            <div>POST /api/webhook</div>
            <div className="text-gray-600">  event.type === 'checkout.session.completed'</div>
            <div className="text-gray-600">  → 激活用户权限，发送欢迎邮件</div>
            <div className="mt-3 text-green-400">// 4. 每年续费时 Stripe 再次触发</div>
            <div className="text-gray-600">  event.type === 'invoice.paid'</div>
            <div className="text-gray-600">  → 延长用户到期时间</div>
          </div>
        </section>

        {/* 新增产品 */}
        <section>
          <h2 className="text-lg font-bold text-white mb-4 pb-2 border-b border-gray-800">
            ➕ 如何接入新的公司产品
          </h2>
          <ol className="space-y-4">
            {[
              {
                step: '1',
                title: '在 Stripe Dashboard 创建 Product',
                content: (
                  <div className="text-gray-400 text-xs space-y-1">
                    <div>Dashboard → Product Catalog → Add Product</div>
                    <div>填写名称和描述，保存后复制 <code className="bg-gray-800 px-1 rounded">prod_xxxxxxxxxx</code></div>
                  </div>
                ),
              },
              {
                step: '2',
                title: '创建 Price（定价方案）',
                content: (
                  <div className="text-gray-400 text-xs space-y-1">
                    <div>在 Product 详情页 → Add a price</div>
                    <div>选择 Recurring（订阅）或 One time（一次性）</div>
                    <div>设置金额、货币（CNY）、周期（月/年）</div>
                    <div>保存后复制 <code className="bg-gray-800 px-1 rounded">price_xxxxxxxxxx</code></div>
                  </div>
                ),
              },
              {
                step: '3',
                title: '在 .env 添加环境变量',
                content: (
                  <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-gray-300">
                    <div>STRIPE_PRODUCT_YOUR_PRODUCT=prod_xxxxxxxxxx</div>
                    <div>STRIPE_PRICE_YOUR_PRODUCT=price_xxxxxxxxxx</div>
                  </div>
                ),
              },
              {
                step: '4',
                title: '在 lib/stripe.ts 注册产品',
                content: (
                  <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-gray-300 leading-loose">
                    <div>{'// 在 PRODUCTS 数组中添加：'}</div>
                    <div>{'{'}</div>
                    <div>{'  id: \'your-product-id\','}</div>
                    <div>{'  name: \'产品名称\','}</div>
                    <div>{'  description: \'产品简介\','}</div>
                    <div>{'  stripeProductId: process.env.STRIPE_PRODUCT_YOUR_PRODUCT || \'\','}</div>
                    <div>{'  url: \'https://your-product.when2buy.ai\','}</div>
                    <div>{'  color: \'#10b981\','}</div>
                    <div>{'}'}</div>
                  </div>
                ),
              },
              {
                step: '5',
                title: '在产品代码中调用 Checkout',
                content: (
                  <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-gray-300 leading-loose">
                    <div>{'// 产品后端：创建支付跳转'}</div>
                    <div>{'const session = await stripe.checkout.sessions.create({'}</div>
                    <div>{'  mode: \'subscription\','}</div>
                    <div>{'  line_items: [{ price: process.env.STRIPE_PRICE_YOUR_PRODUCT, quantity: 1 }],'}</div>
                    <div>{'  success_url: `${baseUrl}/success`,'}</div>
                    <div>{'  metadata: { product_id: \'your-product-id\' },  // 重要！'}</div>
                    <div>{'  customer_email: session.user.email,'}</div>
                    <div>{'})'}</div>
                  </div>
                ),
              },
              {
                step: '6',
                title: '配置 Webhook（可选：每个产品单独，或共用 Billing Hub 的）',
                content: (
                  <div className="text-gray-400 text-xs space-y-1">
                    <div>Dashboard → Developers → Webhooks → Add endpoint</div>
                    <div>URL: <code className="bg-gray-800 px-1 rounded">https://billing.when2buy.ai/api/webhook</code></div>
                    <div>监听事件：checkout.session.completed、invoice.paid、customer.subscription.*</div>
                  </div>
                ),
              },
            ].map(({ step, title, content }) => (
              <li key={step} className="flex gap-4">
                <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5">
                  {step}
                </div>
                <div className="flex-1">
                  <div className="text-white font-medium mb-2">{title}</div>
                  {content}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 常用 Stripe CLI 命令 */}
        <section>
          <h2 className="text-lg font-bold text-white mb-4 pb-2 border-b border-gray-800">
            🛠 常用 Stripe CLI 命令
          </h2>
          <div className="space-y-3">
            {[
              { cmd: 'stripe login', desc: '登录 Stripe CLI' },
              { cmd: 'stripe listen --forward-to localhost:3000/api/webhook', desc: '本地接收 Webhook 事件' },
              { cmd: 'stripe trigger checkout.session.completed', desc: '模拟支付完成事件（测试用）' },
              { cmd: 'stripe trigger invoice.paid', desc: '模拟续费成功事件' },
              { cmd: 'stripe customers list', desc: '查看所有客户' },
              { cmd: 'stripe subscriptions list', desc: '查看所有订阅' },
              { cmd: 'stripe products list', desc: '查看所有产品' },
            ].map(({ cmd, desc }) => (
              <div key={cmd} className="flex items-start gap-3">
                <code className="bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-green-400 text-xs font-mono flex-shrink-0">
                  {cmd}
                </code>
                <span className="text-gray-400 text-xs mt-1.5">{desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 注意事项 */}
        <section>
          <h2 className="text-lg font-bold text-white mb-4 pb-2 border-b border-gray-800">
            ⚠️ 重要安全事项
          </h2>
          <ul className="space-y-2">
            {[
              'STRIPE_SECRET_KEY 绝对不能提交到 Git 或发在群里，泄露后立即在 Dashboard → API Keys 轮换',
              'Webhook 处理器必须验证签名（已在本项目实现），否则任何人都可以伪造事件',
              '生产环境使用 live key（sk_live_...），开发测试使用 test key（sk_test_...）',
              '年付订阅在每年续费时 Stripe 会触发 invoice.paid，要处理这个事件来延长权限',
              'Checkout Session 的 metadata.product_id 是区分哪个产品触发事件的关键',
            ].map((item, i) => (
              <li key={i} className="flex gap-2 text-gray-400 text-xs">
                <span className="text-yellow-500 flex-shrink-0">⚠</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

      </div>
    </div>
  )
}
