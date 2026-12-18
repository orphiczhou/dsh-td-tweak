/**
 * Client half of the td-tweak bundle.
 *
 * What it fixes (v0.3 — single pill)
 * ----------------------------------
 * dsh-thoughtdag (0.5.15) injects a floating "对话 | 思维图" switcher pill:
 *
 *   .dsh-td-switch { position:fixed; top:12px; left:60%; … }   // ~36px tall
 *
 * User-requested adjustments, CSS-only:
 *
 *   1. OUTER pill (host page): compact (36px -> 28px) and moved from the
 *      middle of the strip (`left:60%`) to the LEFT edge, snug against the
 *      app menu (应用/编辑). The menu's right edge is measured in the DOM
 *      ([role=menubar], falling back to a text scan of the top strip) and
 *      published as `--td-tweak-left` on <html>; when nothing can be
 *      measured, a tunable fallback (DEFAULT_LEFT_PX) applies.
 *
 *   2. ONE pill for both views. The SPA shows a second switch of its own
 *      inside the /thoughtdag/ iframe and hides the outer pill once it
 *      boots — but the iframe's top edge is pinned BELOW the host's top
 *      strip (`inset: var(--dsh-frame-top-clearance) 0 0 0`), so anything
 *      drawn at a negative y inside it is clipped: the inner switch can
 *      never be aligned with the menu row. So this bundle instead
 *        - hides the SPA's inner switch (`[data-harness-view-switch]`,
 *          styled from inside the same-origin iframe document), and
 *        - keeps the outer pill visible at all times
 *          (`.dsh-td-switch[hidden] { display:flex }` beats thoughtdag's
 *          own hide rule), so there is exactly one switch, always in the
 *          same spot next to the menu, in both views.
 *
 *   3. While the canvas is open, the pill inverts against the light canvas
 *      (dark pill, light text, light active chip) via a `:has()` selector
 *      on the pill's wrapper; in engines without `:has()` the pill simply
 *      keeps its light look (graceful degradation).
 *
 * Why the observers: thoughtdag applies its UI after this bundle
 * (`immediately: false`), and the outer sheet must land AFTER thoughtdag's
 * own <style> (equal specificity -> document order decides). The `hidden`
 * override and the `:has()` inversion add !important / higher-specificity
 * selectors, so they win regardless. Every hook is idempotent; each
 * observer disconnects once its job is done.
 *
 * Revert = disable this bundle. thoughtdag's own behavior (view toggling,
 * postMessage wiring, aria states) is untouched — only geometry, visibility
 * and colors change.
 */

window.__ModuleLoader__.load({
  id: '@local/dsh-td-tweak',
  factory() {
    const STYLE_ID = 'data-dsh-td-tweak'
    const VAR_LEFT = '--td-tweak-left'

    /** Fallback when the app menu cannot be measured (tune this one number). */
    const DEFAULT_LEFT_PX = 110

    /** Distance between the menu's right edge and the pill. */
    const MENU_GAP_PX = 12

    /**
     * Manual fine-tune, no code edit needed:
     *   localStorage.setItem('td-tweak-left', '123')  // px from window left
     *   location.reload()
     * Clear with localStorage.removeItem('td-tweak-left').
     */
    function leftOverride() {
      try {
        const v = parseFloat(localStorage.getItem('td-tweak-left'))
        return isFinite(v) && v >= 0 ? Math.round(v) : null
      } catch (error) { return null }
    }

    /* ---------------- stylesheets ---------------- */

    const CSS_HOST = `
/* 1) ThoughtDAG view switcher: compact + pin left, next to the app menu.
   --td-tweak-left is set from the measured menu right edge (JS below);
   it falls back to ${DEFAULT_LEFT_PX}px when nothing was measured. */
.dsh-td-switch {
  left: var(${VAR_LEFT}, ${DEFAULT_LEFT_PX}px);
  right: auto;
  transform: none;
  top: 7px;
  padding: 2px;
  gap: 1px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, .08);
}
.dsh-td-switch button {
  height: 22px;
  padding: 0 9px;
  font: 600 11px Inter, system-ui, sans-serif;
}
.dsh-td-switch .dsh-td-mark {
  width: 6px;
  height: 6px;
  margin: 0 4px 0 6px;
  box-shadow: 0 -5px 0 #a99cff, 0 5px 0 #f0a35a;
}
/* 元方法入口(@local/dsh-meta-loop 的面板):同一枚胶囊里的第三个按钮,
   与「对话|思维图」同款 + 绿色圆点标记;active 由 meta-loop 广播的状态驱动。 */
.dsh-td-switch .dsh-td-meta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dsh-td-switch .dsh-td-meta::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #16a34a;
  flex: none;
}
.dsh-td-switch .dsh-td-meta.active {
  background: #111827;
  color: #fff;
}
body > div:has(> .dsh-td-overlay:not([hidden])) > .dsh-td-switch .dsh-td-meta.active {
  background: #faf9f7;
  color: #111827;
}
/* desktop hosts center the pill inside the frame's top strip; 2026-10-13 修正:
   原公式用 --dsh-frame-top-clearance 居中,而本环境该变量异常大(≈2090px),把胶囊推到视口底边
   (y≈1032)以致整枚胶囊不可见;顶栏菜单行是固定一行,直接钉住。 */
html[data-platform] .dsh-td-switch,
html[data-windows-titlebar] .dsh-td-switch {
  top: 7px;
}

/* 2) one switch for both views: the pill never steps aside for the SPA's
   own (unalignable, see header comment) switch */
.dsh-td-switch[hidden] {
  display: flex !important;
}

/* 3) while the canvas is open, invert the pill against the light canvas.
   The wrapper is thoughtdag's anonymous div (body > div), matched with
   :has(); engines without :has() simply skip these rules. */
body > div:has(> .dsh-td-overlay:not([hidden])) > .dsh-td-switch {
  background: rgba(17, 24, 39, .96);
  border-color: rgba(255, 255, 255, .16);
  box-shadow: 0 1px 8px rgba(0, 0, 0, .25);
}
body > div:has(> .dsh-td-overlay:not([hidden])) > .dsh-td-switch button {
  color: #cbd5e1;
}
body > div:has(> .dsh-td-overlay:not([hidden])) > .dsh-td-switch button:hover {
  background: rgba(255, 255, 255, .10);
  color: #ffffff;
}
body > div:has(> .dsh-td-overlay:not([hidden])) > .dsh-td-switch button.active {
  background: #faf9f7;
  color: #111827;
}
`

    /* The SPA's own switch: hidden outright (it lives inside the iframe,
       below the top strip, and can never be aligned with the menu row).
       Must be injected into the iframe document — CSS does not cross
       document boundaries, even same-origin ones. */

    const CSS_IFRAME = `
/* dsh-td-tweak: the host page keeps one switch next to the app menu in
   every view; this in-canvas duplicate would sit below the strip no matter
   what, so it goes. */
[data-harness-view-switch] {
  display: none !important;
}
`

    /* ---------------- helpers ---------------- */

    function injectStyle(doc, id, css) {
      const existing = doc.getElementById(id)
      if (existing) return existing
      const style = doc.createElement('style')
      style.setAttribute(id, '')
      style.textContent = css
      doc.head.append(style)
      return style
    }

    /** Menu labels as rendered (common variants; extend if yours differ). */
    const MENU_LABELS = ['应用', '编辑', '应用(A)', '编辑(E)', 'File', 'Edit']

    /** Elements whose trimmed text is exactly a menu label, piercing shadows. */
    function collectMenuLabelElements() {
      const out = []
      const visit = (root) => {
        for (const el of root.querySelectorAll('*')) {
          const t = (el.textContent || '').trim()
          if (MENU_LABELS.includes(t)) out.push(el)
          if (el.shadowRoot) visit(el.shadowRoot)
        }
      }
      visit(document.body)
      return out
    }

    /**
     * The app menu's right edge, in viewport px. Strategies, in order:
     *   1. a real menubar ([role=menubar]);
     *   2. a shadow-piercing scan for menu-label elements in the top strip
     *      (y < 60): both the inner text span and its padded menu-item box
     *      match, so taking the widest sane box (≤200px wide) yields the
     *      item's right edge — the one to sit next to;
     *   3. null -> caller keeps the CSS fallback (or the localStorage
     *      override, see leftOverride).
     */
    function measureMenuLeft() {
      try {
        const menubar = document.querySelector('[role="menubar"]')
        if (menubar) {
          const r = menubar.getBoundingClientRect()
          if (r.right > 0 && r.top < 60) return Math.round(r.right + MENU_GAP_PX)
        }
        let best = -1
        for (const el of collectMenuLabelElements()) {
          const r = el.getBoundingClientRect()
          if (r.top < 0 || r.top > 60) continue
          if (r.width <= 0 || r.width > 200 || r.height > 60) continue
          if (r.right > best) best = r.right
        }
        if (best > 0) return Math.round(best + MENU_GAP_PX)
      } catch (error) { /* measurement is best-effort */ }
      return null
    }

    function setLeftVar(px) {
      document.documentElement.style.setProperty(VAR_LEFT, px + 'px')
    }

    /* ---------------- iframe (SPA) half ---------------- */

    function hookIframeDoc(doc) {
      if (doc.getElementById(STYLE_ID + '-iframe')) return
      injectStyle(doc, STYLE_ID + '-iframe', CSS_IFRAME)
    }

    function isRealDoc(doc) {
      try {
        return !!(doc && doc.body && doc.location && doc.location.href !== 'about:blank')
      } catch (error) { return false }
    }

    let frameHooked = false

    function watchIframe() {
      const frame = document.querySelector('.dsh-td-overlay iframe')
      if (!frame) return false
      if (frameHooked) { refreshHook(); return true }
      frameHooked = true
      const tryNow = () => {
        let doc = null
        try { doc = frame.contentDocument } catch (error) { return }
        // before the first 思维图 click the frame is still about:blank —
        // its real document only exists after the navigation's load event
        if (!isRealDoc(doc)) return
        hookIframeDoc(doc)
      }
      frame.addEventListener('load', tryNow) // fires on the first real navigation
      tryNow() // the SPA may already be open (e.g. after a plugin refresh)
      return true
    }

    /** The iframe's document may have been re-created without a load event. */
    function refreshHook() {
      let doc = null
      try { doc = document.querySelector('.dsh-td-overlay iframe')?.contentDocument } catch (error) { return }
      if (isRealDoc(doc)) hookIframeDoc(doc)
    }

    /* ---------------- boot ---------------- */

    function injectOnce() {
      if (document.getElementById(STYLE_ID)) return true
      // Only inject once the target exists, so this sheet lands AFTER
      // thoughtdag's own <style> in document order (equal specificity ->
      // later sheet wins the cascade).
      if (!document.querySelector('.dsh-td-switch')) return false
      injectStyle(document, STYLE_ID, CSS_HOST)
      return true
    }

    /** The menu may mount after us: re-measure briefly, then on resize only. */
    function startLeftTracking() {
      const apply = () => {
        const o = leftOverride()
        if (o) { setLeftVar(o); return true } // manual wins, no re-measuring
        const px = measureMenuLeft()
        setLeftVar(px || DEFAULT_LEFT_PX)
        return !!px
      }
      let tries = 0
      const timer = setInterval(() => {
        if (apply() || ++tries >= 10) clearInterval(timer)
      }, 1000)
      apply()
      if (!leftOverride()) {
        window.addEventListener('resize', () => {
          const px = measureMenuLeft()
          if (px) setLeftVar(px)
        })
      }
    }

    /* ---------------- 元方法入口(third seat in the same pill) ----------------
       面板本体归 @local/dsh-meta-loop(它注册 window.__metaLoopUi 并提供 /metaloop/ 面板);
       这里只做「同一枚胶囊里的第三个按钮」:与对话|思维图同款、同位置、同步 active 状态。
       面板未加载时退回自定义事件,面板自己监听(解耦,彼此可独立禁用)。 */
    const META_BTN_CLASS = 'dsh-td-meta'

    function toggleMetaLoop() {
      const api = (typeof window !== 'undefined') ? window.__metaLoopUi : null
      if (api && typeof api.toggle === 'function') { try { api.toggle(); return } catch (e) { /* fall through */ } }
      try { window.dispatchEvent(new CustomEvent('meta-loop:toggle')) } catch (e) { /* ignore */ }
    }

    function ensureMetaButton() {
      const pill = document.querySelector('.dsh-td-switch')
      if (!pill) return false
      /* 兜底钳制:任何 CSS/变量变化把胶囊推出顶栏带(实测曾被 --dsh-frame-top-clearance 推到 y≈1032),
         就地钉回菜单行——不改原插件内容,只加内联 top。 */
      try {
        const r = pill.getBoundingClientRect()
        if (r.top < 0 || r.top > 48) pill.style.top = '7px'
        if (r.left < 0 || r.left > (window.innerWidth || 2560) - 40) pill.style.left = `var(${VAR_LEFT}, ${DEFAULT_LEFT_PX}px)`
      } catch (e) { /* ignore */ }
      if (pill.querySelector('.' + META_BTN_CLASS)) return true
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = META_BTN_CLASS
      btn.setAttribute('aria-pressed', 'false')
      btn.textContent = '元方法'
      btn.addEventListener('click', toggleMetaLoop)
      pill.append(btn)
      return true
    }

    /** 面板开关状态 → 按钮 active(面板每次开合广播 meta-loop:state)。 */
    function watchMetaState() {
      const sync = (open) => {
        for (const b of Array.from(document.querySelectorAll('.' + META_BTN_CLASS))) {
          b.classList.toggle('active', !!open)
          b.setAttribute('aria-pressed', String(!!open))
        }
      }
      window.addEventListener('meta-loop:state', (e) => sync(e && e.detail && e.detail.open))
      const api = window.__metaLoopUi
      if (api && typeof api.isOpen === 'function') { try { sync(api.isOpen()) } catch (e) { /* ignore */ } }
    }

    return {
      inject: [],
      apply() {
        // thoughtdag applies its UI later than this bundle (it is declared
        // `immediately: false`): watch the document until the pill shows up.
        const observer = new MutationObserver(() => {
          if (!injectOnce()) return
          observer.disconnect()
          startLeftTracking()
          watchIframe()
          ensureMetaButton()
        })
        observer.observe(document.documentElement, { childList: true, subtree: true })
        // the iframe may already be open from an earlier moment of this page
        watchIframe()
        // 元方法按钮 + 胶囊位置钳制:thoughtdag 惰性加载/窗口缩放/变量变化都可能让胶囊晚到或跑偏,
        // 常驻低频巡检(2s,幂等;只有异常时才写 DOM)比一次性重试更可靠。
        watchMetaState()
        ensureMetaButton()
        setInterval(ensureMetaButton, 2000)
      },
    }
  },
})
