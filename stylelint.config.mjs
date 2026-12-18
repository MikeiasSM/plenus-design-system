export default {
  ignoreFiles: ['dist/**', 'dist-showcase/**', 'coverage/**', 'node_modules/**'],
  rules: {
    'no-duplicate-selectors': true,
    'declaration-block-no-duplicate-properties': true,
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
  },
};
