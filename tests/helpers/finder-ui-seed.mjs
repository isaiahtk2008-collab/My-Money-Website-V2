// Starts the local finder preview on a mock sheet, makes one finder, prints {"port","token","name","fid","admin"} as the first line, then keeps serving. Used by tests/ui-finder-form.py.
import { startPreview } from './finder-dev-server.mjs';
const { env, port } = await startPreview(8766);
env.maps.geocode = t => (/southwick/i.test(t) ? ['3351 Southwick Street, Mississauga, ON, Canada'] : [t]);
const adm = env.post({ action: 'admin_login', password: 'preview-admin-pass' });
const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
const fin = env.post({ action: 'login', finderId: a.finderId, password: 'my-own-password-1' });
console.log(JSON.stringify({ port, token: fin.token, name: fin.name || 'Sam', fid: a.finderId, admin: adm.token }));
