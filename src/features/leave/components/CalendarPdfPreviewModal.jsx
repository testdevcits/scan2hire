import CommonModal from "../../../components/ui/Modal/CommonModal";

const CalendarPdfPreviewModal = ({ open, url, error, onClose }) =>
  open ? (
    <CommonModal
      title="Company Calendar PDF"
      onClose={onClose}
      className="h-[90vh] max-w-5xl"
      bodyClassName="flex min-h-0 flex-1 flex-col !p-0"
    >
      {url ? (
        <iframe
          title="Company Calendar PDF"
          src={`${url}#toolbar=1&navpanes=0`}
          className="h-full min-h-0 w-full flex-1"
        />
      ) : (
        <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-gray-500">
          {error || "Loading PDF preview..."}
        </div>
      )}
    </CommonModal>
  ) : null;

export default CalendarPdfPreviewModal;
