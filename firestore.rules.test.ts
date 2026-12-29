/**
 * Security Rule Verification Suite — SARMENTO IMÓVEIS CRM
 *
 * Documents the 12 adversarial payloads ("Dirty Dozen") specified in security_spec.md.
 * Run against the Firestore emulator when @firebase/rules-unit-testing is installed.
 */

export const DIRTY_DOZEN_SCENARIOS = [
  { id: 1, name: 'Cross-Tenant Lead Read', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-Tenant List Scraping', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Identity Spoofing on Create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified Email Write', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow Field Injection', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'ID Poisoning', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Immortal Timestamp Tampering', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Ownership Hijack on Update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Value Poisoning on Update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Invalid Enum Injection', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned History Write', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket User Profile Read', expected: 'PERMISSION_DENIED' },
] as const;
