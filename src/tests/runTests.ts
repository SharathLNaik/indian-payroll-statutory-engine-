import { runAllTDSTests } from './tdsEngine.test';
import { runBackendServiceTests } from './tdsBackendService.test';

console.log('===============================================================');
console.log('RUNNING SECTION 192 AUTOMATED MONTHLY TDS ENGINE UNIT TESTS');
console.log('===============================================================');

const summary1 = runAllTDSTests();

summary1.results.forEach((r, idx) => {
  const icon = r.passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon} [Test ${idx + 1}]: ${r.name}`);
  console.log(`   Details: ${r.details}`);
  if (!r.passed) {
    console.log(`   Expected:`, JSON.stringify(r.expected));
    console.log(`   Actual:`, JSON.stringify(r.actual));
  }
});

console.log('===============================================================');
console.log('RUNNING TDS BACKEND SERVICE MODULE UNIT TESTS (/src/utils/tdsBackendService.ts)');
console.log('===============================================================');

const summary2 = runBackendServiceTests();

summary2.results.forEach((r, idx) => {
  const icon = r.passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon} [Backend Test ${idx + 1}]: ${r.name}`);
  console.log(`   Details: ${r.details}`);
  if (!r.passed) {
    console.log(`   Expected:`, JSON.stringify(r.expected));
    console.log(`   Actual:`, JSON.stringify(r.actual));
  }
});

const total = summary1.total + summary2.total;
const passed = summary1.passed + summary2.passed;
const failed = summary1.failed + summary2.failed;

console.log('---------------------------------------------------------------');
console.log(`TOTAL: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===============================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('ALL SECTION 192 & BACKEND SERVICE TESTS PASSED SUCCESSFULLY! 🎯');
}
