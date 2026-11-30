import CalendarPicker from "../../../components/ui/CalendarPicker/CalendarPicker";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";
import { DynamicButton } from "../../../components/ui/Button";
import { SectionCard } from "../../../components/ui/ReusableCards";

const LeaveReportFilters = ({
  selectedDate,
  setSelectedDate,
  selectedEmployeeId,
  setSelectedEmployeeId,
  status,
  setStatus,
  employees,
}) => (
  <SectionCard className="overflow-visible">
    <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <CalendarPicker
        value={selectedDate}
        onChange={setSelectedDate}
        label="Date"
        labelClassName="text-sm font-medium text-gray-700 dark:text-gray-200"
        timeZone="Asia/Kolkata"
      />
      <CustomDropdown
        label="Employee"
        labelClassName="text-sm font-medium text-gray-700 dark:text-gray-200"
        buttonClassName="min-h-10"
        value={selectedEmployeeId}
        onChange={setSelectedEmployeeId}
        placeholder="All employees"
        options={employees.map((employee) => ({
          value: employee._id,
          label: `${employee.employeeId || "-"} - ${employee.name || "Unnamed employee"}`,
        }))}
        searchable
      />
      <CustomDropdown
        label="Status"
        labelClassName="text-sm font-medium text-gray-700 dark:text-gray-200"
        buttonClassName="min-h-10"
        value={status}
        onChange={setStatus}
        placeholder="All statuses"
        options={[
          { value: "pending", label: "Pending" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
        ]}
      />
      <DynamicButton
        type="button"
        variant="secondary"
        onClick={() => setSelectedDate("")}
        disabled={!selectedDate}
        className="min-h-10 w-full"
      >
        Clear date
      </DynamicButton>
    </div>
  </SectionCard>
);

export default LeaveReportFilters;
