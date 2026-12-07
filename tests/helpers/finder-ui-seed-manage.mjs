// Starts the local finder preview with six finders in different states (for tests/ui-finder-manage.py). Prints {"port"} first.
import { startPreview } from './finder-dev-server.mjs';
const { env, port } = await startPreview(8767);
const adm = env.post({ action: 'admin_login', password: 'preview-admin-pass' });
const mk = (name, activate = true) => {
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name });
  if (activate) env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
  return a.finderId;
};
const set = (tab, id, k, v) => { const g = env.grids[tab], h = g[0], r = g.find((x, i) => i > 0 && x[h.indexOf('Finder ID')] === id); r[h.indexOf(k)] = v; };
const ana = mk('Ana'); env.post({ action: 'login', finderId: ana, password: 'my-own-password-1' });                    // logged in today
const ben = mk('Ben'); env.post({ action: 'admin_set_active', token: adm.token, finderId: ben, active: false }); set('Finders', ben, 'Last Login', '');       // deactivated, no leads, never logged in
const cara = mk('Cara', false);                                                                                          // invite not used
const dev = mk('Dev'); set('Finders', dev, 'Last Login', new Date(Date.now() - 10 * 864e5).toISOString());              // logged in 10 days ago
const eli = mk('Eli'); env.post({ action: 'admin_set_active', token: adm.token, finderId: eli, active: false }); set('Finders', eli, 'Last Login', new Date(Date.now() - 3 * 864e5).toISOString());        // deactivated WITH an unpaid purchase, last login 3 days ago
const g = env.grids['Finds'], h = g[0], r = h.map(() => ''), s = (k, v) => { r[h.indexOf(k)] = v; };
s('Find ID', 'SEED1'); s('Finder ID', eli); s('Finder Name', 'Eli'); s('Submitted At', new Date().toISOString()); s('Status', 'Accepted'); s('Purchased', 'yes'); s('Pay Amount', '10'); g.push(r);
console.log(JSON.stringify({ port, ids: { ana, ben, cara, dev, eli } }));
