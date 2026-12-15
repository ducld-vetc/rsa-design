import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { vehicleKey } from './vehicleMaster';

interface SearchableComboboxProps {
  value: string;
  options: string[];
  /** Gọi khi chọn trong danh sách, hoặc khi rời ô với giá trị gõ tay khác giá trị cũ. */
  onCommit: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  readOnly?: boolean;
  emptyText?: string;
}

/** Ô chọn có tìm kiếm, vẫn cho nhập tay giá trị ngoài danh sách. */
const SearchableCombobox: React.FC<SearchableComboboxProps> = ({
  value,
  options,
  onCommit,
  ariaLabel,
  placeholder,
  readOnly = false,
  emptyText = 'Không có trong danh mục, có thể nhập tay',
}) => {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  /** null = chưa gõ gì, đang hiển thị value. */
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(-1);

  const search = vehicleKey(query ?? '');
  const matches = search
    ? options
        .filter((option) => vehicleKey(option).includes(search))
        .sort((a, b) => Number(vehicleKey(b).startsWith(search)) - Number(vehicleKey(a).startsWith(search)))
    : options;

  useEffect(() => {
    if (open && active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const close = () => {
    setOpen(false);
    setQuery(null);
    setActive(-1);
  };

  const commit = (next: string) => {
    close();
    if (next !== value) onCommit(next);
  };

  const commitTyped = () => {
    if (query === null) return close();
    const typed = query.trim();
    commit(options.find((option) => vehicleKey(option) === vehicleKey(typed)) ?? typed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (!matches.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((prev) => (prev < 0 ? (step > 0 ? 0 : matches.length - 1) : (prev + step + matches.length) % matches.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && active >= 0 && matches[active]) commit(matches[active]);
      else commitTyped();
    } else if (e.key === 'Escape') {
      close();
    }
  };

  return (
    <div className="relative min-w-0 w-full">
      <input
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={query ?? value}
        readOnly={readOnly}
        placeholder={placeholder}
        onFocus={(e) => {
          if (readOnly) return;
          e.target.select();
          setOpen(true);
        }}
        onClick={(e) => {
          // Đang đóng mà vẫn giữ focus (vừa chọn xong): bôi đen để gõ là thay giá trị cũ
          if (readOnly || open) return;
          e.currentTarget.select();
          setOpen(true);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onBlur={commitTyped}
        className={`w-full border rounded px-3 py-1.5 pr-7 text-xs font-bold outline-none focus:border-vetc-green transition-all ${
          readOnly ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-100' : 'bg-white'
        }`}
      />
      <ChevronDown size={12} className="pointer-events-none absolute right-2 top-2.5 text-gray-400" />
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          // Giữ focus ở input để blur không chạy trước click
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full min-w-[180px] overflow-y-auto rounded border border-gray-200 bg-white py-1 shadow-lg"
        >
          {matches.map((option, index) => (
            <li
              key={option}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={vehicleKey(option) === vehicleKey(value)}
              onMouseEnter={() => setActive(index)}
              onClick={() => commit(option)}
              className={`cursor-pointer px-3 py-1.5 text-xs ${index === active ? 'bg-green-50' : ''} ${
                vehicleKey(option) === vehicleKey(value) ? 'font-bold text-vetc-green' : 'text-gray-700'
              }`}
            >
              {option}
            </li>
          ))}
          {!matches.length && <li className="px-3 py-2 text-[11px] text-gray-500">{emptyText}</li>}
        </ul>
      )}
    </div>
  );
};

export default SearchableCombobox;
