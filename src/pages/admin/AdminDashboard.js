/* eslint-disable */
import { useApi } from "../../contexts/ApiContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../../components/common/Button";
import CommonLoader from "../../components/common/CommonLoader";
import TrendAreaChart from "../../components/common/TrendAreaChart";
import { useToast } from "../../contexts/ToastContext";
import { FiBriefcase, FiClock, FiSettings, FiShield, FiUsers } from "react-icons/fi";

const ORANGE = "#f84525";
const ORANGE_SOFT = "#ffa826";
const RED = "#ef4444";

const AdminDashboard = () => {
  const { authApi, hrApi } = useApi();
  const toast = useToast();
  const navigate = useNavigate();
  const [hrs, setHrs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [birthdayReminders, setBirthdayReminders] = useState([]);
  const [appraisalReminders, setAppraisalReminders] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    setPageLoading(true);
    try {
      const [hrRes, employeeRes, candidateRes, attendanceRes, leavesRes, birthdayRes, appraisalRes] =
        await Promise.all([
          authApi.getHrs(),
          hrApi.getEmployees(),
          hrApi.getCandidates(),
          hrApi.getAttendance(new Date().toISOString().slice(0, 7)),
          hrApi.getLeaves(),
          hrApi.getBirthdays(new Date().getMonth() + 1),
          hrApi.getAppraisalReminders(),
        ]);

      setHrs(hrRes.data.data || []);
      setEmployees(employeeRes.data.data || []);
      setCandidates(candidateRes.data.data || []);
      setAttendance(attendanceRes.data.data || []);
      setLeaves(leavesRes.data.data || []);
      setBirthdayReminders(birthdayRes.data.data || []);
      setAppraisalReminders(appraisalRes.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to load dashboard data");
    } finally {
      setPageLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const candidateMix = useMemo(
    () => [
      { name: "HR", value: candidates.filter((item) => item.interviewStatus === "hr_round").length, color: ORANGE },
      { name: "Technical", value: candidates.filter((item) => item.interviewStatus === "first_round").length, color: ORANGE_SOFT },
      { name: "Machine Test", value: candidates.filter((item) => item.interviewStatus === "second_round").length, color: "#fb923c" },
      { name: "Final Round", value: candidates.filter((item) => ["final", "third_round"].includes(item.interviewStatus)).length, color: "#f97316" },
      { name: "Selected", value: candidates.filter((item) => item.interviewStatus === "selected").length, color: "#f97316" },
      { name: "Rejected", value: candidates.filter((item) => item.interviewStatus === "rejected").length, color: RED },
    ],
    [candidates]
  );

  const attendanceBreakdown = useMemo(
    () => [
      { name: "Present", value: attendance.filter((item) => item.status === "present").length },
      { name: "Half Day", value: attendance.filter((item) => item.status === "half_day").length },
      { name: "Running", value: attendance.filter((item) => item.status === "running").length },
    ],
    [attendance]
  );

  const monthKey = new Date().toISOString().slice(0, 7);
  const weekIndex = (value) => {
    const day = Number(String(value || "").slice(8, 10));
    return Number.isFinite(day) && day > 0 ? Math.min(4, Math.floor((day - 1) / 7)) : -1;
  };
  const monthlyFlow = useMemo(
    () => Array.from({ length: 5 }, (_, index) => ({ name: `Week ${index + 1}`, logins: 0, candidates: 0 }))
      .map((week, index) => ({
        ...week,
        logins: attendance.filter((item) => String(item.dateKey || item.loginAt || "").slice(0, 7) === monthKey && item.loginAt && weekIndex(item.dateKey || item.loginAt) === index).length,
        candidates: candidates.filter((item) => String(item.createdAt || "").slice(0, 7) === monthKey && weekIndex(item.createdAt) === index).length,
      })),
    [attendance, candidates, monthKey]
  );
  const hasMonthlyActivity = monthlyFlow.some((week) => week.logins > 0 || week.candidates > 0);

  const recentHr = useMemo(() => hrs.slice(0, 4), [hrs]);
  const actionItems = useMemo(
    () => [
      {
        label: "Pending Leaves",
        value: leaves.filter((item) => item.status === "pending").length,
        note: "Open leave approvals waiting in reports",
        path: "/admin/leave-reports",
        icon: <FiClock className="w-5 h-5 text-[#f84525]" />,
      },
      {
        label: "Interviews Running",
        value: candidates.filter((item) => ["hr_round", "first_round", "second_round", "final", "third_round"].includes(item.interviewStatus)).length,
        note: "Candidates currently active in interview rounds",
        path: "/admin/candidates",
        icon: <FiUsers className="w-5 h-5 text-[#f84525]" />,
      },
      {
        label: "Inactive Employees",
        value: employees.filter((item) => !item.isActive).length,
        note: "Profiles that may need review or cleanup",
        path: "/admin/employees",
        icon: <FiShield className="w-5 h-5 text-[#f84525]" />,
      },
    ],
    [candidates, employees, leaves]
  );

  const birthdayList = birthdayReminders;
  const todayDay = new Date().getUTCDate();
  const todayBirthdayCount = birthdayList.filter((employee) => employee.day === todayDay).length;

  const formatBirthday = (employee) => {
    if (employee.day === todayDay) return "Today";
    if (employee.day === todayDay + 1) return "Tomorrow";
    return new Date(new Date().getFullYear(), new Date().getMonth(), employee.day).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  };

  if (pageLoading) return <CommonLoader text="Loading dashboard..." />;

  const dashboardStats = [
    { label: "Employees", value: employees.filter((employee) => employee.isActive).length, note: "Across all teams", icon: <FiUsers />, tone: "blue", badge: "Active", path: "/admin/employees" },
    { ...actionItems[0], label: "Pending Leaves", note: "Nothing waiting in reports", icon: <FiClock />, tone: "orange", badge: "Clear" },
    { ...actionItems[1], label: "Interviews Running", note: "Candidates in active rounds", icon: <FiUsers />, tone: "amber", badge: "Clear" },
    { ...actionItems[2], label: "Inactive Employees", note: "Profiles needing review", icon: <FiShield />, tone: "teal", badge: "Clear" },
  ];
  const compactCard = "rounded-[22px] border border-gray-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900";

  return (
    <div className="space-y-3 pb-4">
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#151b34] px-5 py-5 text-white shadow-sm sm:px-6">
        <div className="absolute -right-4 -top-20 -z-10 h-56 w-56 rounded-full bg-[#f84525]/25 blur-[1px]" />
        <div className="absolute -bottom-32 right-20 -z-10 h-56 w-56 rounded-full bg-indigo-600/25" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff7159]">Super Admin</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-[28px]">Operations Dashboard</h1>
            <p className="mt-1 text-xs text-indigo-100/75">One clear view of people, hiring, attendance and approvals.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[[employees.length, "employees"], [candidates.length, "candidates"], [leaves.filter((item) => item.status === "pending").length, "pending approvals"]].map(([value, label]) => (
                <span key={label} className="rounded-md border border-white/15 bg-white/[0.08] px-2 py-1 text-[10px] text-white/90"><b className="text-white">{value}</b> {label}</span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button text="Manage Candidates ↗" onClick={() => navigate("/admin/candidates")} />
            <Button text="Open Reports" variant="secondary" onClick={() => navigate("/admin/reports")} />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((item) => {
          const tones = {
            blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
            orange: "bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-300",
            amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
            teal: "bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-300",
          };
          return <button key={item.label} type="button" onClick={() => item.path && navigate(item.path)} className={`${compactCard} group flex min-h-[108px] items-start gap-3 p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md`}>
            <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[item.tone]}`}>{item.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-1"><span className="truncate text-[11px] font-semibold text-gray-600 dark:text-gray-300">{item.label}</span><span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] text-gray-500 dark:bg-gray-800">{item.badge}</span></span>
              <span className="mt-0.5 block text-2xl font-bold leading-none text-gray-950 dark:text-white">{item.value}</span>
              <span className="mt-1 block truncate text-[10px] text-gray-500 dark:text-gray-400">{item.note}</span>
            </span>
            <span className="mt-auto hidden h-1 w-10 self-end rounded-full bg-[#f84525]/80 sm:block" />
          </button>;
        })}
      </section>

      <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <div className={`${compactCard} p-3`}>
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-950 dark:text-white">Activity Trend</h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Hiring and attendance movement</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#f84525]" />Logins</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#ffa826]" />Candidates</span>
            </div>
          </div>
          {hasMonthlyActivity ? <div className="h-52">
            <TrendAreaChart
              data={monthlyFlow}
              series={[
                { key: "logins", name: "Logins", color: ORANGE },
                { key: "candidates", name: "Candidates", color: ORANGE_SOFT },
              ]}
            />
          </div> : <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-gray-200 text-sm text-gray-500 dark:border-gray-700">No attendance logins or candidate activity recorded this month.</div>}
        </div>

        <div className={`${compactCard} p-3`}>
          <div className="mb-2">
            <h2 className="font-semibold text-gray-950 dark:text-white">Candidate Pipeline</h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Current stage distribution</p>
          </div>
          <div className="space-y-2.5">
            {candidateMix.map((item) => {
              const maxStage = Math.max(1, ...candidateMix.map((stage) => stage.value));
              return <button key={item.name} type="button" onClick={() => navigate("/admin/candidates")} className="group w-full rounded-xl px-1 py-0.5 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800">
                <span className="mb-1 flex items-center justify-between gap-2 text-[10px] text-gray-600 dark:text-gray-300"><span>{item.name}</span><strong className="text-gray-900 dark:text-white">{item.value}</strong></span>
                <span className="block h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><span className="block h-full rounded-full transition-all group-hover:opacity-80" style={{ width: `${(item.value / maxStage) * 100}%`, backgroundColor: item.color }} /></span>
              </button>;
            })}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <div className={`${compactCard} p-3`}>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="font-semibold text-base">Attendance Status</h2>
              <p className="text-xs text-gray-500 mt-0.5">This month distribution</p>
            </div>
            <Button text="Reports" variant="secondary" onClick={() => navigate("/admin/reports")} />
          </div>
          {attendanceBreakdown.some((item) => item.value > 0) ? <div className="h-40">
            <TrendAreaChart
              data={attendanceBreakdown}
              series={[{ key: "value", name: "Attendance", color: ORANGE }]}
            />
          </div> : <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-gray-500 dark:border-gray-700">No attendance records for this month.</div>}
        </div>

        <div className={`${compactCard} p-3`}>
          <div className="mb-3">
            <h2 className="font-semibold text-base text-gray-950 dark:text-white">Daily Attendance</h2>
            <p className="text-xs text-gray-500 mt-0.5">Status counts · current month</p>
          </div>
          <div className="space-y-3">
            {attendanceBreakdown.map((item, index) => {
              const total = attendanceBreakdown.reduce((sum, row) => sum + row.value, 0);
              const colors = ["#10b981", "#f59e0b", "#64748b"];
              return <div key={item.name}>
                <div className="mb-1 flex justify-between text-[10px] text-gray-500"><span>{item.name}</span><strong className="text-gray-800 dark:text-gray-200">{item.value}{total ? ` · ${Math.round((item.value / total) * 100)}%` : ""}</strong></div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div className="h-full rounded-full" style={{ width: `${total ? (item.value / total) * 100 : 0}%`, backgroundColor: colors[index] }} /></div>
              </div>;
            })}
          </div>
        </div>

        <div className={`${compactCard} p-3`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-base text-gray-950 dark:text-white">Quick Actions</h2>
              <p className="text-xs text-gray-500 mt-0.5">Frequently used areas</p>
            </div>
            <FiBriefcase className="text-[#f84525]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Employees", "/admin/employees", <FiUsers />],
              ["Credentials", "/admin/credentials", <FiShield />],
              ["Manage HR", "/admin/hrs", <FiUsers />],
              ["Settings", "/admin/settings", <FiSettings />],
            ].map(([label, path, icon]) => <button key={label} type="button" onClick={() => navigate(path)} className="flex min-h-[54px] flex-col items-start justify-between rounded-xl border border-gray-100 bg-gray-50/70 p-2 text-[10px] font-semibold text-gray-700 transition hover:border-[#f84525]/30 hover:bg-[#fff8f6] dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-200">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#fff1ed] text-[#f84525] dark:bg-orange-950/50">{icon}</span><span>{label}</span>
            </button>)}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <div className={`${compactCard} overflow-hidden`}>
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-3 py-3 dark:border-gray-800">
            <div>
              <h2 className="font-semibold text-base text-gray-950 dark:text-white">Upcoming Appraisals</h2>
              <p className="text-xs text-gray-500 mt-0.5">Scheduled in the next two days</p>
            </div>
            <span className="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-semibold text-[#f84525] dark:bg-orange-950/40">{appraisalReminders.length}</span>
          </div>
          {appraisalReminders.length ? <div className="max-h-44 divide-y divide-gray-100 overflow-auto dark:divide-gray-800">{appraisalReminders.map(item => <button key={`${item.employeeId}-${item.reviewId}`} type="button" onClick={() => navigate(`/admin/employees/${item.employeeId}?tab=reviewsSalary&record=nextReview`)} className="flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-[#fff8f6] dark:hover:bg-gray-800"><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-gray-900 dark:text-gray-100">{item.employeeName}</span><span className="block truncate text-[10px] text-gray-500">{item.employeeCode || "No employee ID"} · {item.department || item.designation || "Employee"}</span></span><span className="shrink-0 text-[10px] text-gray-500">{new Date(`${item.effectiveDate}T12:00:00`).toLocaleDateString()}</span></button>)}</div> : <div className="flex min-h-[112px] items-center justify-center p-4 text-center text-[11px] text-gray-500">No appraisal reviews scheduled in the next two days.</div>}
        </div>

        <div className={`${compactCard} overflow-hidden`}>
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-3 py-3 dark:border-gray-800">
            <div>
              <h2 className="font-semibold text-base">Upcoming Birthdays</h2>
              <p className="text-xs text-gray-500 mt-0.5">Next 30 days</p>
            </div>
            <span className={`shrink-0 rounded-sm px-2 py-1 text-xs font-semibold ${todayBirthdayCount ? "bg-[#fff5f3] text-[#f84525]" : "bg-gray-100 text-gray-600"}`}>
              {todayBirthdayCount} today
            </span>
          </div>
          {birthdayList.length === 0 ? (
            <p className="p-4 text-center text-xs text-gray-500">No upcoming birthdays</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {birthdayList.map((employee) => (
                <div key={employee._id} className="flex items-center gap-2.5 px-3 py-2.5">
                  {employee.photoUrl ? (
                    <img src={employee.photoUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff1ed] text-xs font-bold text-[#f84525]">
                      {employee.name?.charAt(0)?.toUpperCase() || "E"}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{employee.name}</p>
                    <p className="truncate text-xs text-gray-500">{employee.department || employee.designation || "Employee"}</p>
                  </div>
                  <span className={`shrink-0 rounded-sm px-2 py-1 text-xs font-semibold ${employee.day === todayDay ? "bg-[#f84525] text-white" : "bg-gray-100 text-gray-600"}`}>
                    {formatBirthday(employee)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${compactCard} overflow-hidden`}>
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-3 py-3 dark:border-gray-800">
            <div>
              <h2 className="font-semibold text-base text-gray-950 dark:text-white">Recent HR Accounts</h2>
              <p className="text-xs text-gray-500 mt-0.5">Operations team</p>
            </div>
            <span className="text-xs font-semibold bg-[#fff5f3] text-[#f84525] px-2 py-1 rounded-sm">
              {hrs.length} HR
            </span>
          </div>
          {recentHr.length === 0 ? (
            <p className="p-4 text-center text-xs text-gray-500">No HR users found</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentHr.map((hr) => (
                <button key={hr._id} type="button" onClick={() => navigate("/admin/hrs")} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-[#fff8f6]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff1ed] text-xs font-bold text-[#f84525]">
                    {hr.name?.charAt(0)?.toUpperCase() || "H"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{hr.name}</p>
                    <p className="truncate text-xs text-gray-500">{hr.email}</p>
                  </div>
                  <span className={`text-xs font-medium ${hr.isActive ? "text-emerald-600" : "text-gray-500"}`}>
                    {hr.isActive ? "Active" : "Inactive"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
