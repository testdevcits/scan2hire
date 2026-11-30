/* eslint-disable */
import { useApi } from "../../../contexts/ApiContext";
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { FiCheckCircle, FiClock, FiEye, FiFileText, FiTrash2, FiXCircle } from "react-icons/fi";

import { DynamicButton } from "../../../components/ui/Button";
import FilePreviewModal from "../../../components/ui/Modal/FilePreviewModal";
import PageContainer from "../../../components/layout/PageContainer";
import LeaveReportFilters from "../components/LeaveReportFilters";
import EmployeeLeaveBalanceDrawer from "../components/EmployeeLeaveBalanceDrawer";
import {
  formatLeaveDate as formatDate,
  formatLeaveDateTime as formatDateTime,
  labelizeLeaveValue,
  leaveBalanceTypes,
} from "../utils/leaveReportUtils";
import CommonTable from "../../../components/ui/Table/CommonTable";
import { MetricCard, PageHeader, SectionCard } from "../../../components/ui/ReusableCards";
import TableToolbar from "../../../components/ui/Table/TableToolbar";
import { AuthContext } from "../../../contexts/AuthContext";
import { useModal } from "../../../contexts/ModalContext";
import { useToast } from "../../../contexts/ToastContext";

const LeaveReports = () => {
  const { authApi, hrApi } = useApi();
  const toast = useToast();
  const { confirm } = useModal();
  const { user } = useContext(AuthContext);
  const [moduleAccess, setModuleAccess] = useState({});
  const [accessLoaded, setAccessLoaded] = useState(user?.role !== "hr");
  const canView =
    user?.role === "superadmin" ||
    (user?.role === "hr" && Boolean(moduleAccess.leaveReports?.view));
  const canReview =
    user?.role === "superadmin" ||
    (user?.role === "hr" && Boolean(moduleAccess.leaveActions?.edit));
  const canAdjust =
    user?.role === "superadmin" ||
    (user?.role === "hr" && accessLoaded && moduleAccess.leaveActions?.adjust === true);
  const canDelete =
    user?.role === "superadmin" ||
    (user?.role === "hr" && accessLoaded && moduleAccess.leaveActions?.delete === true);
  const [attachmentPreview, setAttachmentPreview] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalItems: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const requestId = useRef(0);
  const [balanceEmployeeId, setBalanceEmployeeId] = useState("");
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [balanceDrawerOpen, setBalanceDrawerOpen] = useState(false);
  const [balanceData, setBalanceData] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [adjustmentType, setAdjustmentType] = useState("earned_leave");
  const [adjustmentDays, setAdjustmentDays] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjustmentSaving, setAdjustmentSaving] = useState(false);

  useEffect(() => {
    if (user?.role !== "hr") return undefined;
    let active = true;
    setAccessLoaded(false);
    authApi
      .getProfile()
      .then((response) => {
        if (active) {
          setModuleAccess(response.data.data?.moduleAccess || {});
          setAccessLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setModuleAccess({});
          setAccessLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [authApi, user?.role]);

  const loadData = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const leavesRes = await hrApi.getLeaves({
        date: selectedDate || undefined,
        employeeId: selectedEmployeeId || undefined,
        status: status || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: pageSize,
      });
      if (currentRequestId !== requestId.current) return;
      const responseLeaves = leavesRes.data.data || [];
      const term = debouncedSearch.trim().toLowerCase();
      const visibleLeaves = responseLeaves.filter((leave) => {
        const employee = leave.employee || {};
        const matchesEmployee =
          !selectedEmployeeId || String(employee._id) === String(selectedEmployeeId);
        const matchesStatus = !status || leave.status === status;
        const from = String(leave.fromDate || "").slice(0, 10);
        const to = String(leave.toDate || leave.fromDate || "").slice(0, 10);
        const matchesDate = !selectedDate || (from <= selectedDate && to >= selectedDate);
        const haystack = [
          employee.name,
          employee.employeeId,
          employee.email,
          leave.type,
          leave.title,
          leave.content,
          leave.reason,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return (
          matchesEmployee && matchesStatus && matchesDate && (!term || haystack.includes(term))
        );
      });
      setLeaves(visibleLeaves);
      const filteredSummary = visibleLeaves.reduce(
        (result, leave) => {
          result.total += 1;
          if (leave.status === "pending") result.pending += 1;
          if (leave.status === "approved") result.approved += 1;
          if (leave.status === "rejected") result.rejected += 1;
          return result;
        },
        { total: 0, pending: 0, approved: 0, rejected: 0 }
      );
      setSummary(filteredSummary);
      setPagination(
        leavesRes.data.pagination || { page: 1, limit: pageSize, totalItems: 0, totalPages: 1 }
      );
    } catch (err) {
      if (currentRequestId !== requestId.current) return;
      const message = err.response?.data?.message || "Unable to load leave reports";
      setLeaves([]);
      setSummary({ total: 0, pending: 0, approved: 0, rejected: 0 });
      setPagination({ page: 1, limit: pageSize, totalItems: 0, totalPages: 1 });
      setError(message);
      toast.error(message);
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, hrApi, page, pageSize, selectedDate, selectedEmployeeId, status, toast]);

  useEffect(() => {
    hrApi
      .getEmployees()
      .then((response) => setEmployees(response.data.data || []))
      .catch((err) => toast.error(err.response?.data?.message || "Unable to load employees"));
  }, [hrApi, toast]);

  useEffect(() => {
    if (!balanceEmployeeId) {
      setBalanceData(null);
      return undefined;
    }
    let active = true;
    setBalanceData(null);
    setBalanceLoading(true);
    hrApi
      .getEmployeeLeaveBalance(balanceEmployeeId)
      .then((response) => {
        if (active) setBalanceData(response.data.data || null);
      })
      .catch((err) => {
        if (active) {
          setBalanceData(null);
          toast.error(err.response?.data?.message || "Unable to load employee leaves");
        }
      })
      .finally(() => {
        if (active) setBalanceLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hrApi, balanceEmployeeId, toast]);

  useEffect(() => {
    if (balanceDrawerOpen || !balanceEmployeeId) return undefined;
    const timer = window.setTimeout(() => setBalanceEmployeeId(""), 300);
    return () => window.clearTimeout(timer);
  }, [balanceDrawerOpen, balanceEmployeeId]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [selectedDate, selectedEmployeeId, status, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const leavePagination = useMemo(
    () => ({
      page: pagination.page,
      pageSize: pagination.limit,
      setPage,
      setPageSize: (nextSize) => {
        setPageSize(Number(nextSize));
        setPage(1);
      },
      totalItems: pagination.totalItems,
      totalPages: pagination.totalPages,
    }),
    [pagination]
  );

  const reviewLeave = async (leaveId, nextStatus) => {
    const leave = leaves.find((item) => item._id === leaveId);
    if (!leave || leave.status !== "pending") return;

    const approved = nextStatus === "approved";
    const confirmation = await confirm({
      title: `${approved ? "Approve" : "Reject"} leave request?`,
      message: `${leave.employee?.name || "This employee"} · ${labelizeLeaveValue(leave.type)} · ${formatLeaveDate(leave.fromDate)} to ${formatLeaveDate(leave.toDate)}. Confirm you want to ${approved ? "approve" : "reject"} this request.`,
      confirmText: approved ? "Approve request" : "Reject request",
      cancelText: "Cancel",
      tone: approved ? "primary" : "danger",
    });
    if (!confirmation) return;

    setUpdatingId(leaveId);
    try {
      await hrApi.reviewLeave(leaveId, { status: nextStatus });
      toast.success(`Leave ${nextStatus}`);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update leave");
    } finally {
      setUpdatingId("");
    }
  };

  const deleteLeave = async (leave = selectedLeave) => {
    if (!canDelete || !leave || updatingId) return;
    const confirmed = await confirm({
      title: "Delete leave request?",
      message: `${leave.employee?.name || "Employee"} · ${leave.title || labelizeLeaveValue(leave.type)} · ${formatLeaveDate(leave.fromDate)} to ${formatLeaveDate(leave.toDate)}. This request will be permanently deleted.`,
      confirmText: "Delete request",
      cancelText: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;
    setUpdatingId(leave._id);
    try {
      await hrApi.deleteLeave(leave._id);
      toast.success("Leave request deleted");
      setLeaves((current) => current.filter((item) => item._id !== leave._id));
      if (selectedLeave?._id === leave._id) closeBalanceModal();
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete leave");
    } finally {
      setUpdatingId("");
    }
  };

  const submitBalanceAdjustment = async (event) => {
    event.preventDefault();
    const days = Number(adjustmentDays);
    if (!balanceEmployeeId || !Number.isFinite(days) || days === 0 || !adjustmentReason.trim()) {
      toast.error("Select an employee, enter a non-zero day adjustment, and add a reason.");
      return;
    }
    const employeeName = balanceData?.employee?.name || "the selected employee";
    const typeLabel =
      leaveBalanceTypes.find((item) => item.value === adjustmentType)?.label || adjustmentType;
    const confirmed = await confirm({
      title: "Confirm leave adjustment",
      message: `${employeeName}: ${days > 0 ? "add" : "deduct"} ${Math.abs(days)} day(s) from ${typeLabel}? Reason: ${adjustmentReason.trim()}`,
      confirmText: "Save adjustment",
      cancelText: "Cancel",
      tone: days < 0 ? "danger" : "primary",
    });
    if (!confirmed) return;

    setAdjustmentSaving(true);
    try {
      const response = await hrApi.adjustEmployeeLeaveBalance(balanceEmployeeId, {
        type: adjustmentType,
        days,
        reason: adjustmentReason.trim(),
      });
      setBalanceData(response.data.data || null);
      setAdjustmentDays("");
      setAdjustmentReason("");
      toast.success("Employee leaves adjusted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to adjust employee leaves");
    } finally {
      setAdjustmentSaving(false);
    }
  };

  const resetFilters = () => {
    setSelectedDate("");
    setSelectedEmployeeId("");
    setStatus("");
    setSearch("");
    setPage(1);
  };

  const openBalanceModal = (leave) => {
    const employeeId = leave.employee?._id || "";
    if (!employeeId) {
      toast.error("Employee information is unavailable for this leave request.");
      return;
    }
    setAdjustmentType("earned_leave");
    setAdjustmentDays("");
    setAdjustmentReason("");
    setBalanceDrawerOpen(false);
    setSelectedLeave(leave);
    setBalanceEmployeeId(employeeId);
    window.requestAnimationFrame(() => setBalanceDrawerOpen(true));
  };

  const closeBalanceModal = () => {
    if (adjustmentSaving) return;
    setBalanceDrawerOpen(false);
    setAdjustmentDays("");
    setAdjustmentReason("");
    setSelectedLeave(null);
  };

  const columns = [
    {
      accessor: "employeeId",
      header: "Employee ID",
      render: (_, leave) => leave.employee?.employeeId || "-",
    },
    {
      accessor: "employee",
      header: "Employee",
      render: (_, leave) => (
        <div className="min-w-32">
          <p className="font-semibold text-gray-900 dark:text-gray-100">
            {leave.employee?.name || "N/A"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{leave.employee?.email || "-"}</p>
        </div>
      ),
    },
    {
      accessor: "type",
      header: "Leave Type",
      render: (value) => <span className="capitalize">{labelizeLeaveValue(value)}</span>,
    },
    { accessor: "title", header: "Title", render: (value) => value || "Leave Request" },
    { accessor: "fromDate", header: "From", render: formatDate },
    { accessor: "toDate", header: "To", render: formatDate },
    { accessor: "createdAt", header: "Requested", render: formatDateTime },
    {
      accessor: "content",
      header: "Reason",
      render: (value, leave) => (
        <span className="line-clamp-3 min-w-40">{value || leave.reason || "-"}</span>
      ),
    },
    {
      accessor: "attachment",
      header: "Attachment",
      render: (attachment) =>
        attachment?.url ? (
          <button
            type="button"
            onClick={() => setAttachmentPreview(attachment)}
            className="font-medium text-[#f84525] underline"
          >
            View
          </button>
        ) : (
          "-"
        ),
    },
    {
      accessor: "status",
      header: "Status",
      render: (value) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
            value === "approved"
              ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300"
              : value === "rejected"
                ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
          }`}
        >
          {value || "Unknown"}
        </span>
      ),
    },
  ];
  const actions = canView
    ? [
        {
          key: "leaves",
          label: "View employee leaves",
          icon: <FiEye className="h-4 w-4" />,
          iconOnly: true,
          title: "View employee leaves",
          onClick: openBalanceModal,
          className:
            "border-0 bg-transparent text-[#d93a1e] hover:bg-orange-50 dark:text-orange-300 dark:hover:bg-orange-950/30",
        },
        ...(canDelete
          ? [
              {
                key: "delete",
                label: "Delete leave request",
                icon: <FiTrash2 className="h-4 w-4" />,
                iconOnly: true,
                title: "Delete leave request",
                onClick: (leave) => deleteLeave(leave),
                disabled: () => Boolean(updatingId),
                className: "border-0 bg-transparent text-red-600 hover:bg-red-50",
              },
            ]
          : []),
      ]
    : undefined;

  return (
    <PageContainer className="space-y-3 sm:space-y-4">
      <FilePreviewModal
        title="Leave Attachment"
        url={attachmentPreview?.url}
        mimeType={attachmentPreview?.type}
        onClose={() => setAttachmentPreview(null)}
      />
      <PageHeader
        title="Leave Reports"
        description="Review employee leave requests by date, employee, and status."
        actions={
          <DynamicButton
            text="Reset filters"
            variant="secondary"
            onClick={resetFilters}
            className="min-h-10 whitespace-nowrap"
          />
        }
      />

      <LeaveReportFilters
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        selectedEmployeeId={selectedEmployeeId}
        setSelectedEmployeeId={setSelectedEmployeeId}
        status={status}
        setStatus={setStatus}
        employees={employees}
      />

      <EmployeeLeaveBalanceDrawer
        open={balanceDrawerOpen}
        employeeId={balanceEmployeeId}
        balanceData={balanceData}
        employeeName={
          balanceData?.employee?.name ||
          leaves.find((leave) => leave.employee?._id === balanceEmployeeId)?.employee?.name
        }
        selectedLeave={selectedLeave}
        balanceLoading={balanceLoading}
        canAdjust={canAdjust}
        adjustmentType={adjustmentType}
        setAdjustmentType={setAdjustmentType}
        adjustmentDays={adjustmentDays}
        setAdjustmentDays={setAdjustmentDays}
        adjustmentReason={adjustmentReason}
        setAdjustmentReason={setAdjustmentReason}
        adjustmentSaving={adjustmentSaving}
        onSubmitAdjustment={submitBalanceAdjustment}
        canReview={canReview}
        canDelete={canDelete}
        updatingId={updatingId}
        onReview={reviewLeave}
        onDelete={deleteLeave}
        onClose={closeBalanceModal}
      />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Requests", value: summary.total, icon: <FiFileText /> },
          {
            label: "Pending",
            value: summary.pending,
            icon: <FiClock />,
            iconClassName: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
          },
          {
            label: "Approved",
            value: summary.approved,
            icon: <FiCheckCircle />,
            iconClassName: "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-300",
          },
          {
            label: "Rejected",
            value: summary.rejected,
            icon: <FiXCircle />,
            iconClassName: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300",
          },
        ].map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <SectionCard
        title="Leave Requests"
        subtitle={
          selectedDate
            ? `Requests overlapping ${formatLeaveDate(selectedDate)}.`
            : "All leave requests matching the selected filters."
        }
      >
        <CommonTable
          columns={columns}
          data={leaves}
          actions={actions}
          actionsLayout="row"
          pagination={leavePagination}
          loading={loading}
          error={error}
          errorAction={<DynamicButton text="Retry" onClick={loadData} className="!py-1.5" />}
          emptyText="No leave requests match the selected filters."
          toolbar={
            <TableToolbar
              value={search}
              onChange={setSearch}
              label="Search leave requests"
              placeholder="Employee, ID, leave type, title..."
              summary={`${pagination.totalItems} request${pagination.totalItems === 1 ? "" : "s"}`}
              loading={loading}
              loadingText="Updating..."
            />
          }
        />
      </SectionCard>
    </PageContainer>
  );
};

export default LeaveReports;
