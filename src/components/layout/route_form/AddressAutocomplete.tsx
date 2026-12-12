import { useEffect, useRef, useState } from "react";
import type { AddressSuggestResponse } from "../../../types/addressSuggest";
import { fetchAddressSuggestions } from "../../../api/address-suggest-api";
import "./AddressAutocomplete.css";

type Props = {
    id: string;
    value: string;
    placeholder?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
    onSelect: (item: AddressSuggestResponse) => void;
};

export default function AddressAutocomplete({
    id,
    value,
    placeholder,
    disabled = false,
    onChange,
    onSelect,
}: Props) {
    const [suggestions, setSuggestions] = useState<AddressSuggestResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const query = value.trim();

        setSuggestions([]);
        setActiveIndex(-1);
        setError(null);

        if (query.length < 3 || disabled) {
            setLoading(false);
            setIsOpen(false);
            return;
        }

        const controller = new AbortController();

        const timer = window.setTimeout(async () => {
            setLoading(true);

            try {
                const data = await fetchAddressSuggestions(
                    query,
                    controller.signal
                );

                setSuggestions(data);
                setIsOpen(data.length > 0);
            } catch (e) {
                if (controller.signal.aborted) return;

                setSuggestions([]);
                setIsOpen(false);
                setError(
                    e instanceof Error
                        ? e.message
                        : "住所候補を取得できませんでした"
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 500);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [value, disabled]);

    useEffect(() => {
        function handleOutsideClick(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    function handleSelect(item: AddressSuggestResponse) {
        onSelect(item);
        setSuggestions([]);
        setIsOpen(false);
        setActiveIndex(-1);
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (!isOpen || suggestions.length === 0) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) =>
                prev < suggestions.length - 1 ? prev + 1 : 0
            );
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) =>
                prev > 0 ? prev - 1 : suggestions.length - 1
            );
        }

        if (e.key === "Enter" && activeIndex >= 0) {
            e.preventDefault();
            handleSelect(suggestions[activeIndex]);
        }

        if (e.key === "Escape") {
            setIsOpen(false);
        }
    }

    return (
        <div className="address-autocomplete" ref={containerRef}>
            <div className="address-autocomplete-input">
                <input
                    id={id}
                    type="text"
                    className="form-control"
                    placeholder={placeholder}
                    value={value}
                    disabled={disabled}
                    autoComplete="off"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={isOpen}
                    aria-controls={`${id}-suggestions`}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setIsOpen(true);
                    }}
                    onFocus={() => {
                        if (suggestions.length > 0) {
                            setIsOpen(true);
                        }
                    }}
                    onKeyDown={handleKeyDown}
                    required
                />

                {loading && (
                    <span className="address-loading">
                        <span
                            className="spinner-border spinner-border-sm"
                            aria-hidden="true"
                        />
                    </span>
                )}
            </div>

            {error && (
                <div className="form-text text-danger">
                    {error}
                </div>
            )}

            {isOpen && suggestions.length > 0 && (
                <ul
                    id={`${id}-suggestions`}
                    className="address-suggestion-list"
                    role="listbox"
                >
                    {suggestions.map((item, index) => (
                        <li
                            key={`${item.place_id ?? item.osm_id ?? index}-${index}`}
                            role="option"
                            aria-selected={activeIndex === index}
                            className={
                                activeIndex === index
                                    ? "address-suggestion-item active"
                                    : "address-suggestion-item"
                            }
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleSelect(item)}
                        >
                            <i className="bi bi-geo-alt me-2"></i>

                            <span>{item.display_name}</span>
                        </li>
                    ))}
                </ul>
            )}

            {isOpen && !loading && suggestions.length === 0 && (
                <div className="address-suggestion-empty">
                    住所候補が見つかりませんでした
                </div>
            )}
        </div>
    );
}