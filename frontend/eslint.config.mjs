import { FlatCompat } from '@eslint/eslintrc'
import js from '@eslint/js'
import importPlugin from 'eslint-plugin-import'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import globals from 'globals'

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
})

export default [
  {
    ignores: [
      "node_modules/",
      "dist/",
      "build/",
      "*.config.js",
    ],
  },
  ...compat.extends('expo'),
  ...compat.extends('prettier'),
  {
    plugins: {
      import: importPlugin,
      'simple-import-sort': simpleImportSort
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    settings: {
      'import/resolver': {
        node: {
          extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
        },
        typescript: {
          project: './jsconfig.json',
        },
      },
      // Build-Dateien setzen `export` hinter Kommentare in dieselbe Zeile; eslint-plugin-import erkennt sie
      // deshalb nicht als ES-Modul und meldet fälschlich fehlende Exporte (import/namespace)
      'import/ignore': ['node_modules[\\/]+@?react-native', 'node_modules/expo-splash-screen/'],
    },

    rules: {
      'linebreak-style': ['error', 'unix'],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['./ui/*', '../components/ui/*', '../../components/ui/*'],
              message: "Use '@/components/ui/...' instead of relative import.",
            },
          ],
        },
      ],
      'no-unused-vars': ['warn', {
        vars: 'all',
        args: 'after-used',
        ignoreRestSiblings: true,
      }],
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            ['^react', '^react-native'],
            ['^@?\\w'],
            ['^@/'],
            ['^\\./', '^\\.\\./'],
            ['^.+\\.s?css$', '^.+\\.(png|jpg|jpeg|gif|svg)$']
          ]
        }
      ],
      'simple-import-sort/exports': 'error',
      // Neu mit eslint-config-expo 58 (React-Compiler-Regeln): bestehender Code verstößt dagegen,
      // vorerst nur Warnungen statt Fehler
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
  {
    files: ['**/*.test.js', '**/*.test.jsx', '**/*.spec.js', '**/*.spec.jsx'],
    languageOptions: {
      globals: {
        ...globals.jest,
      },
    },
  },
]
