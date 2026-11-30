import { FiInfo } from "react-icons/fi";
import CommonModal from "../../../components/ui/Modal/CommonModal";

const CalendarDetailModal = ({ item, onClose }) => {
  if (!item) return null;
  const formatType = (type = "") => type.replace(/_/g, " ");
  const day =
    item.day ||
    new Date(`${item.dateKey}T00:00:00`).toLocaleDateString("en-US", { weekday: "long" });

  return (
    <CommonModal
      title={item.title || "Calendar Detail"}
      subtitle={formatType(item.type)}
      onClose={onClose}
      className="max-w-lg"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-[#f7e6e0] p-3.5 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">Date</p>
            <p className="mt-1 font-semibold text-gray-900 dark:text-gray-100">{item.dateKey}</p>
          </div>
          <div className="rounded-xl border border-[#f7e6e0] p-3.5 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">Day</p>
            <p className="mt-1 font-semibold text-gray-900 dark:text-gray-100">{day}</p>
          </div>
          <div className="rounded-xl border border-[#f7e6e0] p-3.5 dark:border-gray-800 sm:col-span-2">
            <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <FiInfo aria-hidden="true" /> Type
            </p>
            <p className="mt-1 font-semibold capitalize text-gray-900 dark:text-gray-100">
              {formatType(item.type)}
            </p>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Description</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">
            {item.description || "No description added."}
          </p>
        </div>
      </div>
    </CommonModal>
  );
};

export default CalendarDetailModal;
