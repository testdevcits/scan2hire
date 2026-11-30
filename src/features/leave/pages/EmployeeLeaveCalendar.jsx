/* eslint-disable */
import { useApi } from "../../../contexts/ApiContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiCalendar, FiChevronLeft, FiChevronRight } from "react-icons/fi";

import { useToast } from "../../../contexts/ToastContext";
import { DynamicButton } from "../../../components/ui/Button";
import { SectionCard } from "../../../components/ui/ReusableCards";
import PageContainer from "../../../components/layout/PageContainer";
import PageIntroBanner from "../../../components/layout/PageIntroBanner";
import CalendarYearOverview from "../components/CalendarYearOverview";
import OfficialCalendarList from "../components/OfficialCalendarList";
import CalendarDetailModal from "../components/CalendarDetailModal";
import CalendarPdfPreviewModal from "../components/CalendarPdfPreviewModal";

const getMonthCursor = (date = new Date()) => date.getFullYear() * 12 + date.getMonth();

const getMonthFromCursor = (cursor) => {
  const year = Math.floor(cursor / 12);
  const monthIndex = cursor % 12;
  return {
    year,
    monthIndex,
    monthNumber: monthIndex + 1,
    label: new Date(year, monthIndex, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    }),
    monthShort: new Date(year, monthIndex, 1)
      .toLocaleDateString("en-US", { month: "long" })
      .toUpperCase(),
  };
};

const getLocalDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const Card = ({ className = "", children }) => (
  <SectionCard
    className={`!rounded-2xl border-[#ffd8cf] dark:border-gray-800 ${className}`}
    contentClassName="!p-0"
  >
    {children}
  </SectionCard>
);

const legendItems = [
  {
    label: "Holiday",
    cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900",
  },
  {
    label: "Working Sat",
    cls: "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900",
  },
  {
    label: "Optional Leave",
    cls: "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-900",
  },
  {
    label: "Event/Notice",
    cls: "bg-[#fff5f3] text-[#f84525] border-[#ffd8cf] dark:bg-[#2a1712] dark:text-[#ff9d86] dark:border-[#5c2c1f]",
  },
  { label: "Today", cls: "bg-[#fff5f3] text-[#f84525] border-[#f84525] dark:bg-[#2a1712]" },
];

const EmployeeLeaveCalendar = () => {
  const { employeeApi } = useApi();
  const toast = useToast();
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const currentMonthCursor = useMemo(() => getMonthCursor(), []);
  const [calendar, setCalendar] = useState([]);
  const [calendarLoading, setCalendarLoading] = useState(true);
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [selectedCalendarItem, setSelectedCalendarItem] = useState(null);
  const [monthCursor, setMonthCursor] = useState(() => getMonthCursor());
  const [flipDirection, setFlipDirection] = useState(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [yearOverview, setYearOverview] = useState({});
  const [yearOverviewLoading, setYearOverviewLoading] = useState(true);
  const [calendarDocument, setCalendarDocument] = useState(null);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");
  const [pdfPreviewError, setPdfPreviewError] = useState("");

  const activeMonth = useMemo(() => getMonthFromCursor(monthCursor), [monthCursor]);
  const activeMonthKey = useMemo(
    () => `${activeMonth.year}-${String(activeMonth.monthNumber).padStart(2, "0")}`,
    [activeMonth]
  );

  const loadLeaveBalance = useCallback(async () => {
    try {
      const leavesRes = await employeeApi.getLeaves();
      setLeaveBalance(leavesRes.data.data?.balance || null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to load available leave");
    }
  }, [toast]);

  const loadCalendar = useCallback(async () => {
    setCalendarLoading(true);
    try {
      const res = await employeeApi.getCalendar(activeMonthKey);
      setCalendar(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to load leave calendar");
    } finally {
      setCalendarLoading(false);
    }
  }, [toast, activeMonthKey]);

  useEffect(() => {
    loadLeaveBalance();
  }, [loadLeaveBalance]);
  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);
  useEffect(() => {
    employeeApi
      .getCalendarDocument(activeMonth.year)
      .then((res) => setCalendarDocument(res.data.data || null))
      .catch(() => setCalendarDocument(null));
  }, [activeMonth.year]);

  useEffect(() => {
    if (!pdfPreviewOpen || !calendarDocument?.url) return undefined;
    let objectUrl = "";
    setPdfPreviewError("");
    employeeApi
      .getCalendarDocumentFile(activeMonth.year)
      .then((response) => response.data)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setPdfPreviewUrl(objectUrl);
      })
      .catch((error) => {
        setPdfPreviewUrl("");
        setPdfPreviewError(
          error.response?.data?.message ||
            "Unable to load PDF preview. Please restart the backend server."
        );
      });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setPdfPreviewUrl("");
      setPdfPreviewError("");
    };
  }, [pdfPreviewOpen, calendarDocument?.url, activeMonth.year]);
  useEffect(() => {
    const year = activeMonth.year;
    setYearOverviewLoading(true);
    Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        employeeApi.getCalendar(`${year}-${String(index + 1).padStart(2, "0")}`)
      )
    )
      .then((responses) =>
        setYearOverview(
          Object.fromEntries(
            responses.map((response, index) => [
              `${year}-${String(index + 1).padStart(2, "0")}`,
              response.data.data || [],
            ])
          )
        )
      )
      .catch(() => setYearOverview({}))
      .finally(() => setYearOverviewLoading(false));
  }, [activeMonth.year]);

  const calendarMap = useMemo(
    () => calendar.reduce((acc, item) => ({ ...acc, [item.dateKey]: item }), {}),
    [calendar]
  );

  const noticeItems = useMemo(
    () => calendar.filter((item) => ["notice", "event"].includes(item.type)),
    [calendar]
  );
  const hrLeaveItems = useMemo(
    () =>
      calendar.filter((item) =>
        ["holiday", "working_saturday", "optional_leave"].includes(item.type)
      ),
    [calendar]
  );
  const hasYearCalendarData = useMemo(
    () => Object.values(yearOverview).some((items) => items.length > 0),
    [yearOverview]
  );

  const buildMonthDays = useCallback(
    (year, monthNumber) => {
      const first = new Date(year, monthNumber - 1, 1);
      const last = new Date(year, monthNumber, 0);
      const blanks = Array.from({ length: first.getDay() }, (_, index) => ({
        blank: true,
        key: `blank-${index}`,
      }));
      const days = Array.from({ length: last.getDate() }, (_, index) => {
        const dayNumber = index + 1;
        const dateKey = `${year}-${String(monthNumber).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;
        return { dateKey, dayNumber, saved: calendarMap[dateKey] };
      });
      return [...blanks, ...days];
    },
    [calendarMap]
  );

  const activeMonthDays = useMemo(
    () => buildMonthDays(activeMonth.year, activeMonth.monthNumber),
    [buildMonthDays, activeMonth]
  );

  const formatType = (type = "") => type.replace(/_/g, " ");

  const openCalendarDetails = (item) => {
    if (!item) return;
    setSelectedCalendarItem(item);
  };

  // Single continuous element flips through 90deg (edge-on / invisible), we swap
  // the month content at that exact midpoint, then it flips back down to 0deg —
  // reads as one continuous page turn instead of two separate animations.
  const FLIP_HALF_MS = 260;
  const FLIP_TOTAL_MS = 520;

  const runFlip = (direction, applyChange) => {
    if (isFlipping) return;
    setFlipDirection(direction);
    setIsFlipping(true);
    window.setTimeout(applyChange, FLIP_HALF_MS);
    window.setTimeout(() => {
      setIsFlipping(false);
      setFlipDirection(null);
    }, FLIP_TOTAL_MS);
  };

  const goToMonth = (direction) => {
    runFlip(direction, () => {
      setMonthCursor((current) => (direction === "next" ? current + 1 : current - 1));
    });
  };

  const goToToday = () => {
    if (monthCursor === currentMonthCursor || isFlipping) return;
    const direction = monthCursor < currentMonthCursor ? "next" : "prev";
    runFlip(direction, () => setMonthCursor(currentMonthCursor));
  };

  return (
    <PageContainer className="space-y-5 pb-8">
      <style>{`
        @keyframes flipNext {
          0%   { transform: perspective(1200px) rotateX(0deg); }
          50%  { transform: perspective(1200px) rotateX(-96deg); }
          100% { transform: perspective(1200px) rotateX(0deg); }
        }
        @keyframes flipPrev {
          0%   { transform: perspective(1200px) rotateX(0deg); }
          50%  { transform: perspective(1200px) rotateX(96deg); }
          100% { transform: perspective(1200px) rotateX(0deg); }
        }
        .diary-page {
          transform-style: preserve-3d;
          backface-visibility: hidden;
          transform-origin: top center;
        }
        .diary-page.flip-next { animation: flipNext 0.52s ease-in-out; }
        .diary-page.flip-prev { animation: flipPrev 0.52s ease-in-out; }
      `}</style>

      <PageIntroBanner
        title="Leave Calendar"
        description="Company yearly calendar with holidays, working Saturdays, optional leaves, notices, and HR-added leave items."
        actions={
          calendarDocument?.url ? (
            <DynamicButton
              type="button"
              variant="unstyled"
              shape="rounded"
              onClick={() => setPdfPreviewOpen(true)}
              className="border border-[#ffd8cf] px-3 py-2 text-sm font-semibold text-[#f84525] hover:bg-[#fff5f3]"
            >
              View company PDF
            </DynamicButton>
          ) : null
        }
      />

      {leaveBalance && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[
            ["Earned Leave", leaveBalance.earned_leave],
            ["Sick Leave", leaveBalance.sick_leave],
            ["Optional Leave", leaveBalance.optional_leave],
          ].map(([label, item]) => (
            <Card key={label} className="p-3">
              <p className="font-semibold text-gray-900 dark:text-gray-100">{label}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Used {item.used} / {item.total} &middot; Available{" "}
                <span className="text-[#f84525] font-semibold">{item.remaining}</span>
              </p>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-4">
        <CalendarYearOverview
          year={activeMonth.year}
          monthIndex={activeMonth.monthIndex}
          yearOverview={yearOverview}
          loading={yearOverviewLoading || calendarLoading}
          hasYearCalendarData={hasYearCalendarData}
          onSelectMonth={setMonthCursor}
        />

        <div className="contents">
          {/* ===== Wall-calendar styled card ===== */}
          <div className="hidden">
            <Card className="overflow-hidden">
              {/* header band */}
              <div
                className="relative px-5 pt-6 pb-5 text-center"
                style={{
                  background: "linear-gradient(180deg, #f9a48d 0%, #ffd8cf 55%, #fff5f3 100%)",
                }}
              >
                <p className="text-[11px] tracking-wide font-semibold text-[#0b0b0b]/80 uppercase">
                  Leave Calendar
                </p>
                <h3 className="text-3xl font-extrabold text-[#f84525] mt-1 tracking-tight">
                  {activeMonth.year}
                </h3>
              </div>

              {/* month bar */}
              <div className="bg-[#f84525] px-5 py-3 flex items-center justify-between">
                <span className="text-white font-bold text-sm tracking-wide">
                  {String(activeMonth.monthNumber).padStart(2, "0")} / {activeMonth.monthShort}
                </span>
              </div>

              {/* flippable grid area — single element, content swaps at the edge-on midpoint */}
              <div className="relative p-4" style={{ perspective: "1200px" }}>
                <div
                  className={`diary-page ${
                    isFlipping && flipDirection === "next"
                      ? "flip-next"
                      : isFlipping && flipDirection === "prev"
                        ? "flip-prev"
                        : ""
                  }`}
                >
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#f84525] mb-2">
                    {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {activeMonthDays.map((day) => {
                      if (day.blank) return <div key={day.key} className="min-h-14" />;
                      const saved = day.saved;
                      const isToday = day.dateKey === todayKey;
                      const isSunday = new Date(`${day.dateKey}T00:00:00`).getDay() === 0;
                      const className =
                        saved?.type === "holiday"
                          ? "bg-red-50 border-red-200 text-gray-950 dark:bg-red-900/20 dark:border-red-900 dark:text-gray-100"
                          : saved?.type === "working_saturday"
                            ? "bg-green-50 border-green-200 text-gray-950 dark:bg-green-900/20 dark:border-green-900 dark:text-gray-100"
                            : saved?.type === "optional_leave"
                              ? "bg-yellow-50 border-yellow-200 text-gray-950 dark:bg-yellow-900/20 dark:border-yellow-900 dark:text-gray-100"
                              : saved
                                ? "bg-[#fff5f3] border-[#ffd8cf] text-gray-950 dark:bg-[#2a1712] dark:border-[#5c2c1f] dark:text-gray-100"
                                : "bg-white dark:bg-gray-950 border-[#f7e6e0] dark:border-gray-800 text-gray-800 dark:text-gray-100";
                      return (
                        <button
                          type="button"
                          key={day.dateKey}
                          onClick={() => openCalendarDetails(saved)}
                          disabled={!saved}
                          className={`min-h-14 border rounded-md p-1 text-left text-[11px] transition-colors ${
                            saved
                              ? "cursor-pointer hover:ring-2 hover:ring-[#f84525]"
                              : "cursor-default"
                          } ${isToday ? "ring-2 ring-[#f84525] ring-offset-1 dark:ring-offset-gray-900" : ""} ${className}`}
                          title={saved?.title || day.dateKey}
                        >
                          <span
                            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 font-bold ${
                              isToday ? "bg-[#f84525] text-white" : isSunday ? "text-[#f84525]" : ""
                            }`}
                          >
                            {day.dayNumber}
                          </span>
                          {saved && (
                            <p className="mt-0.5 line-clamp-2 text-[9px] leading-tight opacity-80">
                              {saved.title}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* footer legend */}
              <div className="px-5 pb-4 pt-1">
                <div className="border-t border-[#f7e6e0] dark:border-gray-800 pt-2 flex flex-wrap gap-1.5">
                  {legendItems.map((item) => (
                    <span
                      key={item.label}
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${item.cls}`}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
            </Card>

            <div className="mt-3 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => goToMonth("prev")}
                disabled={isFlipping}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 shadow-sm transition-all hover:border-[#f84525] hover:text-[#f84525] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous month"
              >
                <FiChevronLeft size={18} />
                Back
              </button>

              <button
                type="button"
                onClick={goToToday}
                disabled={monthCursor === currentMonthCursor || isFlipping}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f84525] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#e13a1c] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiCalendar size={16} />
                Today
              </button>

              <button
                type="button"
                onClick={() => goToMonth("next")}
                disabled={isFlipping}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 shadow-sm transition-all hover:border-[#f84525] hover:text-[#f84525] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next month"
              >
                Next
                <FiChevronRight size={18} />
              </button>
            </div>

            {noticeItems.length > 0 && (
              <section className="space-y-2.5 mt-4">
                <h2 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  Latest Notices
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {noticeItems.map((item) => (
                    <button
                      type="button"
                      key={item._id || item.dateKey}
                      onClick={() => openCalendarDetails(item)}
                      className="text-left border border-[#ffd8cf] dark:border-[#5c2c1f] rounded-xl p-3.5 bg-[#fff5f3] dark:bg-[#2a1712] hover:border-[#f84525] transition-colors"
                    >
                      <p className="text-xs text-[#f84525] font-semibold uppercase tracking-wide">
                        {item.type}
                      </p>
                      <p className="font-semibold mt-1 text-gray-900 dark:text-gray-100">
                        {item.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {item.dateKey}
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                        {item.description || "No description"}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          <OfficialCalendarList
            monthLabel={activeMonth.label}
            items={hrLeaveItems}
            loading={calendarLoading}
            onSelect={openCalendarDetails}
          />
        </div>
      </div>

      <CalendarDetailModal
        item={selectedCalendarItem}
        onClose={() => setSelectedCalendarItem(null)}
      />

      <CalendarPdfPreviewModal
        open={pdfPreviewOpen && Boolean(calendarDocument?.url)}
        url={pdfPreviewUrl}
        error={pdfPreviewError}
        onClose={() => setPdfPreviewOpen(false)}
      />
    </PageContainer>
  );
};

export default EmployeeLeaveCalendar;
