module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testTimeout: 30000,
  clearMocks: true,
  verbose: true,
  coveragePathIgnorePatterns: ['/node_modules/', '/tests/', '/src/seeds/']
};
