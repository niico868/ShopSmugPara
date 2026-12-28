import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The Cloudflare Worker (worker/index.ts) reads this to look up shared designs for link previews.
// Both values already ship inside the site's JavaScript, so publishing them as a file reveals nothing new.
function shareConfig(env: Record<string, string>): Plugin {
  return {
    name: 'share-config',
    apply: 'build',
    generateBundle() {
      // Cleaned the same way as src/lib/supabase.ts: pasted values often carry quotes or the /rest/v1 path.
      const clean = (v?: string) => v?.trim().replace(/^["']|["']$/g, '').trim() || undefined
      const url = clean(env.VITE_SUPABASE_URL)?.replace(/\/(rest\/v1\/?)?$/, '')
      const key = clean(env.VITE_SUPABASE_ANON_KEY)
      if (url && key) this.emitFile({ type: 'asset', fileName: 'share-config.json', source: JSON.stringify({ url, key }) })
    },
  }
}

// Google Tag Manager container (the owner's, made 28 Dec 2026). It's a public ID, so it's the fallback and the tag works
// with no Cloudflare step. A build variable VITE_GTM_ID swaps it for another container; VITE_GTM_ID=off turns it off.
const DEFAULT_GTM_ID = 'GTM-PRCB8WFB'
function gtmId(env: Record<string, string>) {
  const v = (env.VITE_GTM_ID ?? '').trim().replace(/^["']|["']$/g, '').trim()
  if (/^(off|none|false|0)$/i.test(v)) return ''
  return /^GTM-[A-Z0-9]+$/i.test(v) ? v.toUpperCase() : DEFAULT_GTM_ID
}

// Puts Google's standard Tag Manager snippet straight into index.html (top of <head>, plus the <noscript> frame at the
// top of <body>), so it is in the page Google's tag checker downloads, not only added later by JavaScript.
// It skips /admin, so the owner's own work in SMUGPARA COMMAND is never counted as shop visits.
function tagManager(id: string): Plugin {
  return {
    name: 'google-tag-manager',
    transformIndexHtml(html) {
      if (!id) return html
      const head = `<!-- Google Tag Manager -->
    <script>if(!location.pathname.startsWith('/admin'))(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${id}');</script>
    <!-- End Google Tag Manager -->`
      const body = `<!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->`
      return html.replace(/<head>/, `<head>\n    ${head}`).replace(/<body>/, `<body>\n    ${body}`)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const gtm = gtmId(env)
  return {
  plugins: [react(), shareConfig(env), tagManager(gtm)],
  // src/lib/analytics.ts reads this to know Tag Manager is on (then it feeds Tag Manager instead of loading GA4 itself).
  define: { __GTM_ID__: JSON.stringify(gtm) },
  // Background removal runs on the CPU-only build of ONNX Runtime and loads its WebAssembly from /bg-removal/.
  // Pointing the default and WebGPU builds at it keeps an unused 24 MB WebAssembly file out of the site.
  resolve: { alias: [{ find: /^onnxruntime-web(\/webgpu)?$/, replacement: 'onnxruntime-web/wasm' }] },
  }
})
