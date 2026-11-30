// Variant classes keep the established Scan2Hire button colors in one place.
export const buttonVariants = {
  primary:
    "border border-[#f84525] bg-[#f84525] text-white hover:border-[#d93a1e] hover:bg-[#d93a1e]",
  secondary: "border border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200",
  danger: "border border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700",
  success:
    "border border-green-600 bg-green-600 text-white hover:border-green-700 hover:bg-green-700",
  tableAction:
    "border border-blue-500 bg-blue-500 text-white hover:border-blue-600 hover:bg-blue-600",
  outline: "border border-[#f84525] bg-white text-[#f84525] hover:bg-[#fff5f3]",
  field:
    "border border-gray-300 bg-white text-gray-900 hover:border-gray-400 focus:border-[#f84525] focus:ring-2 focus:ring-[#f84525]/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100",
  ghost:
    "border border-transparent bg-transparent text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800",
  link: "border-0 bg-transparent p-0 text-[#f84525] hover:underline",
  unstyled: "border-0 bg-transparent p-0 text-current shadow-none",
};

export default buttonVariants;
