import { loadProfile, signOut } from './auth.js';
import { startRouter } from './router.js';
import { enableSwipe } from './tabs.js';
import { message, mount, icon } from './dom.js';
import { loginView } from './views/login.js';
import { homeView } from './views/home.js';
import { saleView } from './views/sale.js';
import { costView } from './views/cost.js';
import { deathsView } from './views/deaths.js';
import { dashboardView } from './views/dashboard.js';
import { batchesView } from './views/batches.js';
import { payView } from './views/pay.js';
import { entriesView } from './views/entries.js';

const routes = {
  '/': homeView,
  '/sale': saleView,
  '/cost': costView,
  '/deaths': deathsView,
  '/dashboard': dashboardView,
  '/batches': batchesView,
  '/pay': payView,
  '/entries': entriesView,
};
const ownerOnly = new Set(['/dashboard', '/batches', '/pay', '/entries']);

document.getElementById('mark').append(icon('leaf'));

const signOutButton = document.getElementById('signout');
let render;

async function refresh() {
  const profile = await loadProfile();
  signOutButton.hidden = !profile;
  await render();
}

signOutButton.addEventListener('click', async () => {
  await signOut();
  location.hash = '#/';
  await refresh();
});

enableSwipe(document.getElementById('app'));
render = startRouter(routes, { loginView: () => loginView(refresh), ownerOnly });
refresh().catch((err) => mount(message(`Could not start: ${err.message}`, 'err')));
