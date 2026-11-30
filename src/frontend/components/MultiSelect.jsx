import { useState, useEffect, useRef } from "react";
import { X, Check, ChevronDown } from "lucide-react";
import "./MultiSelect.css";

function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder = "Search..."
}) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const filteredOptions = options.filter((option) =>
    option.toLowerCase().includes(search.toLowerCase())
  );

  function toggleOption(option) {
    console.log("Clicked option:", option);
    console.log("Currently selected:", selected);

    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }

    setSearch("");
  }

  useEffect(() => {
    function handleClickOutside(e) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="multi-select" ref={containerRef}>
      <label className="multi-select-label">{label}</label>

      <div className="multi-select-input">

        <div className="multi-select-tags">
          {selected.map((item) => (
            <span className="multi-select-tag" key={item}>
              {item}

              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => toggleOption(item)}
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>

        <div className="multi-select-search">
          <input
            type="text"
            aria-label={label}
            value={search}
            placeholder={placeholder}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setSearch(e.target.value);
              setIsOpen(true);
            }}
          />

          <button
            type="button"
            aria-label={`Toggle ${label} options`}
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
          >
            <ChevronDown size={18} />
          </button>
        </div>

      </div>

      {isOpen && (
        <div className="multi-select-dropdown">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <button
                type="button"
                key={option}
                className={`multi-select-option ${
                  selected.includes(option) ? "selected" : ""
                }`}
                aria-pressed={selected.includes(option)}
                onClick={() => toggleOption(option)}
              >
                {option}

                {selected.includes(option) && (
                  <Check size={16} />
                )}
              </button>
            ))
          ) : (
            <p className="multi-select-empty">
              No results found.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default MultiSelect;