import { fireEvent, render, screen } from '@testing-library/react';
import PdfDocumentViewer from './PdfDocumentViewer';

jest.mock('./PdfPageCanvas', () => {
  const React = require('react');
  return function MockPdfPageCanvas({ bytes, page, onLoaded }) {
    React.useEffect(() => { onLoaded(bytes.byteLength); }, [bytes, onLoaded]);
    return <div data-testid="rendered-page">{page}</div>;
  };
});

test('a three-page PDF can navigate to every page and stops at the boundaries', () => {
  render(<PdfDocumentViewer bytes={new ArrayBuffer(3)} />);
  const previous = screen.getByRole('button', { name: 'Previous PDF page' });
  const next = screen.getByRole('button', { name: 'Next PDF page' });
  expect(screen.getByRole('status').textContent).toBe('Page 1 of 3');
  expect(previous.disabled).toBe(true);
  fireEvent.click(next);
  expect(screen.getByTestId('rendered-page').textContent).toBe('2');
  fireEvent.click(next);
  expect(screen.getByRole('status').textContent).toBe('Page 3 of 3');
  expect(screen.getByTestId('rendered-page').textContent).toBe('3');
  expect(next.disabled).toBe(true);
  fireEvent.click(previous);
  expect(screen.getByTestId('rendered-page').textContent).toBe('2');
});

test('opening a different PDF resets to the first page', () => {
  const { rerender } = render(<PdfDocumentViewer bytes={new ArrayBuffer(3)} />);
  fireEvent.click(screen.getByRole('button', { name: 'Next PDF page' }));
  rerender(<PdfDocumentViewer bytes={new ArrayBuffer(1)} />);
  expect(screen.getByTestId('rendered-page').textContent).toBe('1');
  expect(screen.getByRole('status').textContent).toBe('Page 1 of 1');
  expect(screen.getByRole('button', { name: 'Next PDF page' }).disabled).toBe(true);
});
