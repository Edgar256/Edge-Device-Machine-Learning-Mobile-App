module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '\\.tflite$': '<rootDir>/src/ml/__mocks__/tfliteMock.js',
  },
};
