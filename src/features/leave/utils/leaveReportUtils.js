export const formatLeaveDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(value))
    : "-";

export const formatLeaveDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "-";

export const labelizeLeaveValue = (value = "") => value.replace(/_/g, " ");

export const leaveBalanceTypes = [
  { value: "earned_leave", label: "Earned Leave" },
  { value: "sick_leave", label: "Sick Leave" },
  { value: "optional_leave", label: "Optional Leave" },
];
