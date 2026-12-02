/* eslint-disable */
import { useApi } from "../../contexts/ApiContext";
import React, { useContext, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { FiCalendar, FiClock, FiUserCheck, FiUsers } from "react-icons/fi";

import DateRangePicker from "../../components/common/DateRangePicker";
import TrendAreaChart from "../../components/common/TrendAreaChart";
import { AuthContext } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";

const getLocalDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getMonthKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
const getRangeBucketIndex = (value, startDate, endDate) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const dateKey = getLocalDateKey(date);
  if (dateKey < startDate || dateKey > endDate) return null;
  const [year, month, day] = dateKey.split("-").map(Number);
  const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
  const elapsedDays = Math.floor((new Date(year, month - 1, day) - new Date(startYear, startMonth - 1, startDay)) / 86400000);
  return Math.floor(elapsedDays / 7);
};
const getRangeBucketLabel = (startDate, weekIndex) => {
  const [year, month, day] = startDate.split("-").map(Number);
  return new Date(year, month - 1, day + weekIndex * 7).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const HRDashboard = () => {
  const { hrApi } = useApi();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useContext(AuthContext);
  const currentMonth = useMemo(() => getMonthKey(), []);
  const [dateRange, setDateRange] = useState(() => ({ start: `${getMonthKey()}-01`, end: getLocalDateKey() }));
  const roleClaims = [user?.role, user?.workRole, user?.effectiveRole].filter(Boolean);
  const isTeamLead = roleClaims.includes("teamlead");
  const isProjectCoordinator = roleClaims.includes("project_coordinator");
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [birthdayReminders, setBirthdayReminders] = useState([]);
  const [appraisalReminders, setAppraisalReminders] = useState([]);

  useEffect(() => {
    if (isProjectCoordinator) return undefined;
    Promise.allSettled([hrApi.getAttendance(currentMonth), hrApi.getLeaves(), hrApi.getCandidates(), hrApi.getEmployees(), hrApi.getBirthdays(new Date().getMonth() + 1), hrApi.getAppraisalReminders()])
      .then(([attendance, leaves, candidates, employees, birthdays, appraisal]) => {
        if (attendance.status === "fulfilled") setAttendance(attendance.value.data.data || []);
        if (leaves.status === "fulfilled") setLeaves(leaves.value.data.data || []);
        if (candidates.status === "fulfilled") setCandidates(candidates.value.data.data || []);
        if (employees.status === "fulfilled") setEmployees(employees.value.data.data || []);
        if (birthdays.status === "fulfilled") setBirthdayReminders(birthdays.value.data.data || []);
        if (appraisal.status === "fulfilled") setAppraisalReminders(appraisal.value.data.data || []);
      });
  }, [hrApi, currentMonth, isProjectCoordinator, toast]);

  const today = getLocalDateKey();

  const statCards = useMemo(
    () => [
      {
        label: "Today Login",
        value: attendance.filter((item) => item.dateKey === today && item.loginAt).length,
        note: isTeamLead
          ? `${employees.length} team member${employees.length === 1 ? "" : "s"} in your scope`
          : `${leaves.filter((item) => item.status === "pending").length} leave requests waiting`,
        icon: <FiClock />,
        iconClassName: "bg-orange-50 text-[#f84525] dark:bg-orange-950/50 dark:text-orange-300",
      },
      {
        label: "On Leave",
        value: leaves.filter((leave) => leave.status === "approved" && leave.fromDate?.slice(0, 10) <= today && leave.toDate?.slice(0, 10) >= today).length,
        note: "Approved leaves active today",
        icon: <FiCalendar />,
        iconClassName: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
      },
      {
        label: "Running Interviews",
        value: candidates.filter((item) => item.assignedTo && !["selected", "rejected"].includes(item.interviewStatus)).length,
        note: isTeamLead ? `${candidates.length} team candidates` : `${candidates.length} total candidates`,
        icon: <FiUserCheck />,
        iconClassName: "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300",
      },
      {
        label: "Pending Leaves",
        value: leaves.filter((item) => item.status === "pending").length,
        note: "Requests waiting for HR review",
        icon: <FiCalendar />,
        iconClassName: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
      },
    ],
    [attendance, candidates, employees.length, isTeamLead, leaves, today]
  );

  const rangeIsValid = Boolean(dateRange.start && dateRange.end && dateRange.start <= dateRange.end);
  const rangeBucketCount = rangeIsValid
    ? Math.ceil((new Date(`${dateRange.end}T00:00:00`) - new Date(`${dateRange.start}T00:00:00`) + 86400000) / (7 * 86400000))
    : 0;

  const leaveActivityTrend = useMemo(() => Array.from({ length: rangeBucketCount }, (_, index) => ({
    label: getRangeBucketLabel(dateRange.start, index),
    value: leaves.filter((leave) => getRangeBucketIndex(leave.createdAt, dateRange.start, dateRange.end) === index).length,
  })), [dateRange.end, dateRange.start, leaves, rangeBucketCount]);

  const leaveTotal = leaveActivityTrend.reduce((total, point) => total + point.value, 0);
  const pendingLeaves = useMemo(() => leaves
    .filter((leave) => leave.status === "pending")
    .slice()
    .sort((a, b) => new Date(a.fromDate || a.createdAt) - new Date(b.fromDate || b.createdAt))
    .slice(0, 5), [leaves]);
  const chartRangeLabel = rangeIsValid
    ? `${new Date(`${dateRange.start}T12:00:00`).toLocaleDateString()} – ${new Date(`${dateRange.end}T12:00:00`).toLocaleDateString()}`
    : "Select a valid date range";

  const dailyCheckins = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const dateKey = getLocalDateKey(date);
    return {
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      dateKey,
      value: attendance.filter((item) => item.dateKey === dateKey && item.loginAt).length,
    };
  }), [attendance]);

  const interviewStages = useMemo(() => [
    { label: "HR", statuses: ["hr_round"], color: "#f84525" },
    { label: "Technical", statuses: ["first_round"], color: "#fb6b46" },
    { label: "Machine Test", statuses: ["second_round"], color: "#f59e0b" },
    { label: "Final Round", statuses: ["final", "third_round"], color: "#d5a31b" },
  ].map((stage) => ({ ...stage, value: candidates.filter((candidate) => stage.statuses.includes(candidate.interviewStatus)).length })), [candidates]);

  const leaveTypes = useMemo(() => {
    const rangeLeaves = rangeIsValid
      ? leaves.filter((leave) => getRangeBucketIndex(leave.createdAt, dateRange.start, dateRange.end) !== null)
      : [];
    const categories = [
      { label: "Casual", match: /casual/i, color: "#f84525" },
      { label: "Sick", match: /sick/i, color: "#3656d4" },
      { label: "Earned", match: /earned|annual|privilege/i, color: "#f59e0b" },
      { label: "Other", match: /.*/, color: "#94a3b8" },
    ];
    const counts = categories.map((category) => category.label === "Other"
      ? rangeLeaves.filter((leave) => !categories.slice(0, -1).some((known) => known.match.test(String(leave.leaveType || leave.type || "")))).length
      : rangeLeaves.filter((leave) => category.match.test(String(leave.leaveType || leave.type || ""))).length);
    return categories.map((category, index) => ({ ...category, value: counts[index] }));
  }, [dateRange.end, dateRange.start, leaves, rangeIsValid]);
  const leaveTypeTotal = leaveTypes.reduce((sum, item) => sum + item.value, 0);
  const leaveTypeGradient = leaveTypeTotal
    ? `conic-gradient(${leaveTypes.map((item, index) => {
      const start = leaveTypes.slice(0, index).reduce((sum, previous) => sum + previous.value, 0) / leaveTypeTotal * 100;
      const end = start + item.value / leaveTypeTotal * 100;
      return `${item.color} ${start}% ${end}%`;
    }).join(", ")})`
    : "conic-gradient(#e5e7eb 0% 100%)";

  const quickActions = [
    {
      title: isTeamLead ? "Your Team" : "Manage Employees",
      description: isTeamLead ? "View employees assigned under your team." : "Update profiles, joining details, and document review.",
      path: "/hr/employees",
      icon: <FiUsers className="h-4 w-4" />,
    },
    {
      title: "Reports & Calendar",
      description: isTeamLead ? "Review team attendance and calendar reports." : "Leave calendar, attendance reports, and approvals.",
      path: "/hr/reports",
      icon: <FiClock className="h-4 w-4" />,
    },
    {
      title: "Candidate Reviews",
      description: isTeamLead ? "Review and move your assigned candidate interviews." : "Assign rounds and move interviews forward.",
      path: "/hr/candidates/list",
      icon: <FiUserCheck className="h-4 w-4" />,
    },
  ];

  if (isProjectCoordinator) {
    return <Navigate to="/hr/profile" replace />;
  }

  return (
    <div className="min-h-full space-y-3 p-3 dark:bg-gray-950 sm:p-4">
      <section className="relative isolate overflow-hidden rounded-[22px] bg-[#151b34] px-5 py-5 text-white shadow-sm sm:px-6">
        <div className="absolute -right-5 -top-20 -z-10 h-56 w-56 rounded-full bg-[#f84525]/25" />
        <div className="absolute -bottom-32 right-20 -z-10 h-56 w-56 rounded-full bg-indigo-600/25" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff7159]">{isTeamLead ? "Team Lead" : "HR Executive"}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-[28px]">{isTeamLead ? "Team Lead Dashboard" : "HR Dashboard"}</h1>
            <p className="mt-1 max-w-xl text-xs text-indigo-100/75">{isTeamLead ? "Team attendance, leaves and hiring activity at a glance." : "Interviews, leave handling, employee status, and daily HR operations in one place."}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker value={dateRange} onApply={setDateRange} />
            <button type="button" onClick={() => navigate("/hr/candidates/list")} className="rounded-lg bg-[#f84525] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#e43b1e]">Candidates ↗</button>
            <button type="button" onClick={() => navigate("/hr/reports")} className="rounded-lg border border-white/20 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10">Reports</button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item, index) => <div key={item.label} className="flex min-h-[104px] items-start gap-3 rounded-[22px] border border-gray-200/90 bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconClassName}`}>{item.icon}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2"><h2 className="truncate text-[11px] font-semibold text-gray-700 dark:text-gray-200">{item.label}</h2><span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] text-gray-500 dark:bg-gray-800">Today</span></div>
            <p className="mt-0.5 text-2xl font-bold leading-none text-gray-950 dark:text-white">{item.value}</p>
            <p className="mt-1 line-clamp-2 text-[10px] leading-3 text-gray-500 dark:text-gray-400">{item.note}</p>
          </div>
        </div>)}
      </section>

      <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
        <div className="rounded-[22px] border border-gray-200/90 bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-sm font-bold text-gray-900 dark:text-white">Leave Requests Trend</h2><p className="text-[10px] text-gray-500">Requests submitted · last 6 weeks</p></div>
            <div className="flex items-center gap-2 text-[9px] text-gray-500"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#f84525]" />Requests</span><span className="rounded bg-gray-100 px-1.5 py-1 dark:bg-gray-800">{chartRangeLabel}</span></div>
          </div>
          {rangeIsValid && leaveTotal > 0 ? <div className="h-44"><TrendAreaChart data={leaveActivityTrend} xKey="label" series={[{ key: "value", name: "Leave requests", color: "#f84525" }]} showYAxis={false} showLatestDot strokeWidth={2.5} gradientOpacity={0.2} variant="sparkline" /></div> : <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 text-center text-xs text-gray-500 dark:border-gray-700">{chartRangeLabel}: no leave requests found</div>}
        </div>

        <div className="rounded-[22px] border border-gray-200/90 bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3"><h2 className="text-sm font-bold text-gray-900 dark:text-white">Leave by Type</h2><p className="text-[10px] text-gray-500">Selected date range</p></div>
          <div className="flex items-center justify-center gap-4 py-1">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full" style={{ background: leaveTypeGradient }}><div className="flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full bg-white dark:bg-gray-900"><strong className="text-lg leading-5 text-gray-900 dark:text-white">{leaveTypeTotal}</strong><span className="text-[9px] text-gray-500">requests</span></div></div>
            <div className="min-w-0 flex-1 space-y-2">{leaveTypes.map((item) => <div key={item.label} className="flex items-center gap-1.5 text-[10px]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} /><span className="flex-1 text-gray-600 dark:text-gray-300">{item.label}</span><strong className="text-gray-800 dark:text-gray-100">{leaveTypeTotal ? Math.round(item.value / leaveTypeTotal * 100) : 0}%</strong></div>)}</div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <div className="rounded-[22px] border border-gray-200/90 bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-bold text-gray-900 dark:text-white">Daily Check-ins</h2><p className="text-[10px] text-gray-500">Employee logins · last 7 days</p></div><span className="rounded bg-gray-100 px-1.5 py-1 text-[9px] text-gray-500 dark:bg-gray-800">Preview data</span></div>
          <div className="flex h-32 items-end justify-between gap-1.5 border-b border-gray-100 px-1 dark:border-gray-800">{dailyCheckins.map((day) => { const max = Math.max(1, ...dailyCheckins.map((entry) => entry.value)); return <div key={day.dateKey} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[9px] text-gray-500">{day.value || ""}</span><div className="w-full max-w-6 rounded-t bg-indigo-200 dark:bg-indigo-900/70" style={{ height: `${Math.max(day.value ? 12 : 3, day.value / max * 78)}%` }} /><span className="pb-1 text-[9px] text-gray-500">{day.label}</span></div>; })}</div>
        </div>

        <div className="rounded-[22px] border border-gray-200/90 bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3"><h2 className="text-sm font-bold text-gray-900 dark:text-white">Interview Stages</h2><p className="text-[10px] text-gray-500">Candidates in each round</p></div>
          <div className="space-y-2.5">{interviewStages.map((stage) => { const max = Math.max(1, ...interviewStages.map((item) => item.value)); return <div key={stage.label}><div className="mb-1 flex justify-between text-[10px] text-gray-600 dark:text-gray-300"><span>{stage.label}</span><strong>{stage.value}</strong></div><div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800"><div className="h-full rounded-full" style={{ width: `${stage.value ? Math.max(5, stage.value / max * 100) : 0}%`, backgroundColor: stage.color }} /></div></div>; })}</div>
        </div>

        <div className="overflow-hidden rounded-[22px] border border-gray-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-100 px-3 py-3 dark:border-gray-800"><div><h2 className="text-sm font-bold text-gray-900 dark:text-white">This Month’s Birthdays</h2><p className="text-[10px] text-gray-500">Employee birthdays</p></div><span className="rounded-full bg-orange-50 px-2 py-1 text-[9px] font-semibold text-[#f84525] dark:bg-orange-950/40">{birthdayReminders.filter((item) => item.day === new Date().getDate()).length}</span></div>
          <div className="max-h-36 divide-y divide-gray-100 overflow-auto dark:divide-gray-800">{birthdayReminders.length ? birthdayReminders.slice(0, 5).map((employee) => <div key={employee._id} className="flex items-center gap-2 px-3 py-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[10px] font-bold text-[#f84525] dark:bg-orange-950/40">{employee.name?.charAt(0)?.toUpperCase() || "E"}</span><span className="min-w-0 flex-1"><strong className="block truncate text-[10px] text-gray-800 dark:text-gray-100">{employee.name}</strong><span className="block truncate text-[9px] text-gray-500">{employee.employeeId || "Employee"}</span></span><span className="rounded bg-gray-100 px-1.5 py-1 text-[9px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">{new Date(new Date().getFullYear(), new Date().getMonth(), employee.day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></div>) : <p className="p-4 text-center text-xs text-gray-500">No birthdays this month.</p>}</div>
        </div>
      </section>

      <section className={`grid grid-cols-1 gap-3 ${isTeamLead ? "xl:grid-cols-1" : "xl:grid-cols-2"}`}>
        {!isTeamLead && <div className="overflow-hidden rounded-[22px] border border-gray-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-100 px-3 py-3 dark:border-gray-800"><div><h2 className="text-sm font-bold text-gray-900 dark:text-white">Upcoming Appraisal Reviews</h2><p className="text-[10px] text-gray-500">Reviews scheduled in the next two days</p></div><span className="rounded-full bg-orange-50 px-2 py-1 text-[9px] font-semibold text-[#f84525] dark:bg-orange-950/40">{appraisalReminders.length}</span></div>
          {appraisalReminders.length ? <div className="max-h-32 divide-y divide-gray-100 overflow-auto dark:divide-gray-800">{appraisalReminders.slice(0, 4).map((item) => <button key={`${item.employeeId}-${item.reviewId}`} type="button" onClick={() => navigate(`/hr/employees/${item.employeeId}?tab=reviewsSalary&record=nextReview`)} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-orange-50/50 dark:hover:bg-gray-800"><span className="min-w-0 flex-1"><strong className="block truncate text-[10px] text-gray-800 dark:text-gray-100">{item.employeeName}</strong><span className="block truncate text-[9px] text-gray-500">{item.employeeCode || "No employee ID"} · {item.department || item.designation || "Employee"}</span></span><span className="text-[9px] text-gray-500">{new Date(`${item.effectiveDate}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></button>)}</div> : <div className="flex min-h-[82px] items-center justify-center px-4 text-center text-[10px] text-gray-500">No appraisal reviews scheduled in the next two days.</div>}
        </div>}
        <div className="overflow-hidden rounded-[22px] border border-gray-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-100 px-3 py-3 dark:border-gray-800"><div><h2 className="text-sm font-bold text-gray-900 dark:text-white">Leave Requests</h2><p className="text-[10px] text-gray-500">Requests submitted in selected range</p></div><button type="button" onClick={() => navigate("/hr/leave-reports")} className="rounded bg-gray-100 px-2 py-1 text-[9px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{pendingLeaves.length} pending</button></div>
          <div className="flex min-h-[82px] flex-col items-center justify-center p-3 text-center"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40"><FiCalendar /></span><p className="mt-1 text-xs font-bold text-gray-900 dark:text-white">{leaveTotal} requests</p><p className="text-[9px] text-gray-500">{leaveTotal ? `${chartRangeLabel}` : `${chartRangeLabel}: no leave requests found`}</p></div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">{quickActions.map((action) => <button key={action.title} type="button" onClick={() => navigate(action.path)} className="rounded-[22px] border border-gray-200/90 bg-white p-3 text-left shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition hover:border-orange-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-[#f84525] dark:bg-orange-950/40">{action.icon}</span><strong className="mt-2 block text-xs text-gray-900 dark:text-white">{action.title}</strong><span className="mt-1 block min-h-8 text-[10px] leading-4 text-gray-500">{action.description}</span><span className="mt-2 block rounded-md bg-[#f84525] py-1.5 text-center text-[10px] font-semibold text-white">Open ↗</span></button>)}</section>
    </div>
  );
};

export default HRDashboard;
