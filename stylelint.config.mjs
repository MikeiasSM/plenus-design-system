export default {
  ignoreFiles: ['dist/**', 'dist-showcase/**', 'coverage/**', 'node_modules/**'],
  rules: {
    'no-duplicate-selectors': true,
    'declaration-block-no-duplicate-properties': [true, { ignore: ['consecutive-duplicates-with-different-syntaxes'] }],
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
  },
};
