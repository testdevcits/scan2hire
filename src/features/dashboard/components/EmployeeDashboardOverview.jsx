import { FiBriefcase, FiCalendar, FiClock, FiCoffee } from "react-icons/fi";
import { Card, CardHeader, Kpi, StatusPill } from "./EmployeeDashboardPrimitives";

const EmployeeDashboardOverview = ({
  profile,
  runningBreak,
  dayStarted,
  dayEnded,
  liveAttendance,
  secondsToClock,
  monthlySummary,
  earnedLeaveRemaining,
  pendingLeaveCount,
  birthdayPreview,
  birthdayTotal,
  leaveBalance,
  leaves,
}) => (
  <div className="flex flex-col gap-5">
    {/* header row */}
    <Card className="relative flex-shrink-0 overflow-hidden border-0 bg-gradient-to-r from-[#fff4f0] via-white to-white px-6 py-5 shadow-sm dark:from-[#2a1712] dark:via-gray-900 dark:to-gray-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <span className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-[#ff9b73] to-[#f84525]" />
      <div className="pl-1">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#f84525]">
          Employee dashboard
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          {profile?.name ? `Welcome, ${profile.name}` : "My Dashboard"}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          {profile?.designation || "Employee"} &middot; {profile?.department || "N/A"}
        </p>
      </div>
      <StatusPill runningBreak={runningBreak} dayStarted={dayStarted} dayEnded={dayEnded} />
    </Card>

    {/* KPI row */}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      <Kpi
        icon={<FiClock />}
        label="Live Work Time"
        value={secondsToClock(liveAttendance.workSeconds)}
      />
      <Kpi
        icon={<FiCoffee />}
        label="Live Break Time"
        value={secondsToClock(liveAttendance.breakSeconds)}
      />
      <Kpi icon={<FiCalendar />} label="Present Days" value={monthlySummary.present} tone="dark" />
      <Kpi icon={<FiCalendar />} label="Half Days" value={monthlySummary.halfDay} tone="neutral" />
      <Kpi icon={<FiCalendar />} label="Earned Leave Left" value={`${earnedLeaveRemaining} days`} />
      <Kpi
        icon={<FiBriefcase />}
        label="Pending Leave Requests"
        value={pendingLeaveCount}
        tone="neutral"
      />
    </div>

    {/* main widget row */}
    <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
      <Card className="min-w-0 xl:col-span-4">
        <CardHeader
          title="Upcoming Birthdays"
          subtitle={`From today to the end of ${new Date().toLocaleDateString(undefined, { month: "long" })}`}
        />
        <div className="min-h-[150px] space-y-2 p-4">
          {birthdayPreview.length ? (
            <>
              {birthdayPreview.map((employee) => (
                <div
                  key={employee._id}
                  className="flex items-center gap-3 rounded-xl border border-orange-100 bg-[#fff8f6] px-3 py-2.5 dark:border-orange-950 dark:bg-orange-950/20"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-100 text-sm font-bold text-[#f84525] dark:bg-orange-900/40">
                    {employee.photoUrl ? (
                      <img
                        src={employee.photoUrl}
                        alt={employee.name || "Employee"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      String(employee.name || "E")
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900 dark:text-gray-100">
                      {employee.name}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {employee.designation ||
                        employee.department ||
                        employee.employeeId ||
                        "Employee"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-[#f84525]">
                      {employee.nextBirthday
                        ? new Date(`${employee.nextBirthday}T00:00:00`).toLocaleDateString(
                            undefined,
                            { day: "2-digit", month: "short" }
                          )
                        : "—"}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {employee.daysUntil === 0 ? "Today" : `In ${employee.daysUntil} days`}
                    </p>
                  </div>
                </div>
              ))}
              {birthdayTotal > birthdayPreview.length && (
                <p className="px-1 text-xs text-gray-500">
                  Showing {birthdayPreview.length} of {birthdayTotal} birthdays this month
                </p>
              )}
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-700">
              No birthdays this month.
            </p>
          )}
        </div>
      </Card>

      <Card className="min-w-0 xl:col-span-4">
        <CardHeader title="Leave Overview" subtitle="Current balance and recent requests" />
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Earned", leaveBalance?.earned_leave],
              ["Sick", leaveBalance?.sick_leave],
              ["Optional", leaveBalance?.optional_leave],
            ].map(([label, balance]) => (
              <div key={label} className="rounded-xl bg-gray-50 p-3 text-center dark:bg-gray-800">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                  {balance?.remaining ?? 0}
                </p>
                <p className="text-[11px] text-gray-500">left</p>
              </div>
            ))}
          </div>
          {leaves.length ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Recent leave requests
              </p>
              {leaves.slice(0, 3).map((leave) => (
                <div
                  key={leave._id}
                  className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2 text-sm dark:border-gray-800"
                >
                  <span className="truncate">
                    {String(leave.type || "Leave").replace(/_/g, " ")} ·{" "}
                    {leave.fromDate
                      ? new Date(leave.fromDate).toLocaleDateString(undefined, {
                          day: "2-digit",
                          month: "short",
                        })
                      : "Date pending"}
                  </span>
                  <span
                    className={`shrink-0 text-xs font-semibold capitalize ${leave.status === "approved" ? "text-green-600" : leave.status === "rejected" ? "text-red-600" : "text-amber-600"}`}
                  >
                    {leave.status || "pending"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No leave requests yet.</p>
          )}
        </div>
      </Card>

      <Card className="relative min-w-0 overflow-hidden border-0 bg-gradient-to-br from-[#fff7f3] via-white to-[#fff1ed] p-0 shadow-sm dark:from-orange-950/40 dark:via-gray-900 dark:to-gray-900 xl:col-span-4">
        <div className="h-2 bg-gradient-to-r from-[#f84525] via-[#ff9b73] to-[#f84525]" />
        <div className="flex h-full flex-col p-5">
          <div className="flex items-center gap-3 border-b border-orange-100 pb-4 dark:border-orange-950">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white dark:bg-gray-800">
              <img
                src={`${process.env.PUBLIC_URL || ""}/images/logo.png`}
                alt="Conative"
                className="absolute inset-0 h-full w-full object-contain opacity-25"
              />
              {profile?.documents?.photo?.url ? (
                <img
                  src={profile.documents.photo.url}
                  alt={profile.name || "Employee"}
                  className="relative h-12 w-12 rounded-full object-cover shadow-md"
                />
              ) : (
                <span className="relative font-bold text-[#f84525]">
                  {String(profile?.name || "E")
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {profile?.name || "Employee"}
              </p>
              <p className="text-sm text-[#f84525]">{profile?.designation || "Employee"}</p>
              <p className="mt-1 text-xs text-gray-500">
                {profile?.department || "Conative IT Solutions"}
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 text-sm">
            {[
              ["Employee ID", profile?.employeeId],
              ["Email", profile?.email],
              ["Mobile", profile?.mobile],
              [
                "Joining",
                profile?.dateOfJoining
                  ? new Date(profile.dateOfJoining).toLocaleDateString()
                  : null,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-lg bg-white/70 px-3 py-2 dark:bg-gray-800/60"
              >
                <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
                <span className="max-w-[65%] truncate text-right text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {value || "N/A"}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-auto border-t border-orange-200 pt-3 text-center dark:border-orange-950">
            <p className="text-xs font-bold uppercase tracking-wide text-[#f84525]">
              Conative IT Solutions Pvt. Ltd.
            </p>
            <p className="mt-1 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
              Ph. +91-826-978-8173 · Indore
            </p>
          </div>
        </div>
      </Card>
    </div>
  </div>
);

export default EmployeeDashboardOverview;
