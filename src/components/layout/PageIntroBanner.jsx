/** Shared responsive page title, description, and action banner. */
export const PageIntroBanner = ({ title, description, actions, className = "" }) => (
  <header
    className={`flex min-w-0 flex-col gap-3 rounded-sm border border-[#f4e9e6] bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between sm:p-4 ${className}`}
  >
    <div className="min-w-0">
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">{title}</h1>
      {description && (
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
      )}
    </div>
    {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
  </header>
);

export const PageHeader = PageIntroBanner;
export default PageIntroBanner;
