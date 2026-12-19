// Lint for the game scripts. They are classic <script> files sharing one global scope, so the
// names every file declares at its top level (tools/lint/globals.mjs) are known to all of them.
// (Cloud is the one exception: js/core/cloud.js sets window.Cloud from inside a function.)
// What this catches before the page loads: a name that doesn't exist anywhere (a typo, or a
// function that was removed), and a name declared twice in one file.
import globals from 'globals';
import { allGlobals } from './tools/lint/globals.mjs';

const game = Object.fromEntries([...allGlobals().keys()].map((k) => [k, 'writable']));

export default [
  {
    files: ['js/**/*.js', 'sw.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        ...game,
        firebase: 'readonly',
        Cloud: 'readonly',
      },
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      'no-undef': ['error', { typeof: false }],
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-func-assign': 'error',
      'no-unreachable': 'error',
      'no-const-assign': 'error',
    },
  },
];
