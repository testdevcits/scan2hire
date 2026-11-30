import { SectionCard } from "../../../components/ui/ReusableCards";
import EmptyState from "../../../components/ui/EmptyState";
import CalendarSkeleton from "./CalendarSkeleton";

const CalendarYearOverview = ({
  year,
  monthIndex,
  yearOverview,
  loading,
  hasYearCalendarData,
  onSelectMonth,
}) => (
  <SectionCard
    title={`Year Overview ${year}`}
    subtitle="Company holidays and optional leaves at a glance."
    className="min-w-0 overflow-visible"
    contentClassName="!p-3 sm:!p-4"
  >
    <div className="mb-3 flex flex-wrap gap-2 text-[10px]">
      <span className="rounded border border-red-200 bg-red-50 px-2 py-1 text-red-700">
        Holiday
      </span>
      <span className="rounded border border-green-200 bg-green-50 px-2 py-1 text-green-700">
        Working Sat
      </span>
      <span className="rounded border border-yellow-200 bg-yellow-50 px-2 py-1 text-yellow-700">
        Optional
      </span>
    </div>
    {loading ? (
      <CalendarSkeleton />
    ) : !hasYearCalendarData ? (
      <EmptyState text={`No available calendar for ${year}.`} />
    ) : (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 12 }, (_, index) => {
          const key = `${year}-${String(index + 1).padStart(2, "0")}`;
          const items = yearOverview[key] || [];
          const itemMap = Object.fromEntries(items.map((item) => [item.dateKey, item]));
          const first = new Date(year, index, 1);
          const days = new Date(year, index + 1, 0).getDate();
          const selected = index === monthIndex && items.length > 0;

          return (
            <button
              type="button"
              key={key}
              onClick={() => onSelectMonth(year * 12 + index)}
              aria-pressed={selected}
              className={`min-w-0 rounded border bg-white p-2 text-left hover:border-[#f84525] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f84525] dark:bg-gray-900 ${selected ? "border-2 border-[#f84525] shadow-md" : "border-[#f7e6e0] dark:border-gray-700"}`}
            >
              <p className="mb-1 text-center text-xs font-bold text-[#f84525]">
                {first.toLocaleString(undefined, { month: "long" })}
              </p>
              <div className="grid grid-cols-7 gap-0.5 text-center text-[9px]">
                {["S", "M", "T", "W", "T", "F", "S"].map((day, dayIndex) => (
                  <span key={`${key}-h-${dayIndex}`} className="font-semibold text-gray-400">
                    {day}
                  </span>
                ))}
                {Array.from({ length: first.getDay() }, (_, blank) => (
                  <span key={`${key}-b-${blank}`} />
                ))}
                {Array.from({ length: days }, (_, dayIndex) => {
                  const dateKey = `${key}-${String(dayIndex + 1).padStart(2, "0")}`;
                  const type = itemMap[dateKey]?.type;
                  const dayClass =
                    type === "holiday"
                      ? "bg-red-200 font-semibold text-red-800"
                      : type === "working_saturday"
                        ? "bg-green-200 font-semibold text-green-800"
                        : type === "optional_leave"
                          ? "bg-yellow-200 font-semibold text-yellow-800"
                          : "text-gray-700 dark:text-gray-300";
                  return (
                    <span key={dateKey} className={`rounded-sm py-0.5 ${dayClass}`}>
                      {dayIndex + 1}
                    </span>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    )}
  </SectionCard>
);

export default CalendarYearOverview;
