import { h, mount, field, form, icon } from '../dom.js';
import { signIn } from '../auth.js';

export function loginView(onSignedIn) {
  mount(
    h('section', { class: 'login' },
      h('span', { class: 'badge green' }, icon('leaf')),
      h('h1', {}, 'Welcome back'),
      h('p', { class: 'hint' }, 'Sign in to record sales, costs and birds.')),
    form([
      field('Name or email', 'name', { required: true, autocomplete: 'username', autocapitalize: 'none' }),
      field('PIN', 'pin', { type: 'password', inputmode: 'numeric', required: true, minlength: 6, autocomplete: 'current-password' }),
    ], {
      submitLabel: 'Sign in',
      successText: 'Signed in.',
      onSubmit: async ({ name, pin }) => { await signIn(name, pin); await onSignedIn(); },
    }),
  );
}
