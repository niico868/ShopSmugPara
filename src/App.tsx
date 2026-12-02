import { lazy, Suspense, useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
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
const CharacterTee = lazy(() => import('./pages/CharacterTee'))
const SignIn = lazy(() => import('./pages/SignIn'))
const Account = lazy(() => import('./pages/Account'))
const SharedDesign = lazy(() => import('./pages/SharedDesign'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Track = lazy(() => import('./pages/Track'))
const Faq = lazy(() => import('./pages/Faq'))
const Policy = lazy(() => import('./pages/Policy'))
const OrderStatus = lazy(() => import('./pages/OrderStatus'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Orders = lazy(() => import('./pages/admin/Orders'))
const OrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const Products = lazy(() => import('./pages/admin/Products'))
const Designs = lazy(() => import('./pages/admin/Designs'))
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'))
const Rewards = lazy(() => import('./pages/admin/Rewards'))
const ContrabandAdmin = lazy(() => import('./pages/admin/Contraband'))
const WhatsAppLeads = lazy(() => import('./pages/admin/WhatsAppLeads'))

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
          <Route path="character" element={<CharacterTee />} />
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
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="products" element={<Products />} />
          <Route path="designs" element={<Designs />} />
          <Route path="whatsapp" element={<WhatsAppLeads />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="contraband" element={<ContrabandAdmin />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
