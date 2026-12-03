import { employeeUploadErrors, employeeUpdateRequests } from './employeeUploadSize';
const file = (name, bytes) => ({ name, dataUri: `data:application/pdf;base64,${'A'.repeat(Math.ceil(bytes / 3) * 4)}` });
test('combined documents above 4 MB pass when every file is within 5 MB', () => {
  const payload = { documents: { addressProof: file('address.pdf', 2 * 1024 * 1024), panCard: file('pan.pdf', 2 * 1024 * 1024) }, qualifications: [{ documents: { marksheet: file('marksheet.pdf', 2 * 1024 * 1024) } }] };
  expect(employeeUploadErrors(payload)).toEqual({});
  expect(employeeUpdateRequests(payload).errors).toEqual({});
});
test('only files above 5 MB are marked, including qualification and company documents', () => {
  const large = file('large.pdf', 5 * 1024 * 1024 + 3);
  expect(Object.keys(employeeUploadErrors({ qualifications: [{ documents: { marksheet: large } }], previousEmployments: [{ id: 'last', documents: { salarySlips: [large] } }] }))).toEqual(['qualification-marksheet-0', 'last-salarySlips']);
});
test('general documents are sent separately from profile updates', () => {
  const result = employeeUpdateRequests({ firstName: 'Employee', documents: { addressProof: file('address.pdf', 2 * 1024 * 1024), panCard: file('pan.pdf', 2 * 1024 * 1024) } });
  expect(result.profilePayload).toEqual({ firstName: 'Employee' });
  expect(result.documentPayloads.map(body => Object.keys(body))).toEqual([['addressProof'], ['panCard']]);
});


test('exactly 5 MB is accepted and one byte over is rejected', () => {
  const atLimit = { name: 'limit.pdf', dataUri: `data:application/pdf;base64,${Buffer.alloc(5 * 1024 * 1024).toString('base64')}` };
  const overLimit = { name: 'over.pdf', dataUri: `data:application/pdf;base64,${Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64')}` };
  expect(employeeUploadErrors({ documents: { addressProof: atLimit } })).toEqual({});
  expect(employeeUploadErrors({ documents: { addressProof: overLimit } }).addressProof).toMatch(/5 MB per-file/);
});
