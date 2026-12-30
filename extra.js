// Web version only: an invite button in the lobby. Sends a link that opens the lobby directly.
(() => {
  // a second invite link opened in the same tab only changes the part after #
  addEventListener('hashchange', () => { const h = document.getElementById('home'), m = document.getElementById('menu'); if (/^#[A-Za-z]{4}$/.test(location.hash) && h && m && !h.hidden && m.classList.contains('on')) location.reload(); });
  const leave = document.getElementById('leave'), code = document.getElementById('lCode'); if (!leave || !code) return;
  const row = document.createElement('div'), b = document.createElement('button'); row.className = 'row'; b.id = 'invite'; b.type = 'button'; b.textContent = 'Link schicken';
  b.style.cssText = 'background:#ffe21f;border-width:3px;border-radius:11px;font-size:16px;min-height:40px;padding-top:2px'; leave.replaceWith(row); row.append(b, leave);
  let t = 0; const flash = s => { b.textContent = s; clearTimeout(t); t = setTimeout(() => { b.textContent = 'Link schicken'; }, 2500); };
  b.addEventListener('click', async () => {
    const c = code.textContent.trim(); if (!/^[A-Z]{4}$/.test(c)) return; const url = location.origin + location.pathname + '#' + c;
    if (navigator.share) { try { await navigator.share({ title: 'Vallendar Royale', text: 'Komm in die Lobby, Code ' + c, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); flash('Link kopiert'); } catch (e) { flash('Code ' + c); }
  });
})();
