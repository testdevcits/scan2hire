import { Card, CardHeader, ScrollCard, StatusPill } from "./EmployeeDashboardPrimitives";
import EmptyState from "../../../components/ui/EmptyState";
import Button from "../../../components/ui/Button";
import InputField from "../../../components/ui/Input/InputField";

const EmployeeAttendanceSection = ({
  runningBreak,
  dayStarted,
  dayEnded,
  liveAttendance,
  secondsToClock,
  attendanceDate,
  setAttendanceDate,
  yesterdayKey,
  todayKey,
  filteredAttendance,
  minutesToHours,
}) => (
  <div className="flex-1 min-h-0 flex flex-col gap-4">
    <Card className="flex-shrink-0">
      <CardHeader
        title="Attendance Timer"
        subtitle="Live counter for today's total time, work time, and break time."
        action={
          <StatusPill runningBreak={runningBreak} dayStarted={dayStarted} dayEnded={dayEnded} />
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-5">
        {[
          ["Total Time", secondsToClock(liveAttendance.totalSeconds), "Login to now/end"],
          ["Work Time", secondsToClock(liveAttendance.workSeconds), "Total minus breaks"],
          [
            "Break Time",
            secondsToClock(liveAttendance.breakSeconds),
            runningBreak ? "Break running now" : "Total break used",
          ],
        ].map(([label, value, hint]) => (
          <div
            key={label}
            className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50/60 dark:bg-gray-800/40"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {label}
            </p>
            <p className="text-3xl font-bold text-[#f84525] mt-2 tabular-nums">{value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{hint}</p>
          </div>
        ))}
      </div>
    </Card>

    <ScrollCard
      className="flex-1"
      title="Attendance History"
      subtitle="Default view shows yesterday's attendance."
      action={
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="unstyled"
            onClick={() => setAttendanceDate(yesterdayKey)}
            className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${
              attendanceDate === yesterdayKey
                ? "bg-[#f84525] text-white border-[#f84525]"
                : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700"
            }`}
          >
            Yesterday
          </Button>
          <Button
            type="button"
            variant="unstyled"
            onClick={() => setAttendanceDate(todayKey)}
            className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${
              attendanceDate === todayKey
                ? "bg-[#f84525] text-white border-[#f84525]"
                : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700"
            }`}
          >
            Today
          </Button>
          <InputField
            field="date"
            type="date"
            name="attendanceDate"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            unwrapped
            size="sm"
            shape="rounded"
            inputClassName="w-auto"
          />
        </div>
      }
    >
      {filteredAttendance.length === 0 ? (
        <EmptyState text={`No attendance found for ${attendanceDate || "selected date"}.`} />
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[480px]">
            <div className="sticky top-0 grid grid-cols-4 gap-2 bg-gray-50 px-5 py-2.5 text-xs font-semibold text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
              <span>Date</span>
              <span>Status</span>
              <span>Work</span>
              <span>Break</span>
            </div>
            {filteredAttendance.map((item) => (
              <div
                key={item._id}
                className="grid grid-cols-4 gap-2 border-t border-gray-100 px-5 py-3 text-sm text-gray-800 dark:border-gray-800 dark:text-gray-200"
              >
                <span>{item.dateKey}</span>
                <span className="capitalize">{item.status?.replace("_", " ")}</span>
                <span>{minutesToHours(item.totalWorkMinutes)}</span>
                <span>{minutesToHours(item.totalBreakMinutes)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </ScrollCard>
  </div>
);

export default EmployeeAttendanceSection;
