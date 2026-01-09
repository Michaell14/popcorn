module.exports = function(api) {
  api.cache(true);
  const isTest = process.env.NODE_ENV === 'test';

  const plugins = [];

  // Only add nativewind in non-test environments
  if (!isTest) {
    plugins.push('nativewind/babel');
  }

  return {
    presets: ['babel-preset-expo'],
    plugins,
  };
};
