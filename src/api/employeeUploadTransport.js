import API from './axios';
const REQUEST_BUDGET = 4 * 1024 * 1024;
const CHUNK_SIZE = 512 * 1024;

// Keep the existing save endpoints and validation, while transporting large
// JSON bodies in small requests that fit the hosting limit.
export async function sendEmployeeRequest(method, url, payload) {
  const text = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(text).length;
  if (bytes <= REQUEST_BUDGET) return API[method](url, payload);
  if (bytes > 50 * 1024 * 1024) throw new Error('Employee documents exceed the 50 MB total upload limit.');
  const chunks = [];
  for (let offset = 0; offset < text.length;) {
    let end = Math.min(offset + CHUNK_SIZE, text.length);
    const last = text.charCodeAt(end - 1);
    if (end < text.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    chunks.push(text.slice(offset, end));
    offset = end;
  }
  const response = await API.post('/hr/employee-upload-sessions', { target: url.replace(/^\/hr/, ''), method, bytes, count: chunks.length });
  const id = response.data.data.id;
  try {
    for (let index = 0; index < chunks.length; index += 1) {
      await API.put(`/hr/employee-upload-sessions/${id}/chunks/${index}`, { chunk: chunks[index] });
    }
    return await API[method](url, { uploadSessionId: id });
  } catch (error) {
    await API.delete(`/hr/employee-upload-sessions/${id}`).catch(() => {});
    throw error;
  }
}
