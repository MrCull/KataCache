// @ts-check
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'apps/web/public/content/**', '**/public/dotnet/**', 'src/dotnet/**/bin/**', 'src/dotnet/**/obj/**', 'test-results/**', 'playwright-report/**', '.claude/**', 'docs/design/**', 'tmp/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'] } },
  },
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node }, ecmaVersion: 2023, sourceType: 'module' },
    rules: {
      // Formatting is not lint's job here.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/html-indent': 'off',
      'vue/html-closing-bracket-newline': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      // Learner-facing copy and messages must never be built with innerHTML.
      'no-restricted-properties': ['error', { property: 'innerHTML', message: 'Use textContent or a sanitised renderer.' }, { property: 'outerHTML', message: 'Use textContent.' }],
    },
  },
  {
    // "Any function" is (...args: any[]) => …: with unknown[], most functions don't match.
    files: ['challenges/javascript/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  {
    // The runner defines these helper classes for every learner and reference solution.
    files: ['challenges/**/*.js'],
    languageOptions: { globals: { ListNode: 'readonly', TreeNode: 'readonly' } },
  },
)
