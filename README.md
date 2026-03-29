# When2Buy Stripe Billing Hub

> 公司所有付费产品的统一收费管理平台。一个 Stripe 账号管理多个产品，一个 Dashboard 看清所有收入。

## 功能

| 页面 | 功能 |
|------|------|
| **总览** | 所有产品的活跃订阅数、MRR、最近收款记录 |
| **产品管理** | 查看各产品的 Stripe 配置、价格方案、订阅数 |
| **订阅列表** | 所有产品的所有用户订阅，含状态筛选 |
| **收入分析** | 按产品/月度分析收入，可视化图表 |
| **Stripe 教程** | 从零上手 Stripe，如何接入新产品的完整指南 |

## 架构设计

```
一个 Stripe 账号
├── Product: AI Agent 设计课
│   └── Price: ¥299/年
├── Product: 产品 B
│   ├── Price: ¥99/月
│   └── Price: ¥999/年
└── Product: 产品 C
    └── Price: ¥49/月

              ↓ 所有事件

统一 Webhook: /api/webhook
  ├── 解析 metadata.product_id
  └── 路由到各产品处理逻辑

Billing Hub Dashboard
  └── 聚合所有产品数据，统一展示
```

## 快速开始

```bash
git clone https://github.com/when2buy/stripe-billing-hub.git
cd stripe-billing-hub
npm install

cp .env.example .env.local
# 编辑 .env.local，填入 Stripe Key

npm run dev       # 开发模式
npm run build && npm start  # 生产模式
```

## 接入新产品（3 分钟）

1. Stripe Dashboard → 创建新 Product → 复制 `prod_xxx`
2. `.env.local` 添加：`STRIPE_PRODUCT_YOUR_PRODUCT=prod_xxx`
3. `lib/stripe.ts` 的 `PRODUCTS` 数组添加一条记录
4. 重启服务，新产品自动出现在所有页面

详细步骤见 [Stripe 教程页面](http://localhost:3000/docs) 或 [STRIPE-GUIDE.md](./STRIPE-GUIDE.md)。

## 当前接入产品

- **AI Agent 设计课** (`agent-design-course`) — 课程订阅平台

## 项目结构

```
stripe-billing-hub/
├── app/
│   ├── page.tsx              # 总览 Dashboard
│   ├── products/page.tsx     # 产品管理
│   ├── subscriptions/page.tsx # 订阅列表
│   ├── revenue/page.tsx      # 收入分析
│   ├── docs/page.tsx         # Stripe 教程
│   └── api/webhook/route.ts  # 统一 Webhook 处理器
├── lib/
│   └── stripe.ts             # Stripe 客户端 + 产品注册表
├── .env.example              # 环境变量模板
└── README.md
```

## 部署

参考 [DEPLOY.md](./DEPLOY.md) 或直接部署到 Vercel：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/when2buy/stripe-billing-hub)

## 安全说明

- `STRIPE_SECRET_KEY` 仅服务端使用，永远不暴露给前端
- Webhook 处理器强制验证 Stripe 签名
- 建议在 Nginx/Cloudflare 层限制只有 Stripe IP 能访问 `/api/webhook`
- 本项目无用户系统，建议通过 IP 白名单或 Basic Auth 保护管理页面
