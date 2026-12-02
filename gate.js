// gate.js: password screen for every Team 10 page. Each new tab or window asks for it once.
(function () {
  var KEY = 't10-pass', H = '7eb7a5c2bc40e3d36e30c28204831d1296b70e3dfe37df2bc48a43fe754d3908';
  // Remembered only in this tab (survives reloads and moving between Team 10 pages); every new tab or window asks again.
  try { localStorage.removeItem(KEY); } catch (e) {}   // forget the old 'remember on this device forever'
  var mem = null;
  function get() { try { return sessionStorage.getItem(KEY) || mem; } catch (e) { return mem; } }
  function put(v) { mem = v; try { sessionStorage.setItem(KEY, v); } catch (e) {} }
  if (get() === H) return;
  var locked = true;
  // Keep page shortcuts (numbers, F, R, arrows...) from firing while the password is typed.
  ['keydown', 'keyup', 'keypress'].forEach(function (t) {
    window.addEventListener(t, function (e) { if (locked) e.stopImmediatePropagation(); }, true);
  });
  var css = '#t10-gate{position:fixed;inset:0;z-index:2147483647;background:#0d0b0a;display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;color:#f6efe6}' +
    '#t10-gate form{width:min(340px,86vw);text-align:center}' +
    '#t10-gate h1{font:400 34px/1.1 Georgia,"Times New Roman",serif;margin:0 0 18px}' +
    '#t10-gate input{width:100%;font-size:20px;padding:14px 16px;border-radius:12px;border:1px solid #3a312a;background:#1a1613;color:#f6efe6;outline:none;text-align:center;letter-spacing:.08em}' +
    '#t10-gate input:focus{border-color:#d4a24c}' +
    '#t10-gate button{margin-top:12px;width:100%;font-size:18px;font-weight:800;padding:13px;border:0;border-radius:12px;background:#d4a24c;color:#14100a;cursor:pointer}' +
    '#t10-gate p{color:#b8ab9b;font-size:14px;min-height:20px;margin:12px 0 0}';
  var st = document.createElement('style'); st.textContent = css;
  var g = document.createElement('div'); g.id = 't10-gate';
  g.innerHTML = '<form autocomplete="off"><h1>Team 10</h1><input id="t10-pw" type="password" placeholder="Password" autocapitalize="characters" autocorrect="off" spellcheck="false"><button type="submit">Enter</button><p id="t10-msg"></p></form>';
  // Clicks and taps on the password screen must not reach the page underneath (some pages start on any click).
  ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel', 'contextmenu'].forEach(function (t) {
    g.addEventListener(t, function (e) { e.stopPropagation(); });
  });
  var root = document.documentElement; root.appendChild(st); root.appendChild(g);
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function focus() { var i = document.getElementById('t10-pw'); if (i) i.focus(); }
  setTimeout(focus, 50); document.addEventListener('DOMContentLoaded', focus);
  g.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = document.getElementById('t10-pw').value.trim().toUpperCase();
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (d) {
      if (hex(d) === H) { put(H); locked = false; g.remove(); st.remove(); }
      else { document.getElementById('t10-msg').textContent = 'Wrong password'; document.getElementById('t10-pw').select(); }
    });
  });
})();
