// Full screen button. Uses the browser's own full screen where it exists (Android, iPad, computer).
// Safari on the iPhone only allows it for videos; there the way without browser bars is a Home Screen icon, so the button explains that.
// window.GAME_URL (optional): address of the version on its own website, offered to people who cannot play online through the Claude link.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), D = document, E = D.documentElement, U = navigator.userAgent, web = !!window.P2P, url = window.GAME_URL || '';
  const alone = navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches, api = (D.fullscreenEnabled || D.webkitFullscreenEnabled) && (E.requestFullscreen || E.webkitRequestFullscreen);
  const iphone = /iPhone|iPod/.test(U), safari = /Safari\//.test(U), cur = () => D.fullscreenElement || D.webkitFullscreenElement;
  const css = D.createElement('style'); css.textContent = `#fsB{position:absolute;left:calc(var(--l) + 10px);top:calc(var(--t) + ${web ? 8 : 50}px);border-width:3px;border-radius:11px;font-size:15px;min-height:44px;padding:3px 12px 0;background:#ffffffe6}
#fsH{background:#1a1236f2;pointer-events:auto;z-index:9}#fsH>div{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92%,540px);display:grid;gap:12px;text-align:center;font-size:20px;line-height:1.2}#fsH b{font-weight:400;font-size:30px;color:var(--y)}#fsH ol{list-style-position:inside;display:grid;gap:7px}#fsH button{justify-self:center;border-width:3px;border-radius:11px;font-size:19px;min-height:48px;padding:3px 30px 0;background:var(--y)}
#webB{display:block;border:4px solid var(--ink);border-radius:13px;background:#8fe08a;color:var(--ink);font-size:18px;line-height:1;padding:14px 8px 9px;text-decoration:none;pointer-events:auto}`; D.head.append(css);
  if (!alone && (api || (iphone && safari))) {
    const label = () => cur() ? 'Vollbild aus' : 'Vollbild', make = () => { const b = D.createElement('button'); b.textContent = 'Vollbild'; b.addEventListener('click', go); return b; }, bs = [];
    const h = D.createElement('div'); h.id = 'fsH'; h.className = 'scr'; h.innerHTML = '<div><b class="ink">Vollbild auf dem iPhone</b><ol><li>In Safari unten auf Teilen tippen</li><li>„Zum Home-Bildschirm“ auswählen</li><li>Das Spiel über das neue Symbol starten</li></ol><button>Alles klar</button></div>'; h.querySelector('button').addEventListener('click', () => h.classList.remove('on'));
    async function go(){
      if (!api) { h.classList.add('on'); return; }
      try { if (cur()) await (D.exitFullscreen || D.webkitExitFullscreen).call(D); else { await (E.requestFullscreen || E.webkitRequestFullscreen).call(E, { navigationUI: 'hide' }); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {}); } } catch (e) { if (iphone) h.classList.add('on'); }
    }
    const a = make(), p = make(); a.id = 'fsB'; p.className = 'w'; p.style.gridColumn = '1/-1'; bs.push(a, p); $('menu').append(a); $('panel2').firstElementChild.append(p); $('app').append(h);
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(n, () => { bs.forEach(b => { b.textContent = label(); }); dispatchEvent(new Event('resize')); });
  }
  // code keypad: a visible button to confirm, and what went wrong shown right there instead of behind the pad
  { const box = $('pad').firstElementChild, row = D.createElement('div'), ok = D.createElement('button'), st = D.createElement('div'), x = $('padX'), code = () => [...$('slots').children].map(c => c.textContent).join('');
    css.textContent += '#padS{font-size:18px;line-height:1.15;min-height:21px;color:#ffb3a8}#padR{display:flex;gap:10px}#padR button{flex:1;border-width:3px;border-radius:12px;font-size:21px;min-height:50px;padding:3px 8px 0}#padR #padOk{flex:2;background:#8fe08a}#padR #padOk:disabled{background:#b9b3c4}#pad>div{gap:9px}#chips button{font-size:min(14px,1.5cqw);letter-spacing:0}';
    row.id = 'padR'; ok.id = 'padOk'; ok.textContent = 'Beitreten'; ok.disabled = true; st.id = 'padS'; st.setAttribute('role', 'status'); x.replaceWith(row); row.append(x, ok); box.insertBefore(st, $('keys'));
    ok.addEventListener('click', () => window.__game.join(code())); const up = () => { ok.disabled = code().length < 4; st.textContent = $('msg').textContent; };
    new MutationObserver(up).observe($('slots'), { childList: true, subtree: true, characterData: true }); new MutationObserver(up).observe($('msg'), { childList: true, subtree: true, characterData: true }); addEventListener('keydown', e => { if (e.key === 'Enter' && $('pad').classList.contains('on') && !ok.disabled) ok.click(); }); }
  if (url && !web) {
    const a = D.createElement('a'); a.id = 'webB'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Online spielen ohne Login'; a.href = url + (/^#[A-Z]{4}$/.test(location.hash) ? location.hash : ''); a.hidden = true; $('open').before(a);
    setInterval(() => { a.hidden = !/Kein Online/.test($('open').textContent); }, 700);
  }
})();
