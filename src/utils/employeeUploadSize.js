// Keep encoded JSON below the hosted API request budget, including base64 overhead.
export const REQUEST_BUDGET = 4 * 1024 * 1024;
export function employeeUploadErrors(payload) {
  const files = [];
  const add = (name, file) => { if (file?.dataUri) files.push({ name, dataUri: file.dataUri, file: file.name || name }); };
  add("employee-photo", payload.photo);
  Object.entries(payload.documents || {}).forEach(([key, file]) => add(key, file));
  (payload.qualifications || []).forEach((item, index) => add(`qualification-marksheet-${index}`, item.documents?.marksheet));
  (payload.previousEmployments || []).forEach((item) => Object.entries(item.documents || {}).forEach(([key, value]) => (Array.isArray(value) ? value : [value]).forEach((file) => add(`${item.id}-${key}`, file))));
  const errors = {};
  for (const file of files) {
    const base64 = file.dataUri.split(',')[1] || '';
    const bytes = Math.floor(base64.length * 3 / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
    if (bytes > 5 * 1024 * 1024) errors[file.name] = `${file.file}: exceeds the 5 MB per-file limit.`;
  }
  return errors;
}


// The update API already has separate profile and document endpoints. Check
// their actual request bodies rather than adding every file into one budget.
export function employeeUpdateRequests(payload) {
  const { password, photo, documents = {}, removedDocuments = [], ...profilePayload } = payload;
  const documentPayloads = Object.entries({ ...documents, ...(photo ? { photo } : {}) })
    .filter(([, file]) => file?.dataUri)
    .map(([key, file]) => ({ [key]: file }));
  if (removedDocuments.length) documentPayloads.push({ removeDocuments: removedDocuments });
  const errors = employeeUploadErrors(profilePayload);
  for (const body of documentPayloads) {
    Object.assign(errors, employeeUploadErrors({ documents: body }));
  }
  return { profilePayload, documentPayloads, errors };
}
