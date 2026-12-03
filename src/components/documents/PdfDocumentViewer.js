import { useState } from 'react';
import PdfPageCanvas from './PdfPageCanvas';

export default function PdfDocumentViewer({ bytes }) {
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [source, setSource] = useState(bytes);
  if (source !== bytes) {
    setSource(bytes);
    setPage(1);
    setPageCount(0);
  }

  return <div className="w-full">
    <nav aria-label="PDF pages" className="sticky top-0 z-20 flex items-center justify-center gap-4 border-b bg-white p-3 text-sm">
      <button type="button" aria-label="Previous PDF page" disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button>
      <span role="status">Page {page} of {pageCount || '…'}</span>
      <button type="button" aria-label="Next PDF page" disabled={!pageCount || page >= pageCount} onClick={() => setPage(current => current + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button>
    </nav>
    <PdfPageCanvas bytes={bytes} page={page} onLoaded={setPageCount} />
  </div>;
}
