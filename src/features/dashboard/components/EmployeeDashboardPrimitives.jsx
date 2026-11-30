import { SectionCard } from "../../../components/ui/ReusableCards";

// ---- shared dashboard shell pieces --------------------------------------

export const Card = ({ className = "", children }) => (
  <SectionCard className={`!rounded-lg ${className}`} contentClassName="!p-0">
    {children}
  </SectionCard>
);

export const CardHeader = ({ title, subtitle, action }) => (
  <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3 flex-shrink-0">
    <div>
      <h2 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{title}</h2>
      {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

// KPI tile with an icon chip — the "dashboard" look
export const Kpi = ({ icon, label, value, tone = "brand" }) => {
  const tones = {
    brand: "bg-[#fff5f3] text-[#f84525] dark:bg-[#2a1712]",
    dark: "bg-gray-900 text-white dark:bg-black",
    neutral: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200",
  };
  return (
    <Card className="group relative min-w-0 overflow-hidden p-4 flex items-center gap-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <span className="absolute inset-y-0 left-0 w-1 bg-[#f84525] opacity-70" />
      <span
        className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${tones[tone]}`}
      >
        {icon}
      </span>
      <div className="min-w-0 pl-1">
        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 truncate">
          {label}
        </p>
        <p className="text-xl font-bold text-gray-900 dark:text-gray-100 tabular-nums truncate">
          {value}
        </p>
      </div>
    </Card>
  );
};

// A card whose body scrolls internally so the page shell never has to
export const ScrollCard = ({ title, subtitle, action, children, className = "" }) => (
  <SectionCard
    title={title}
    subtitle={subtitle}
    action={action}
    className={`!rounded-lg flex min-h-0 flex-col ${className}`}
    contentClassName="!min-h-0 !flex-1 !overflow-y-auto !p-0"
  >
    {children}
  </SectionCard>
);

export const StatusPill = ({ runningBreak, dayStarted, dayEnded }) => {
  const cls = runningBreak
    ? "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800"
    : dayStarted && !dayEnded
      ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800"
      : dayEnded
        ? "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700"
        : "bg-[#fff5f3] text-[#f84525] border-[#ffd8cf] dark:bg-[#2a1712] dark:border-[#5c2c1f]";
  const label = runningBreak
    ? "On Break"
    : dayStarted && !dayEnded
      ? "Working"
      : dayEnded
        ? "Work Ended"
        : "Not Started";
  return (
    <span
      className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize w-fit border ${cls}`}
    >
      {label}
    </span>
  );
};
