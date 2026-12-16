// Hash routes: '#/sale' -> routes['/sale']. Owner-only routes send workers home.
import { currentProfile, isOwner } from './auth.js';

export function startRouter(routes, { loginView, ownerOnly }) {
  const render = async () => {
    const path = location.hash.slice(1) || '/';
    if (!currentProfile()) return loginView();
    if (ownerOnly.has(path) && !isOwner()) return (location.hash = '#/');
    const view = routes[path] ?? routes['/'];
    await view();
  };
  window.addEventListener('hashchange', render);
  return render;
}
