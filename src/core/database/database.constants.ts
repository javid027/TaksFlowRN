// Re-exported separately so pure modules (export, tests) can read the schema
// version without importing the native database module.
export { SCHEMA_VERSION } from './migrations';
