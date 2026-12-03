import { TextEncoder } from "util";
import { employeeUploadErrors, employeeUpdateRequests, REQUEST_BUDGET } from "./employeeUploadSize";
global.TextEncoder = TextEncoder;
test("small uploads pass; large combined requests identify the largest company field", () => {
  expect(employeeUploadErrors({ documents: {} })).toEqual({});
  const payload = { previousEmployments: [{ id: "last", documents: { salarySlips: [{ name: "salary.pdf", dataUri: "x".repeat(REQUEST_BUDGET) }] } }] };
  expect(employeeUploadErrors(payload)["last-salarySlips"]).toMatch(/salary.pdf/);
});


test("a 2 MB address proof and other 2 MB files are validated as separate update requests", () => {
  const file = name => ({ name, dataUri: `data:application/pdf;base64,${'A'.repeat(Math.ceil(2 * 1024 * 1024 / 3) * 4)}` });
  const payload = { firstName: "Employee", documents: { addressProof: file("address.pdf"), panCard: file("pan.pdf") } };
  expect(Object.keys(employeeUploadErrors(payload)).length).toBeGreaterThan(0);
  const { errors, profilePayload, documentPayloads } = employeeUpdateRequests(payload);
  expect(errors).toEqual({});
  expect(profilePayload).toEqual({ firstName: "Employee" });
  expect(documentPayloads.map(body => Object.keys(body))).toEqual([["addressProof"], ["panCard"]]);
});

test("oversized individual update requests are still caught before saving", () => {
  const result = employeeUpdateRequests({ documents: { addressProof: { name: "large.pdf", dataUri: 'A'.repeat(REQUEST_BUDGET) } } });
  expect(result.errors.addressProof).toMatch(/large.pdf/);
});
