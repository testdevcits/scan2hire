import { FiList } from "react-icons/fi";
import { SectionCard } from "../../../components/ui/ReusableCards";
import EmptyState from "../../../components/ui/EmptyState";
import CalendarSkeleton from "./CalendarSkeleton";

const getTypeClass = (type) =>
  type === "holiday"
    ? "bg-red-100 text-red-700"
    : type === "optional_leave"
      ? "bg-yellow-100 text-yellow-700"
      : type === "working_saturday"
        ? "bg-green-100 text-green-700"
        : "bg-blue-100 text-blue-700";

const OfficialCalendarList = ({ monthLabel, items, loading, onSelect }) => (
  <SectionCard
    title={`Official Calendar List - ${monthLabel}`}
    subtitle="Holidays, optional leaves, and working Saturdays for the current month."
    action={<FiList className="text-[#f84525]" aria-hidden="true" />}
    className="flex min-h-0 flex-col overflow-hidden"
    contentClassName="!min-h-0 !flex-1 !overflow-y-auto !p-0 !divide-y !divide-[#f7e6e0] dark:!divide-gray-800"
  >
    {loading ? (
      <CalendarSkeleton list />
    ) : items.length === 0 ? (
      <EmptyState text={`No available calendar for ${monthLabel}.`} />
    ) : (
      items.map((item) => (
        <button
          type="button"
          key={item._id || item.dateKey}
          onClick={() => onSelect(item)}
          className="w-full min-w-0 px-4 py-3.5 text-left transition-colors hover:bg-[#fff8f6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#f84525] dark:hover:bg-gray-800/60 sm:px-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"> 
              <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                {item.title}
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{item.dateKey}</p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-xs capitalize ${getTypeClass(item.type)}`}
            >
              {item.type.replace("_", " ")}
            </span>
          </div>
          <p className="mt-2 break-words text-sm text-gray-700 dark:text-gray-300">
            {item.description || "No description"}
          </p>
        </button>
      ))
    )}
  </SectionCard>
);

export default OfficialCalendarList;
