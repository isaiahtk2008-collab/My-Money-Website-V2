// Starts the local finder preview on a mock sheet, makes one finder, prints {"port","token","name","fid","admin"} as the first line, then keeps serving. Used by tests/ui-finder-form.py.
import { startPreview } from './finder-dev-server.mjs';
const { env, port } = await startPreview(8766);
env.maps.geocode = t => (/southwick/i.test(t) ? ['3351 Southwick Street, Mississauga, ON, Canada'] : [t]);
const adm = env.post({ action: 'admin_login', password: 'preview-admin-pass' });
const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
const fin = env.post({ action: 'login', finderId: a.finderId, password: 'my-own-password-1' });
// FINDER_SEED_LEADS=1 adds a few leads of different ages and statuses (used by tests/ui-finder-design.py).
if (process.env.FINDER_SEED_LEADS) {
  const g = env.grids['Finds'], h = g[0];
  [[0, 'Pending'], [0, 'In negotiation'], [3, 'Accepted', 'yes'], [4, 'Rejected'], [30, 'Rejected'], [40, 'Pending']].forEach(([days, status, bought], i) => {
    const r = h.map(() => ''), set = (k, v) => { r[h.indexOf(k)] = v; };
    set('Find ID', 'SEED' + i); set('Finder ID', a.finderId); set('Submitted At', new Date(Date.now() - days * 86400000).toISOString()); set('Status', status); set('Purchased', bought || ''); set('Model', 'Sample laptop ' + (i + 1)); set('Asking Price', 300 + i * 40); set('Listing Type', 'Sent'); g.push(r);
  });
}
console.log(JSON.stringify({ port, token: fin.token, name: fin.name || 'Sam', fid: a.finderId, admin: adm.token }));
