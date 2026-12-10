/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/tests/**/*.test.ts'],
  // הבדיקות רצות באזור זמן זר בכוונה, כדי לוודא שהחישוב לא תלוי באזור הזמן של המכשיר
  globalSetup: '<rootDir>/src/tests/globalSetup.js',
  // @hebcal/core מגדירה רק תנאי 'import'; Jest מחפש 'require'
  moduleNameMapper: {
    '^temporal-polyfill/global$': '<rootDir>/src/polyfills/temporal-global.js',
    '^@hebcal/core$': '<rootDir>/node_modules/@hebcal/core/dist/esm/index.js',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@hebcal|quick-lru|temporal-polyfill|temporal-utils))',
  ],
};
