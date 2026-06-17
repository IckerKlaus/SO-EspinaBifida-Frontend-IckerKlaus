import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { normalizeForSearch } from "@lib/searchText";

export interface SearchableSelectProps<T> {
  /** Lista completa de opciones (se filtran en cliente). */
  items: T[];
  /** Clave actualmente seleccionada, o null. */
  value: string | number | null;
  /** Notifica el cambio de selección. */
  onChange: (value: string | number | null, item: T | null) => void;
  /** Clave única estable de cada item. */
  getKey: (item: T) => string | number;
  /** Etiqueta principal mostrada en la lista y al seleccionar. */
  getLabel: (item: T) => string;
  /** Etiqueta secundaria (gris) bajo la principal. */
  getSublabel?: (item: T) => string | null | undefined;
  /** Texto sobre el que se filtra en vivo. Por defecto la etiqueta + sublabel. */
  getSearchText?: (item: T) => string;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  /** Texto cuando no hay coincidencias. */
  emptyText?: string;
  /** Muestra una "x" para limpiar la selección. */
  allowClear?: boolean;
  className?: string;
  id?: string;
}

/**
 * Combobox buscable y accesible: carga todas las opciones, muestra una lista
 * desplazable acotada y filtra en vivo (insensible a acentos) conforme se
 * escribe. Navegable con teclado (flechas, Enter, Esc).
 */
export default function SearchableSelect<T>({
  items,
  value,
  onChange,
  getKey,
  getLabel,
  getSublabel,
  getSearchText,
  placeholder = "Buscar…",
  disabled = false,
  loading = false,
  emptyText = "Sin coincidencias.",
  allowClear = false,
  className = "",
  id,
}: SearchableSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const selected = useMemo(
    () => items.find((it) => String(getKey(it)) === String(value)) ?? null,
    [items, value, getKey],
  );

  const searchTextOf = useMemo(
    () =>
      getSearchText ??
      ((it: T) => `${getLabel(it)} ${getSublabel ? (getSublabel(it) ?? "") : ""}`),
    [getSearchText, getLabel, getSublabel],
  );

  const filtered = useMemo(() => {
    const q = normalizeForSearch(query);
    if (!q) return items;
    return items.filter((it) => normalizeForSearch(searchTextOf(it)).includes(q));
  }, [items, query, searchTextOf]);

  // Cierra al hacer clic fuera.
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  // Mantiene visible la opción activa al navegar con teclado.
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.children[activeIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  function openList() {
    if (disabled) return;
    setOpen(true);
    setActiveIndex(0);
  }

  function selectItem(it: T) {
    onChange(getKey(it), it);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      openList();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const it = filtered[activeIndex];
      if (it) selectItem(it);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  }

  const inputValue = open ? query : (selected ? getLabel(selected) : "");

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-aebnl-text-muted pointer-events-none"
        />
        <input
          id={id}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={id ? `${id}-listbox` : undefined}
          aria-activedescendant={
            id && open && filtered[activeIndex] ? `${id}-opt-${activeIndex}` : undefined
          }
          autoComplete="off"
          disabled={disabled}
          className="w-full border-2 border-aebnl-border rounded-xl pl-9 pr-9 py-2 outline-none focus:border-aebnl-primary-light disabled:opacity-60 disabled:cursor-not-allowed"
          placeholder={loading ? "Cargando…" : placeholder}
          value={inputValue}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={openList}
          onClick={openList}
          onKeyDown={handleKeyDown}
        />
        {allowClear && selected && !open ? (
          <button
            type="button"
            aria-label="Limpiar selección"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-aebnl-text-muted hover:text-aebnl-primary"
            onClick={() => onChange(null, null)}
          >
            <X size={16} />
          </button>
        ) : (
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-aebnl-text-muted pointer-events-none"
          />
        )}
      </div>

      {open && (
        <ul
          id={id ? `${id}-listbox` : undefined}
          ref={listRef}
          role="listbox"
          className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border-2 border-aebnl-border bg-white shadow-xl"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-aebnl-text-muted">{emptyText}</li>
          ) : (
            filtered.map((it, idx) => {
              const key = getKey(it);
              const isSelected = String(key) === String(value);
              const isActive = idx === activeIndex;
              const sub = getSublabel ? getSublabel(it) : null;
              return (
                <li
                  key={key}
                  id={id ? `${id}-opt-${idx}` : undefined}
                  role="option"
                  aria-selected={isSelected}
                  className={`px-3 py-2 cursor-pointer text-sm ${
                    isActive ? "bg-aebnl-accent-soft" : ""
                  } ${isSelected ? "font-semibold text-aebnl-primary" : ""}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectItem(it);
                  }}
                >
                  <div className="truncate">{getLabel(it)}</div>
                  {sub ? (
                    <div className="text-xs text-aebnl-text-muted truncate">{sub}</div>
                  ) : null}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
