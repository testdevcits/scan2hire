const CalendarSkeleton = ({ list = false }) => (
  <div
    className={`animate-pulse ${list ? "space-y-3 p-4" : "grid min-h-40 grid-cols-2 gap-3 p-2 sm:grid-cols-3 lg:grid-cols-4"}`}
  >
    {Array.from({ length: list ? 5 : 12 }, (_, index) => (
      <div
        key={index}
        className={
          list
            ? "h-12 rounded bg-gray-100 dark:bg-gray-800"
            : "h-28 rounded border border-gray-100 bg-gray-100 dark:border-gray-800 dark:bg-gray-800"
        }
      />
    ))}
  </div>
);

export default CalendarSkeleton;
