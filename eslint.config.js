import { vueTsConfigs, withVueTs } from '@vue/eslint-config-typescript'
import { globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import vue from 'eslint-plugin-vue'

export default withVueTs(
  globalIgnores(['dist/**', '.chrome-demo/**']),
  { files: ['**/*.{ts,vue}'] },
  vue.configs['flat/essential'],
  vueTsConfigs.recommended,
  prettier,
)
