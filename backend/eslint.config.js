export default [
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: "module",
      globals: { node: true },
    },
    rules: {
      "no-unused-vars": "off",
    },
  },
];