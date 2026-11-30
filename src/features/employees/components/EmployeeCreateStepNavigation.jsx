import { DynamicButton } from "../../../components/ui/Button";

export const employeeCreateSteps = [
  "Basic details",
  "Employment",
  "Bank details",
  "Addresses",
  "Documents",
  "Checklists",
  "Review",
];

const EmployeeCreateStepNavigation = ({ step, onChange }) => (
  <nav
    aria-label="Employee form steps"
    className="flex gap-1 overflow-x-auto rounded-xl border border-gray-100 bg-white p-2 dark:border-gray-800 dark:bg-gray-900"
  >
    {employeeCreateSteps.map((label, index) => {
      const currentStep = index + 1;
      const active = step === currentStep;
      return (
        <DynamicButton
          type="button"
          key={label}
          variant="unstyled"
          size="none"
          shape="rounded"
          aria-current={active ? "step" : undefined}
          onClick={() => onChange(currentStep)}
          className={`min-w-[125px] flex-1 flex-col border px-3 py-3 text-xs font-semibold ${active ? "border-[#f84525] bg-[#fff1ed] text-[#f84525]" : "border-gray-200 bg-white text-gray-600 hover:bg-[#fff1ed] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"}`}
        >
          <span
            aria-hidden="true"
            className={`mb-1 flex h-7 w-7 items-center justify-center rounded-full ${active ? "bg-[#f84525] text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}
          >
            {currentStep}
          </span>
          {label}
        </DynamicButton>
      );
    })}
  </nav>
);

export default EmployeeCreateStepNavigation;
