import { TextEncoder, TextDecoder } from 'util';
import API from './axios';
import { sendEmployeeRequest } from './employeeUploadTransport';
global.TextEncoder = TextEncoder;
jest.mock('./axios', () => ({ post: jest.fn(), put: jest.fn(), patch: jest.fn(), delete: jest.fn() }));
beforeEach(() => {
  jest.resetAllMocks();
  API.post.mockResolvedValue({ data: { data: { id: 'session' } } });
  API.put.mockResolvedValue({ data: { success: true } });
  API.delete.mockResolvedValue({ data: { success: true } });
  API.patch.mockResolvedValue({ data: { success: true } });
});
test('small requests keep their existing endpoint and body', async () => {
  const body = { personalEmail: 'personal@example.test' };
  await sendEmployeeRequest('put', '/hr/employees/abc', body);
  expect(API.put).toHaveBeenCalledWith('/hr/employees/abc', body);
  expect(API.post).not.toHaveBeenCalled();
});
test.each(['post', 'put', 'patch'])('large %s uploads preserve every byte and finish with only a session reference', async method => {
  const body = { qualifications: [{ documents: { marksheet: { dataUri: 'A'.repeat(6 * 1024 * 1024) } } }], name: 'Employee 😀' };
  const url = method === 'post' ? '/hr/employees' : `/hr/employees/abc${method === 'patch' ? '/documents' : ''}`;
  await sendEmployeeRequest(method, url, body);
  const chunks = API.put.mock.calls.filter(([path]) => path.includes('/chunks/'));
  expect(chunks.length).toBeGreaterThan(1);
  expect(JSON.parse(chunks.map(([, payload]) => payload.chunk).join(''))).toEqual(body);
  chunks.forEach(([, payload]) => expect(new TextEncoder().encode(JSON.stringify(payload)).length).toBeLessThan(4 * 1024 * 1024));
  expect(API[method]).toHaveBeenLastCalledWith(url, { uploadSessionId: 'session' });
});
test('failed chunks never submit a partial employee record', async () => {
  API.put.mockRejectedValueOnce(new Error('connection lost'));
  await expect(sendEmployeeRequest('post', '/hr/employees', { data: 'A'.repeat(5 * 1024 * 1024) })).rejects.toThrow('connection lost');
  expect(API.post).toHaveBeenCalledTimes(1);
});

test('Unicode at a chunk boundary remains intact', async () => {
  const body = { text: 'A'.repeat(512 * 1024 - 10) + '😀' + 'B'.repeat(4 * 1024 * 1024) };
  await sendEmployeeRequest('post', '/hr/employees', body);
  const chunks = API.put.mock.calls.filter(([path]) => path.includes('/chunks/'));
  expect(JSON.parse(chunks.map(([, payload]) => payload.chunk).join(''))).toEqual(body);
  for (const [, payload] of chunks) {
    // Encoding a split surrogate would replace it and change the saved text.
    expect(new TextDecoder().decode(new TextEncoder().encode(payload.chunk))).toBe(payload.chunk);
  }
});

test('cleanup failures preserve the original upload error and allow a fresh retry', async () => {
  API.put.mockRejectedValueOnce(new Error('original upload error'));
  API.delete.mockRejectedValueOnce(new Error('cleanup unavailable'));
  await expect(sendEmployeeRequest('post', '/hr/employees', { data: 'A'.repeat(5 * 1024 * 1024) })).rejects.toThrow('original upload error');
  expect(API.delete).toHaveBeenCalledWith('/hr/employee-upload-sessions/session');
});
