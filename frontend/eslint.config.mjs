import { FlatCompat } from "@eslint/eslintrc";
import js from "@eslint/js";
import importPlugin from "eslint-plugin-import";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all
});

export default [
  {
    ignores: ["node_modules/", "dist/", "build/", "*.config.js"]
  },
  ...compat.extends("expo"),
  ...compat.extends("prettier"),
  {
    plugins: {
      import: importPlugin,
      "simple-import-sort": simpleImportSort
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    settings: {
      "import/ignore": [
        // aus eslint-config-expo übernommen (Arrays werden hier ersetzt, nicht zusammengeführt)
        "node_modules[\\\\/]+@?react-native",
        // SDK 58: Build-Ausgabe hat "*/ export …" in einer Zeile, eslint-plugin-import hält die Datei deshalb
        // für kein ES-Modul und meldet fälschlich fehlende Exporte (import/namespace)
        "node_modules[\\\\/]+expo-splash-screen[\\\\/]"
      ],
      "import/resolver": {
        node: {
          extensions: [".js", ".jsx", ".ts", ".tsx", ".json"]
        },
        typescript: {
          project: "./jsconfig.json"
        }
      }
    },

    rules: {
      "linebreak-style": ["error", "unix"],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["./ui/*", "../components/ui/*", "../../components/ui/*"],
              message: "Use '@/components/ui/...' instead of relative import."
            }
          ]
        }
      ],
      "no-unused-vars": [
        "warn",
        {
          vars: "all",
          args: "after-used",
          ignoreRestSiblings: true
        }
      ],
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^react", "^react-native"],
            ["^@?\\w"],
            ["^@/"],
            ["^\\./", "^\\.\\./"],
            ["^.+\\.s?css$", "^.+\\.(png|jpg|jpeg|gif|svg)$"]
          ]
        }
      ],
      "simple-import-sort/exports": "error",
      // Neu mit eslint-plugin-react-hooks 7 (eslint-config-expo 56): vorübergehend aus, damit das SDK-Upgrade
      // das Verhalten nicht ändert. Umbau und Wiedereinschalten: Trello 281 (https://trello.com/c/ovfgrqaC)
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off"
    }
  },
  {
    files: ["**/*.test.js", "**/*.test.jsx", "**/*.spec.js", "**/*.spec.jsx"],
    languageOptions: {
      globals: {
        ...globals.jest
      }
    }
  }
];
