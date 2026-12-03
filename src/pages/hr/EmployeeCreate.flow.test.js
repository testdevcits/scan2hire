import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import EmployeeCreate from './EmployeeCreate';
import { TextDecoder, TextEncoder } from 'util';
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;
global.crypto = { randomUUID: require("crypto").randomUUID };
import { AuthContext } from '../../contexts/AuthContext';
import { employeeDraft } from '../../utils/employeeDraft';

let mockEmployeeId;
const mockNavigate = jest.fn();
const mockHrApi = {
  getEmployee: jest.fn(), getEmployees: jest.fn(), getEmployeeEditOptions: jest.fn(), getDefaultEmployeePasswordStatus: jest.fn(),
  previewEmployeeDocument: jest.fn(), updateEmployee: jest.fn(), updateEmployeeDocuments: jest.fn(),
};
const mockToast = { error: jest.fn(), success: jest.fn(), warning: jest.fn() };
jest.mock('react-router-dom', () => ({ useParams: () => ({ employeeId: mockEmployeeId }), useNavigate: () => mockNavigate, Navigate: () => null }), { virtual: true });
jest.mock('../../contexts/AuthContext', () => ({ AuthContext: require('react').createContext(null) }));
jest.mock('../../contexts/ApiContext', () => ({ useApi: () => ({ hrApi: mockHrApi, authApi: {} }) }));
jest.mock('../../contexts/ToastContext', () => ({ useToast: () => mockToast }));
jest.mock('../../contexts/Hr/EmployeeContext', () => ({ useEmployee: () => ({ createEmployee: jest.fn(), invalidateEmployeesCache: jest.fn() }) }));
jest.mock('../../utils/employeeDraft', () => ({ employeeDraft: jest.fn() }));
jest.mock('../../components/documents/PdfDocumentViewer', () => ({ bytes }) => <div data-testid="pdf-content">{Array.from(new Uint8Array(bytes)).join(',')}</div>);

const savedFile = key => ({ name: `${key}.pdf`, url: `https://res.cloudinary.com/test/raw/upload/${key}.pdf`, format: 'pdf', resource_type: 'raw', public_id: key });
const savedEmployee = () => ({ firstName: 'Sagar', middleName: 'Kumar', lastName: 'Rathore', email: 'sagar@example.com', mobile: '9876543210', department: 'Engineering', designation: 'Developer', dateOfJoining: '2025-01-01', employeeType: 'Permanent', salary: 30000, experienceType: 'Fresher', documents: { aadhaarCard: savedFile('aadhaar'), panCard: savedFile('pan'), bloodGroupProof: savedFile('blood') } });
const showForm = () => render(<AuthContext.Provider value={{ user: { _id: 'admin', role: 'superadmin' } }}><EmployeeCreate /></AuthContext.Provider>);
const field = name => document.querySelector(`input[name="${name}"]`);
const step = name => fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
beforeEach(() => {
  jest.clearAllMocks();
  mockEmployeeId = 'employee-1';
  employeeDraft.mockResolvedValue(undefined);
  mockHrApi.getEmployees.mockResolvedValue({ data: { data: [] } });
  mockHrApi.getEmployee.mockResolvedValue({ data: { data: savedEmployee() } });
  mockHrApi.getEmployeeEditOptions.mockResolvedValue({ data: { data: { departments: [{ name: 'Engineering' }], masterOptions: { totalExperience: [{ name: '2' }] }, reportingManagers: [] } } });
  mockHrApi.getDefaultEmployeePasswordStatus.mockResolvedValue({ data: { configured: true } });
});

test.each(['add', 'edit'])('%s retains basic and employment inputs through repeated Next/Previous navigation', async mode => {
  if (mode === 'add') mockEmployeeId = undefined;
  showForm();
  await waitFor(() => expect(field('firstName')).not.toBeNull());
  fireEvent.change(field('firstName'), { target: { value: 'Updated' } });
  fireEvent.change(field('lastName'), { target: { value: 'Employee' } });
  fireEvent.change(field('mobile'), { target: { value: '9876543210' } });
  step('Employment');
  fireEvent.change(field('salary'), { target: { value: '42000' } });
  step('Basic details');
  expect(field('firstName').value).toBe('Updated');
  expect(field('lastName').value).toBe('Employee');
  step('Employment');
  expect(field('salary').value).toBe('42000');
  step('Bank details');
  fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
  expect(field('salary').value).toBe('42000');
  fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
  expect(field('firstName').value).toBe('Updated');
  expect(field('lastName').value).toBe('Employee');
});

test('each saved document preview requests its own URL', async () => {
  mockHrApi.previewEmployeeDocument.mockImplementation(async url => ({ data: { arrayBuffer: async () => new Uint8Array([url.includes('aadhaar') ? 1 : 2]).buffer }, headers: { 'content-type': 'application/pdf' } }));
  showForm();
  await waitFor(() => expect(field('firstName')).not.toBeNull());
  const buttons = screen.getAllByRole('button', { name: 'Preview' });
  fireEvent.click(buttons[0]);
  await waitFor(() => expect(screen.getByTestId('pdf-content').textContent).toBe('1'));
  fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
  fireEvent.click(buttons[1]);
  await waitFor(() => expect(screen.getByTestId('pdf-content').textContent).toBe('2'));
  expect(mockHrApi.previewEmployeeDocument.mock.calls.map(call => call[0])).toEqual([savedFile('aadhaar').url, savedFile('pan').url]);
});


test('a slower earlier preview cannot replace the most recently selected document', async () => {
  const pending = [];
  mockHrApi.previewEmployeeDocument.mockImplementation(url => new Promise(resolve => pending.push({ url, resolve })));
  showForm();
  await waitFor(() => expect(field('firstName')).not.toBeNull());
  const buttons = screen.getAllByRole('button', { name: 'Preview' });
  fireEvent.click(buttons[0]);
  fireEvent.click(buttons[1]);
  const response = value => ({ data: { arrayBuffer: async () => new Uint8Array([value]).buffer }, headers: { 'content-type': 'application/pdf' } });
  await act(async () => { pending[1].resolve(response(2)); });
  expect(screen.getByTestId('pdf-content').textContent).toBe('2');
  await act(async () => { pending[0].resolve(response(1)); });
  expect(screen.getByTestId('pdf-content').textContent).toBe('2');
});


test('distinct uploaded files keep their field mapping after visiting other steps', async () => {
  global.fetch = jest.fn(async url => ({ blob: async () => ({ arrayBuffer: async () => Uint8Array.from(atob(url.split(',')[1]), char => char.charCodeAt(0)).buffer }) }));
  showForm();
  await waitFor(() => expect(field('firstName')).not.toBeNull());
  fireEvent.change(document.querySelector('input[name="panCard"]'), { target: { files: [new File(['pan-content'], 'new-pan.pdf', { type: 'application/pdf' })] } });
  fireEvent.change(document.querySelector('input[name="bloodGroupProof"]'), { target: { files: [new File(['blood-content'], 'new-blood.pdf', { type: 'application/pdf' })] } });
  await waitFor(() => expect(screen.getAllByText('new-pan.pdf').length).toBeGreaterThan(0));
  await waitFor(() => expect(screen.getAllByText('new-blood.pdf').length).toBeGreaterThan(0));
  step('Employment');
  step('Basic details');
  const buttons = screen.getAllByRole('button', { name: 'Preview' });
  fireEvent.click(buttons[1]);
  await waitFor(() => expect(screen.getByTestId('pdf-content').textContent).toBe(Array.from(new TextEncoder().encode('pan-content')).join(',')));
  fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
  fireEvent.click(buttons[2]);
  await waitFor(() => expect(screen.getByTestId('pdf-content').textContent).toBe(Array.from(new TextEncoder().encode('blood-content')).join(',')));
});


test.each(['add', 'edit'])('%s preserves Personal Email and selected Experience when returning to steps 1 and 2', async mode => {
  if (mode === 'add') mockEmployeeId = undefined;
  showForm();
  await waitFor(() => expect(field('personalEmail')).not.toBeNull());
  fireEvent.change(field('personalEmail'), { target: { value: 'personal@example.com' } });
  fireEvent.change(field('firstName'), { target: { value: 'Test' } });
  fireEvent.change(field('lastName'), { target: { value: 'Employee' } });
  fireEvent.change(field('mobile'), { target: { value: '9876543210' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByRole('button', { name: 'Experience' });
  fireEvent.click(screen.getByRole('button', { name: 'Experience' }));
  fireEvent.click(screen.getByRole('option', { name: 'Experienced' }));
  fireEvent.click(screen.getByRole('button', { name: 'Total Experience (Years)' }));
  fireEvent.click(screen.getByRole('option', { name: '2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
  expect(field('personalEmail').value).toBe('personal@example.com');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByRole('button', { name: 'Experience' });
  expect(screen.getByRole('button', { name: 'Experience' }).textContent).toBe('Experienced');
  expect(screen.getByRole('button', { name: 'Total Experience (Years)' }).textContent).toBe('2');
  step('Review');
  expect(screen.getByText('personal@example.com')).toBeTruthy();
});


test('saving a 2 MB address proof alongside a 2 MB PAN sends separate upload requests', async () => {
  const address = { street: '1 Main Street', city: 'Indore', state: 'Madhya Pradesh', country: 'India', pincode: '452001' };
  mockHrApi.getEmployee.mockResolvedValue({ data: { data: { ...savedEmployee(), permanentAddress: address, alternateAddress: address } } });
  mockHrApi.updateEmployee.mockResolvedValue({ data: {} });
  mockHrApi.updateEmployeeDocuments.mockResolvedValue({ data: {} });
  showForm();
  await waitFor(() => expect(field('firstName')).not.toBeNull());
  const bytes = new Uint8Array(2 * 1024 * 1024);
  fireEvent.change(document.querySelector('input[name="panCard"]'), { target: { files: [new File([bytes], 'pan-2mb.pdf', { type: 'application/pdf' })] } });
  await waitFor(() => expect(screen.getAllByText('pan-2mb.pdf').length).toBeGreaterThan(0));
  step('Addresses');
  fireEvent.change(document.querySelector('input[name="addressProof"]'), { target: { files: [new File([bytes], 'address-2mb.pdf', { type: 'application/pdf' })] } });
  await waitFor(() => expect(screen.getAllByText('address-2mb.pdf').length).toBeGreaterThan(0));
  step('Review');
  fireEvent.click(screen.getByRole('button', { name: 'Update Employee' }));
  await waitFor(() => {
    expect(mockToast.error.mock.calls).toEqual([]);
    expect(mockHrApi.updateEmployeeDocuments).toHaveBeenCalledTimes(2);
  });
  expect(mockHrApi.updateEmployee.mock.calls[0][1].documents).toBeUndefined();
  expect(mockHrApi.updateEmployeeDocuments.mock.calls.map(call => Object.keys(call[1]))).toEqual([['panCard'], ['addressProof']]);
  expect(mockNavigate).toHaveBeenCalled();
  expect(employeeDraft).toHaveBeenCalledWith('delete', 'admin:edit:employee-1');
});

test('refresh restores unsaved Personal Email, Experience and step only for the same employee', async () => {
  const drafts = new Map();
  employeeDraft.mockImplementation(async (action, key, value) => {
    if (action === 'put') drafts.set(key, JSON.parse(JSON.stringify(value)));
    if (action === 'delete') drafts.delete(key);
    return drafts.get(key);
  });
  let view = showForm();
  await waitFor(() => expect(field('personalEmail')).not.toBeNull());
  fireEvent.change(field('personalEmail'), { target: { value: 'unsaved@example.com' } });
  step('Employment');
  fireEvent.click(screen.getByRole('button', { name: 'Experience' }));
  fireEvent.click(screen.getByRole('option', { name: 'Experienced' }));
  fireEvent.click(screen.getByRole('button', { name: 'Total Experience (Years)' }));
  fireEvent.click(screen.getByRole('option', { name: '2' }));
  await waitFor(() => expect(drafts.get('admin:edit:employee-1')?.form.totalExperienceYears).toBe('2'));
  expect(drafts.get('admin:edit:employee-1').form.email).toBeUndefined();
  expect(drafts.get('admin:edit:employee-1').form.password).toBeUndefined();
  view.unmount();
  view = showForm();
  await screen.findByRole('button', { name: 'Experience' });
  expect(screen.getByRole('button', { name: 'Experience' }).textContent).toBe('Experienced');
  expect(screen.getByRole('button', { name: 'Total Experience (Years)' }).textContent).toBe('2');
  step('Basic details');
  expect(field('personalEmail').value).toBe('unsaved@example.com');
  view.unmount();
  mockEmployeeId = 'employee-2';
  showForm();
  await waitFor(() => expect(field('personalEmail')).not.toBeNull());
  expect(field('personalEmail').value).toBe('');
});


test('saved document removal can be undone and is sent only when Update Employee is clicked', async () => {
  const address = { street: '1 Main Street', city: 'Indore', state: 'Madhya Pradesh', country: 'India', pincode: '452001' };
  mockHrApi.getEmployee.mockResolvedValue({ data: { data: { ...savedEmployee(), permanentAddress: address, alternateAddress: address } } });
  mockHrApi.updateEmployee.mockResolvedValue({ data: {} });
  mockHrApi.updateEmployeeDocuments.mockResolvedValue({ data: {} });
  showForm();
  const remove = await screen.findByRole('button', { name: 'Remove Aadhaar Card' });
  fireEvent.click(remove);
  expect(screen.queryByRole('button', { name: 'Remove Aadhaar Card' })).toBeNull();
  expect(mockHrApi.updateEmployeeDocuments).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(screen.getByRole('button', { name: 'Remove Aadhaar Card' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Remove Aadhaar Card' }));
  step('Review');
  fireEvent.click(screen.getByRole('button', { name: 'Update Employee' }));
  await waitFor(() => expect(mockHrApi.updateEmployeeDocuments).toHaveBeenCalledWith('employee-1', { removeDocuments: ['aadhaarCard'] }));
  expect(mockHrApi.updateEmployee.mock.calls[0][1].removedDocuments).toBeUndefined();
});

test('a pending replacement cannot bring back a removed document', async () => {
  const readers = [];
  const readerMock = jest.spyOn(window, 'FileReader').mockImplementation(() => {
    const reader = { readAsDataURL: jest.fn(), result: 'data:application/pdf;base64,YQ==' };
    readers.push(reader);
    return reader;
  });
  try {
    showForm();
    await screen.findByRole('button', { name: 'Remove PAN Card' });
    fireEvent.change(document.querySelector('input[name="panCard"]'), { target: { files: [new File(['replacement'], 'replacement.pdf', { type: 'application/pdf' })] } });
    await waitFor(() => expect(readers).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Remove PAN Card' }));
    await act(async () => { readers[0].onload(); });
    expect(screen.queryByRole('button', { name: 'Remove PAN Card' })).toBeNull();
    expect(screen.queryByText('replacement.pdf')).toBeNull();
  } finally { readerMock.mockRestore(); }
});
