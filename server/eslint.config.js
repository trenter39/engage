import js from '@eslint/js';
import globals from 'globals';
import nodePlugin from 'eslint-plugin-n';

export default [
  js.configs.recommended,
  nodePlugin.configs['flat/recommended'],
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module', 
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
      'handle-callback-err': 'error',
      'semi': ['error', 'always'],
      'quotes': ['error', 'single'],
    },
  },
];