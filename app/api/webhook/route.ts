/**
 * When2Buy 统一 Stripe Webhook 处理器
 *
 * 所有产品共享同一个 Stripe 账号，共用这一个 Webhook 端点。
 * Webhook URL: https://your-domain/api/webhook
 *
 * 在 Stripe Dashboard 配置监听事件：
 *   - checkout.session.completed
 *   - customer.subscription.created
 *   - customer.subscription.updated
 *   - customer.subscription.deleted
 *   - invoice.paid
 *   - invoice.payment_failed
 */

import { NextRequest, NextResponse } from 'next/server'
import { stripe, PRODUCTS, getProductByStripeId } from '@/lib/stripe'
import Stripe from 'stripe'

// 禁止 Next.js 解析 body（Stripe 需要原始 body 验证签名）
export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Missing signature or webhook secret' }, { status: 400 })
  }

  let event: Stripe.Event

  // ① 验证签名（防止伪造请求）
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    console.error('[Webhook] Signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  console.log(`[Webhook] Received: ${event.type}`)

  // ② 路由事件到对应处理器
  try {
    switch (event.type) {

      // ── 支付完成（一次性或订阅首次付款）──────────────────────
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        await handleCheckoutCompleted(session)
        break
      }

      // ── 订阅创建 ───────────────────────────────────────────────
      case 'customer.subscription.created': {
        const sub = event.data.object as Stripe.Subscription
        await handleSubscriptionCreated(sub)
        break
      }

      // ── 订阅更新（升级/降级/续费）──────────────────────────────
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        await handleSubscriptionUpdated(sub)
        break
      }

      // ── 订阅取消 ───────────────────────────────────────────────
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        await handleSubscriptionDeleted(sub)
        break
      }

      // ── 发票付款成功（续费）────────────────────────────────────
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice
        await handleInvoicePaid(invoice)
        break
      }

      // ── 发票付款失败 ───────────────────────────────────────────
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        await handleInvoicePaymentFailed(invoice)
        break
      }

      default:
        console.log(`[Webhook] Unhandled event: ${event.type}`)
    }
  } catch (err) {
    console.error(`[Webhook] Handler error for ${event.type}:`, err)
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}

// ─────────────────────────────────────────────
// 事件处理器
// ─────────────────────────────────────────────

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const { customer, subscription, metadata } = session
  const productId = metadata?.product_id  // 从 checkout session 的 metadata 中获取产品 ID

  console.log(`[Checkout] Completed — customer: ${customer}, product: ${productId}`)

  // TODO: 根据 productId 通知对应产品的服务
  // 例如：调用 agent-design-course 的 API 激活用户订阅
  //
  // const product = getProductById(productId)
  // if (product?.webhookUrl) {
  //   await fetch(product.webhookUrl, {
  //     method: 'POST',
  //     headers: { 'Content-Type': 'application/json' },
  //     body: JSON.stringify({ type: 'checkout.completed', customerId: customer, subscriptionId: subscription }),
  //   })
  // }
}

async function handleSubscriptionCreated(sub: Stripe.Subscription) {
  const productId = await getProductIdFromSubscription(sub)
  console.log(`[Subscription] Created — id: ${sub.id}, product: ${productId}, status: ${sub.status}`)
  // TODO: 通知对应产品服务
}

async function handleSubscriptionUpdated(sub: Stripe.Subscription) {
  const productId = await getProductIdFromSubscription(sub)
  console.log(`[Subscription] Updated — id: ${sub.id}, product: ${productId}, status: ${sub.status}`)
  // TODO: 同步订阅状态到对应产品
}

async function handleSubscriptionDeleted(sub: Stripe.Subscription) {
  const productId = await getProductIdFromSubscription(sub)
  console.log(`[Subscription] Deleted — id: ${sub.id}, product: ${productId}`)
  // TODO: 通知对应产品降级用户权限
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  console.log(`[Invoice] Paid — id: ${invoice.id}, amount: ${(invoice.amount_paid / 100).toFixed(2)}`)
  // TODO: 记录收入，延长用户订阅有效期
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  console.log(`[Invoice] Payment Failed — id: ${invoice.id}, customer: ${invoice.customer}`)
  // TODO: 发送付款失败提醒给用户
}

// ─────────────────────────────────────────────
// 工具函数：从订阅中获取产品 ID
// ─────────────────────────────────────────────

async function getProductIdFromSubscription(sub: Stripe.Subscription): Promise<string | null> {
  // 方式 1：从 subscription metadata 获取
  if (sub.metadata?.product_id) {
    return sub.metadata.product_id
  }

  // 方式 2：从订阅项目的 Price 关联的 Product 匹配 PRODUCTS 注册表
  for (const item of sub.items.data) {
    const price = await stripe.prices.retrieve(item.price.id, {
      expand: ['product'],
    })
    const stripeProduct = price.product as Stripe.Product
    const product = getProductByStripeId(stripeProduct.id)
    if (product) return product.id
  }

  return null
}
