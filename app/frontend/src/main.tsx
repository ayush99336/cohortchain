// Pre-import polyfill shims to ensure they're available for Anchor browser bundle
import 'vite-plugin-node-polyfills/shims/global'
import 'vite-plugin-node-polyfills/shims/buffer'
import 'vite-plugin-node-polyfills/shims/process'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import { App } from './app.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
// Patch BigInt so we can log it using JSON.stringify without any errors
declare global {
  interface BigInt {
    toJSON(): string
  }
}

BigInt.prototype.toJSON = function () {
  return this.toString()
}
