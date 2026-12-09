
import { withVibedit } from '@vibedit/next';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const config = {
  outputFileTracingRoot: __dirname,

  ...(process.env.SIYER_STATIC_EXPORT === '1'
    ? { output: 'export' }
    : {}),

  webpack(config, context) {
    if (context.dev) {
      const rule = config.module.rules.find(
        (rule) =>
          Array.isArray(rule.use) &&
          rule.use.some(
            (item) =>
              typeof item === 'object' &&
              item.loader?.includes('babel-loader')
          )
      );

      const babelRule = rule?.use?.find(
        (item) =>
          typeof item === 'object' &&
          item.loader?.includes('babel-loader')
      );

      if (babelRule) {
        babelRule.options.parserOpts = {
          plugins: ['typescript', 'jsx'],
        };
      }
    }

    return config;
  },
};

export default withVibedit(config);
