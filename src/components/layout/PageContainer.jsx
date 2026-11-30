const widths = {
  full: "max-w-none",
  5: "max-w-5xl",
  6: "max-w-6xl",
  7: "max-w-7xl",
};

/** Consistent responsive width and horizontal page padding for route content. */
const PageContainer = ({
  as: Element = "div",
  width = "full",
  padded = true,
  children,
  className = "",
  ...props
}) => (
  <Element
    className={`mx-auto w-full min-w-0 ${padded ? "px-2 py-3 sm:px-4 lg:px-5" : ""} ${widths[width] || widths.full} ${className}`}
    {...props}
  >
    {children}
  </Element>
);

export default PageContainer;
