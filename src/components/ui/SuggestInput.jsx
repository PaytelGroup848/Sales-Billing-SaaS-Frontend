import { useState, useRef, useEffect } from "react";

export const SuggestInput = ({
  label,
  name,
  value,
  onChange, 
  suggestions = [], 
  loading = false,
  placeholder,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        name={name}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        className="h-[42px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
      />

      {open && (loading || suggestions.length > 0) && (
        <ul className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          {loading && (
            <li className="px-3 py-2 text-xs text-gray-400">Searching...</li>
          )}
          {suggestions.map((s) => (
            <li
              key={s.value}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(s.value, s);
                setOpen(false);
              }}
              className="cursor-pointer px-3 py-2 text-sm hover:bg-indigo-50"
            >
              <span className="font-semibold text-gray-900">{s.value}</span>
              {s.label && <span className="ml-2 text-gray-500">{s.label}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
