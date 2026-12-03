import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import vue from 'eslint-plugin-vue';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['dist/**', 'public/**', 'vendor/**']),
  { files: ['**/*.{js,mjs,cjs,vue}'], extends: [js.configs.recommended] },
  ...vue.configs['flat/recommended'],
  { files: ['**/*.{js,mjs,vue}'], languageOptions: { globals: globals.browser } },
  {
    files: ['**/*.cjs', 'tests/**', 'buildAdminHistory.mjs', 'vite.config.*'],
    languageOptions: { globals: globals.node },
  },
  prettier,
]);
