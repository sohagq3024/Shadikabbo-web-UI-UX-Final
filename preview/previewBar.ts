// Small helper on the edge of the screen: switch between account types and pages.
// It is not part of the website and never goes back to Replit.
import { readRole, writeRole } from './session';

const ROLES: [string, string][] = [['visitor', 'Visitor'], ['free', 'Free member'], ['paid', 'Paid member'], ['admin', 'Admin'], ['superadmin', 'Super Admin']];
const PAGES: [string, string][] = [['/', 'Home'], ['/candidates', 'Profiles'], ['/membership', 'Membership'], ['/reviews', 'Reviews'], ['/success-stories', 'Success stories'], ['/about', 'About'], ['/login', 'Login'], ['/register', 'Register']];

export function installPreviewBar() {
  const host = document.createElement('div');
  host.id = 'preview-bar';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{position:fixed;left:0;top:45%;z-index:2147483000;font:600 12px system-ui,sans-serif}
    button,a{font:inherit;cursor:pointer;border:0;border-radius:6px;padding:7px 10px;background:#eef1f8;color:#111827;text-align:left;text-decoration:none}
    #toggle{writing-mode:vertical-rl;border-radius:0 8px 8px 0;background:#111827;color:#fff;padding:12px 6px;box-shadow:0 2px 10px #0004}
    #panel{position:absolute;left:34px;top:-120px;width:270px;padding:12px;background:#fff;border-radius:10px;box-shadow:0 8px 30px #0005;display:grid;grid-template-columns:1fr 1fr;gap:6px}
    #panel[hidden]{display:none} p{grid-column:1/-1;margin:4px 0 0;color:#6b7280;font-weight:500} [aria-pressed=true]{background:#1f2687;color:#fff}
  </style><button id="toggle" type="button" aria-expanded="false">PREVIEW</button><div id="panel" hidden></div>`;
  const panel = root.getElementById('panel')!;
  const toggle = root.getElementById('toggle')!;
  const label = (text: string) => { const p = document.createElement('p'); p.textContent = text; panel.append(p); };
  const button = (text: string, onClick: () => void) => { const element = document.createElement('button'); element.type = 'button'; element.textContent = text; element.onclick = onClick; panel.append(element); return element; };
  label('View the site as');
  const role = readRole();
  for (const [key, text] of ROLES) {
    button(text, () => { writeRole(key); window.location.assign(key === 'visitor' ? '/' : key.includes('admin') ? '/admin' : '/account'); }).setAttribute('aria-pressed', String(role === key));
  }
  label('Open a page');
  for (const [path, text] of PAGES) button(text, () => window.location.assign(path));
  label('Sample data. A reload resets it.');
  toggle.onclick = () => { panel.hidden = !panel.hidden; toggle.setAttribute('aria-expanded', String(!panel.hidden)); };
  document.body.append(host);
}
