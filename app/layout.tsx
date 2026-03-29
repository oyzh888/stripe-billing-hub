import type { Metadata } from 'next'
import './globals.css'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'When2Buy Billing Hub',
  description: '公司统一收费管理平台',
}

const navItems = [
  { href: '/',               label: '总览',     icon: '📊' },
  { href: '/products',       label: '产品管理', icon: '📦' },
  { href: '/subscriptions',  label: '订阅列表', icon: '👥' },
  { href: '/revenue',        label: '收入分析', icon: '💰' },
  { href: '/docs',           label: 'Stripe 教程', icon: '📚' },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-gray-950 text-gray-100 min-h-screen flex">
        {/* Sidebar */}
        <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col fixed h-screen">
          <div className="p-5 border-b border-gray-800">
            <div className="text-lg font-bold text-white">💳 Billing Hub</div>
            <div className="text-xs text-gray-500 mt-0.5">When2Buy 统一收费平台</div>
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {navItems.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-all text-sm"
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="p-4 border-t border-gray-800">
            <a
              href="https://dashboard.stripe.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              <span>🔗</span>
              <span>Stripe Dashboard</span>
            </a>
          </div>
        </aside>

        {/* Main content */}
        <main className="ml-56 flex-1 p-8">
          {children}
        </main>
      </body>
    </html>
  )
}
