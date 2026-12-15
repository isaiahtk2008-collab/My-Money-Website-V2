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
// FINDER_SEED_TAKEN=<link>: a second finder (Alex) already sent that link, so it is a real duplicate for Sam.
if (process.env.FINDER_SEED_TAKEN) {
  const b2 = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Alex' });
  env.post({ action: 'activate', finderId: b2.finderId, inviteCode: b2.inviteCode, password: 'alex-password-1', consent: true, consentNote: 'ok' });
  const f2 = env.post({ action: 'login', finderId: b2.finderId, password: 'alex-password-1' });
  env.post({ action: 'submit', token: f2.token, url: process.env.FINDER_SEED_TAKEN, listingType: 'sent', dealbreakersConfirmed: true, noPrice: true });
}
// FINDER_SEED_SCHOOL=1 adds the standard school rule (weekdays 08:00 to 15:30, lunch free) so the times screen has unavailable stretches.
if (process.env.FINDER_SEED_SCHOOL) env.grids['Finder Availability'].push(['r1', 'weekly', '1,2,3,4,5', '', '08:00', '15:30', '11:00-12:00', 'School', 'yes', '', 'r1']);
// FINDER_SEED_MONEY=1: an Expenses tab with headers, two negotiations and one bought device owed (used by tests/ui-finder-expenses.py).
if (process.env.FINDER_SEED_MONEY) {
  const x = env.sentinel['Expenses'];
  x.length = 0; x.push(['Timestamp', 'Item Purchased', 'Category', 'Establishment', 'Date of Purchase  ', 'Amount  ', '  Payment Method  ', 'Notes', 'Personal or Business Expense?', 'Row ID']);
  for (let i = 0; i < 3; i++) {
    const r = env.post({ action: 'submit', token: fin.token, url: 'https://www.kijiji.ca/v-phone/x/300000' + i, listingType: 'sent', noPrice: true, dealbreakersConfirmed: true, sendId: 'm' + i });
    env.post({ action: 'admin_set_status', token: adm.token, findId: r.findId, status: i === 2 ? 'Accepted' : 'In negotiation' });
    if (i === 2) env.post({ action: 'admin_mark_purchased', token: adm.token, findId: r.findId });
  }
}
console.log(JSON.stringify({ port, token: fin.token, name: fin.name || 'Sam', fid: a.finderId, admin: adm.token }));
