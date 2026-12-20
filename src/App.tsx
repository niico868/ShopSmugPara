import { lazy, Suspense, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { RouteProgress } from './components/Feedback'
import { RequireAccount } from './components/RequireAccount'
import Home from './pages/Home'
import { Button } from './components/ui'
import { NOT_FOUND_META } from './lib/pageMeta'
import { applyPageMeta } from './lib/usePageMeta'

const Shop = lazy(() => import('./pages/Shop'))
const Product = lazy(() => import('./pages/Product'))
const Designer = lazy(() => import('./pages/Designer'))
const Archive = lazy(() => import('./pages/Archive'))
const SignIn = lazy(() => import('./pages/SignIn'))
const Account = lazy(() => import('./pages/Account'))
const SharedDesign = lazy(() => import('./pages/SharedDesign'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Track = lazy(() => import('./pages/Track'))
const Faq = lazy(() => import('./pages/Faq'))
const Policy = lazy(() => import('./pages/Policy'))
const OrderStatus = lazy(() => import('./pages/OrderStatus'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const OrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const Designs = lazy(() => import('./pages/admin/Designs'))
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'))
const Rewards = lazy(() => import('./pages/admin/Rewards'))
const ContrabandAdmin = lazy(() => import('./pages/admin/Contraband'))
const WhatsAppLeads = lazy(() => import('./pages/admin/WhatsAppLeads'))
// SMUGPARA COMMAND (the dark admin app).
const CmdHome = lazy(() => import('./pages/admin/command/Home'))
const CmdOrders = lazy(() => import('./pages/admin/command/Orders'))
const CmdProducts = lazy(() => import('./pages/admin/command/Products'))
const CmdProductEditor = lazy(() => import('./pages/admin/command/ProductEditor'))
const CmdCustomers = lazy(() => import('./pages/admin/command/Customers'))
const CmdCustomerProfile = lazy(() => import('./pages/admin/command/Customers').then((m) => ({ default: m.CustomerProfile })))
const CmdMessages = lazy(() => import('./pages/admin/command/Customers').then((m) => ({ default: m.Messages })))
const CmdMore = lazy(() => import('./pages/admin/command/More'))
const CmdNotifications = lazy(() => import('./pages/admin/command/More').then((m) => ({ default: m.Notifications })))
const CmdConnection = lazy(() => import('./pages/admin/command/More').then((m) => ({ default: m.Connection })))
const CmdWebsite = lazy(() => import('./pages/admin/command/Website'))
const CmdDrops = lazy(() => import('./pages/admin/command/Drops'))
const CmdAnalytics = lazy(() => import('./pages/admin/command/Analytics'))
const CmdDiscounts = lazy(() => import('./pages/admin/command/Discounts'))
const Legacy = lazy(() => import('./pages/admin/command/Shell').then((m) => ({ default: m.Legacy })))

function NotFound() {
  const { pathname } = useLocation()
  useEffect(() => applyPageMeta(NOT_FOUND_META, pathname), [pathname])
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="font-poster text-9xl text-acid">404</p>
        <p className="text-ink-400">This page wandered off.</p>
        <Link to="/shop" className="mt-6 inline-block"><Button size="lg">Back to shop</Button></Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteProgress />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="shop/:slug" element={<Product />} />
          {/* The SPxGTA page is retired (owner, 20 Dec 2026); old links land on the hidden Archive. */}
          <Route path="character" element={<Navigate to="/archive" replace />} />
          <Route path="archive" element={<Archive />} />
          <Route path="design" element={<RequireAccount><Designer /></RequireAccount>} />
          <Route path="signin" element={<SignIn />} />
          <Route path="account" element={<RequireAccount><Account /></RequireAccount>} />
          <Route path="d/:id" element={<SharedDesign />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="track" element={<Track />} />
          <Route path="faq" element={<Faq />} />
          <Route path="terms" element={<Policy doc="terms" />} />
          <Route path="privacy" element={<Policy doc="privacy" />} />
          <Route path="returns" element={<Policy doc="returns" />} />
          <Route path="order/:code" element={<OrderStatus />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<CmdHome />} />
          <Route path="orders" element={<CmdOrders />} />
          <Route path="orders/:id" element={<Legacy><OrderDetail /></Legacy>} />
          <Route path="products" element={<CmdProducts />} />
          <Route path="products/new" element={<CmdProductEditor />} />
          <Route path="products/:id" element={<CmdProductEditor />} />
          <Route path="customers" element={<CmdCustomers />} />
          <Route path="customers/message" element={<CmdMessages />} />
          <Route path="customers/:key" element={<CmdCustomerProfile />} />
          <Route path="more" element={<CmdMore />} />
          <Route path="website" element={<CmdWebsite />} />
          <Route path="drops" element={<CmdDrops />} />
          <Route path="analytics" element={<CmdAnalytics />} />
          <Route path="discounts" element={<CmdDiscounts />} />
          <Route path="notifications" element={<CmdNotifications />} />
          <Route path="connection" element={<CmdConnection />} />
          <Route path="designs" element={<Legacy><Designs /></Legacy>} />
          <Route path="whatsapp" element={<Legacy><WhatsAppLeads /></Legacy>} />
          <Route path="rewards" element={<Legacy><Rewards /></Legacy>} />
          <Route path="contraband" element={<Legacy><ContrabandAdmin /></Legacy>} />
          <Route path="settings" element={<Legacy><SettingsPage /></Legacy>} />
          <Route path="*" element={<CmdHome />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
