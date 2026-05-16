/* Client-side password gate. Decrypts window.__ENC into APPLICATIONS, then boots app.js.
 *
 * Security notes:
 *   - data.enc.js is AES-256-GCM ciphertext. Even though it's served publicly,
 *     it cannot be decrypted without the passphrase.
 *   - Wrong passwords fail because GCM auth-tag verification fails.
 *   - On success, the passphrase is cached in localStorage so users don't re-enter
 *     it on every visit. Sign-out clears it.
 */

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function deriveKey(pass, salt, iter) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

async function tryDecrypt(pass) {
  const { salt, iv, ct, iter } = window.__ENC;
  const key = await deriveKey(pass, b64(salt), iter);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(iv) }, key, b64(ct));
  return new TextDecoder().decode(pt);
}

async function boot(pass) {
  let dataSrc;
  try { dataSrc = await tryDecrypt(pass); }
  catch { return false; }

  // Evaluate data.js in this scope so APPLICATIONS becomes available globally.
  // (data.js is `const APPLICATIONS = [...]`)
  const fn = new Function(dataSrc + '\nreturn APPLICATIONS;');
  window.APPLICATIONS = fn();

  // Now load app.js (deferred until decryption succeeded).
  const s = document.createElement('script');
  s.src = 'app.js';
  document.body.appendChild(s);

  // Cache the passphrase for next visit
  try { localStorage.setItem('jh.pass', pass); } catch {}
  return true;
}

function renderGate(msg) {
  document.body.innerHTML = `
    <div class="bg-aurora"><div class="orb-3"></div></div>
    <div class="bg-grain"></div>
    <div class="gate">
      <div class="gate-card">
        <div class="gate-mark">JH</div>
        <h1>JobHunt</h1>
        <p>Private dashboard. Enter your access passphrase to continue.</p>
        ${msg ? `<div class="gate-error">${msg}</div>` : ''}
        <form id="gate-form">
          <input id="gate-pass" type="password" autocomplete="current-password"
                 placeholder="Passphrase" autofocus required spellcheck="false" />
          <button type="submit">Unlock</button>
        </form>
        <div class="gate-hint">Don't have it? Ask Saurabh or Akanksha.</div>
      </div>
    </div>
  `;
  const form = document.getElementById('gate-form');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true; btn.textContent = 'Unlocking…';
    const ok = await boot(document.getElementById('gate-pass').value);
    if (!ok) {
      btn.disabled = false; btn.textContent = 'Unlock';
      renderGate('That passphrase didn’t work. Try again.');
    } else {
      location.reload();
    }
  });
}

(async function init() {
  if (!window.__ENC) { renderGate('Encrypted data file failed to load.'); return; }
  const cached = (() => { try { return localStorage.getItem('jh.pass'); } catch { return null; } })();
  if (cached && await boot(cached)) return;       // silent unlock from cache
  if (cached) try { localStorage.removeItem('jh.pass'); } catch {}
  renderGate(null);
})();

// expose sign-out for later use
window.__signOut = () => { try { localStorage.removeItem('jh.pass'); } catch {} location.reload(); };
