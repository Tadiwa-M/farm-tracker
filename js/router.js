// Hash routes: '#/sale' -> routes['/sale']. Owner-only routes send workers home.
import { currentProfile, isOwner } from './auth.js';
import { showTabs } from './tabs.js';

export function startRouter(routes, { loginView, ownerOnly }) {
  const render = async () => {
    const path = location.hash.slice(1) || '/';
    showTabs(Boolean(currentProfile()));
    if (!currentProfile()) return loginView();
    if (ownerOnly.has(path) && !isOwner()) return (location.hash = '#/');
    const view = routes[path] ?? routes['/'];
    // A swipe sets the slide direction; anything else fades up.
    document.getElementById('app').dataset.dir = document.body.dataset.dir || 'up';
    delete document.body.dataset.dir;
    window.scrollTo(0, 0);
    await view();
  };
  window.addEventListener('hashchange', render);
  return render;
}
