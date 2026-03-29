import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_placeholder', {
  apiVersion: '2026-02-25.clover',
})

// ─────────────────────────────────────────────
// 公司产品注册表
// 每新增一个产品，在这里加一条记录即可
// ─────────────────────────────────────────────
export interface Product {
  id: string           // 内部 ID（唯一，用于 metadata 标记）
  name: string         // 产品名称
  description: string  // 简介
  stripeProductId: string  // Stripe Product ID（从 Dashboard 复制）
  url?: string         // 产品网站
  color: string        // 仪表板显示颜色
}

export const PRODUCTS: Product[] = [
  {
    id: 'agent-design-course',
    name: 'AI Agent 设计课',
    description: '系统学习 AI Agent 开发的付费课程',
    stripeProductId: process.env.STRIPE_PRODUCT_AGENT_COURSE || '',
    url: 'https://agent.when2buy.ai',
    color: '#3b82f6',
  },
  // ── 新增产品模板 ──────────────────────────────
  // {
  //   id: 'your-product-id',
  //   name: '产品名称',
  //   description: '产品简介',
  //   stripeProductId: process.env.STRIPE_PRODUCT_YOUR_PRODUCT || '',
  //   url: 'https://your-product.when2buy.ai',
  //   color: '#10b981',
  // },
]

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find(p => p.id === id)
}

export function getProductByStripeId(stripeId: string): Product | undefined {
  return PRODUCTS.find(p => p.stripeProductId === stripeId)
}
