import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiChevronDown, FiSearch, FiX } from "react-icons/fi";
import { DynamicButton } from "../Button";
import { DynamicInput } from "../Input";

const normalizeOption = (option) =>
  typeof option === "string"
    ? { label: option, value: option }
    : {
        label: option.label || option.name || option.value || "",
        value: option.value || option.name || option.label || "",
      };

const CustomDropdown = ({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Select",
  disabled = false,
  required = false,
  searchable = false,
  error = "",
  className = "",
  labelClassName = "",
  buttonClassName = "",
  compact = false,
  placement = "bottom",
  showPlaceholder = true,
  portalMenu = true,
}) => {
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [portalStyle, setPortalStyle] = useState(null);
  const controlId = useId();

  const normalizedOptions = useMemo(() => options.map(normalizeOption), [options]);
  const selectedOption = normalizedOptions.find((option) => String(option.value) === String(value));
  const displayValue = selectedOption?.label || value || "";

  const filteredOptions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return normalizedOptions;
    return normalizedOptions.filter((option) =>
      String(option.label || option.value)
        .toLowerCase()
        .includes(term)
    );
  }, [normalizedOptions, search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!wrapperRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open || !portalMenu) return undefined;
    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const viewportPadding = 8;
      const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - viewportPadding);
      const spaceAbove = Math.max(0, rect.top - viewportPadding);
      const desiredHeight = Math.min(
        480,
        (filteredOptions.length + (showPlaceholder ? 1 : 0)) * 36 + (searchable ? 54 : 8)
      );
      const openAbove =
        placement === "top"
          ? spaceAbove >= Math.min(desiredHeight, 160) || spaceAbove > spaceBelow
          : spaceBelow < Math.min(desiredHeight, 300) && spaceAbove > spaceBelow;
      const availableHeight = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(80, Math.min(480, availableHeight));
      const width = Math.min(rect.width, window.innerWidth - viewportPadding * 2);
      const left = Math.max(
        viewportPadding,
        Math.min(rect.left, window.innerWidth - width - viewportPadding)
      );
      setPortalStyle({
        position: "fixed",
        left,
        width,
        maxHeight,
        ...(openAbove ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, placement, portalMenu, filteredOptions.length, searchable, showPlaceholder]);

  useEffect(() => {
    if (open && searchable) {
      window.setTimeout(() => searchRef.current?.focus(), 0);
    }
  }, [open, searchable]);

  const selectOption = (nextValue) => {
    onChange?.(nextValue);
    setOpen(false);
    setSearch("");
  };

  const menuOptions = (
    <>
      {showPlaceholder && (
        <DynamicButton
          type="button"
          variant="unstyled"
          size="none"
          shape="none"
          onClick={() => selectOption("")}
          style={{ justifyContent: "flex-start", textAlign: "left" }}
          className={`flex w-full justify-start whitespace-normal px-3 py-2 text-left text-sm hover:bg-[#fff5f3] hover:text-[#f84525] dark:hover:bg-orange-950/40 ${!value ? "bg-[#fff5f3] font-semibold text-[#f84525] dark:bg-orange-950/40 dark:text-orange-300" : "text-gray-500 dark:text-gray-400"}`}
        >
          {placeholder}
        </DynamicButton>
      )}
      {filteredOptions.length === 0 ? (
        <p className="px-3 py-3 text-sm text-gray-500 dark:text-gray-400">No options found</p>
      ) : (
        filteredOptions.map((option) => (
          <DynamicButton
            key={option.value}
            type="button"
            variant="unstyled"
            size="none"
            shape="none"
            onClick={() => selectOption(option.value)}
            style={{ justifyContent: "flex-start", textAlign: "left" }}
            className={`flex w-full justify-start whitespace-normal px-3 py-2 text-left text-sm hover:bg-[#fff5f3] hover:text-[#f84525] dark:hover:bg-orange-950/40 ${String(value) === String(option.value) ? "bg-[#fff5f3] font-semibold text-[#f84525] dark:bg-orange-950/40 dark:text-orange-300" : "text-gray-700 dark:text-gray-200"}`}
            role="option"
            aria-selected={String(value) === String(option.value)}
          >
            {option.label}
          </DynamicButton>
        ))
      )}
    </>
  );

  const menuContent = (
    <>
      {searchable && (
        <div className="relative border-b border-gray-100 p-2 dark:border-gray-700">
          <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
          <DynamicInput
            unwrapped
            ref={searchRef}
            size="sm"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{ paddingLeft: "2.25rem" }}
            aria-label="Search options"
            inputClassName="w-full rounded-sm border border-gray-200 py-2 pl-9 pr-8 text-sm focus:border-[#f84525] focus:ring-2 focus:ring-[#f84525]/10"
            placeholder="Search"
          />
          {search && (
            <DynamicButton
              type="button"
              variant="unstyled"
              size="icon"
              onClick={() => setSearch("")}
              className="absolute right-4 top-1/2 h-7 w-7 min-h-0 -translate-y-1/2 rounded-sm p-1 text-gray-400 hover:text-gray-700"
              aria-label="Clear search"
            >
              <FiX />
            </DynamicButton>
          )}
        </div>
      )}
      <div
        className="overflow-y-auto py-1"
        style={{
          maxHeight: portalMenu
            ? portalStyle
              ? Math.max(64, portalStyle.maxHeight - (searchable ? 54 : 0))
              : 360
            : "30rem",
        }}
        role="listbox"
      >
        {menuOptions}
      </div>
    </>
  );

  return (
    <div
      ref={wrapperRef}
      className={`relative flex min-w-0 flex-col ${compact ? "inline-flex items-center gap-2" : ""} ${className}`}
    >
      {label ? (
        <label
          id={`${controlId}-label`}
          htmlFor={`${controlId}-trigger`}
          className={`text-sm font-medium text-gray-700 dark:text-gray-200 ${labelClassName}`}
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      ) : null}
      <div className="relative mt-1">
        <DynamicButton
          ref={buttonRef}
          id={`${controlId}-trigger`}
          type="button"
          disabled={disabled}
          onClick={() => setOpen((current) => !current)}
          variant="unstyled"
          size="none"
          shape="square"
          className={`flex w-full min-w-0 items-center justify-between gap-2 text-left text-sm font-normal transition-colors ${
            compact ? "min-w-[72px]" : ""
          } ${buttonClassName}`}
          style={{
            height: "40px",
            minHeight: "40px",
            padding: "8px 12px",
            border: error ? "1px solid #ef4444" : "1px solid #d1d5db",
            borderRadius: "2px",
            backgroundColor: disabled ? "#f3f4f6" : "#ffffff",
            color: "#111827",
            boxSizing: "border-box",
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={label ? `${controlId}-label` : undefined}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${controlId}-error` : undefined}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              setSearch("");
            } else if (event.key === "ArrowDown" && !open) {
              event.preventDefault();
              setOpen(true);
            }
          }}
        >
          <span
            className={`min-w-0 truncate ${
              displayValue ? "text-gray-900 dark:text-gray-100" : "text-gray-400"
            }`}
          >
            {displayValue || placeholder}
          </span>

          <FiChevronDown className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </DynamicButton>
      </div>

      {open &&
        !disabled &&
        (portalMenu ? (
          createPortal(
            <div
              ref={menuRef}
              style={portalStyle || { visibility: "hidden" }}
              className="z-[160] overflow-hidden rounded-sm border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800"
            >
              {menuContent}
            </div>,
            document.body
          )
        ) : (
          <div
            ref={menuRef}
            className={`absolute z-50 overflow-hidden rounded-sm border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800 ${compact ? "right-0 min-w-full" : "left-0 right-0"} ${placement === "top" ? "bottom-full mb-1" : "top-full mt-1"}`}
          >
            {menuContent}
          </div>
        ))}
      {error ? (
        <span id={`${controlId}-error`} className="mt-1 block text-xs text-red-500" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
};

export default CustomDropdown;
