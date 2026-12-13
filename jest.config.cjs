/** Jest config — pure-logic unit tests (node environment, ts-jest). */
/** @type {import('jest').Config} */
const config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: { module: "CommonJS", esModuleInterop: true, jsx: "react-jsx" } }],
  },
  moduleFileExtensions: ["ts", "tsx", "js", "json"],
};

module.exports = config;
