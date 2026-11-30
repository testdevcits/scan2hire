import { FiEdit2, FiEye, FiTrash2 } from "react-icons/fi";
import { DynamicButton } from "../../../components/ui/Button";

const iconButtonClassName =
  "h-9 w-9 min-h-9 min-w-9 !p-0 text-gray-600 hover:border-[#f84525] hover:text-[#f84525] dark:border-gray-700 dark:text-gray-300";

const EmployeeRowActions = ({
  employee,
  canEdit,
  canDelete,
  deleting,
  onView,
  onEdit,
  onDelete,
}) => (
  <div className="flex items-center gap-2">
    <DynamicButton
      type="button"
      variant="unstyled"
      size="icon"
      title="View employee"
      aria-label={`View ${employee.name || "employee"}`}
      onClick={() => onView(employee)}
      className={iconButtonClassName}
    >
      <FiEye aria-hidden="true" />
    </DynamicButton>
    {canEdit && (
      <DynamicButton
        type="button"
        variant="unstyled"
        size="icon"
        title="Edit employee"
        aria-label={`Edit ${employee.name || "employee"}`}
        onClick={() => onEdit(employee)}
        className={iconButtonClassName}
      >
        <FiEdit2 aria-hidden="true" />
      </DynamicButton>
    )}
    {canDelete && !employee.isHrAccount && (
      <DynamicButton
        type="button"
        variant="unstyled"
        size="icon"
        title="Delete employee"
        aria-label={`Delete ${employee.name || "employee"}`}
        disabled={deleting}
        onClick={() => onDelete(employee)}
        className="h-9 w-9 min-h-9 min-w-9 !p-0 border-red-200 text-red-600 hover:border-red-500 hover:text-red-700 disabled:opacity-50"
      >
        <FiTrash2 aria-hidden="true" />
      </DynamicButton>
    )}
  </div>
);

export default EmployeeRowActions;
