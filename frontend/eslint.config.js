import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    // Dados da API só por src/api: as telas usam os hooks de *Queries.ts, nunca o cliente HTTP ou o cache direto.
    // O AuthContext é a exceção: ele é quem abre e encerra a sessão.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/api/**', 'src/context/AuthContext.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-query',
              importNames: ['useQuery', 'useQueries', 'useInfiniteQuery', 'useMutation', 'useQueryClient'],
              message: 'Crie (ou use) um hook em src/api/*Queries.ts.',
            },
          ],
          patterns: [
            {
              group: ['**/api/client'],
              importNames: ['api'],
              message: 'Chamadas à API ficam em src/api/*Queries.ts.',
            },
            {
              group: ['**/api/queryClient'],
              importNames: ['queryKeys'],
              message: 'As chaves do cache só são usadas dentro de src/api.',
            },
          ],
        },
      ],
    },
  },
])
