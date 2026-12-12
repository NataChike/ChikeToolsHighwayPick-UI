import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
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

    // 検索結果の古いレスポンスを無視するためのID
    const requestIdRef = useRef(0);

    // ---------------------------------
    // Nominatimサジェスト検索
    // ---------------------------------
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
        const requestId = ++requestIdRef.current;

        const timer = window.setTimeout(async () => {
            setLoading(true);

            try {
                const data = await fetchAddressSuggestions(
                    query,
                    controller.signal
                );

                // 古いリクエストの結果は反映しない
                if (requestId !== requestIdRef.current) {
                    return;
                }

                setSuggestions(data);
                setIsOpen(true);

            } catch (e) {
                if (
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                setSuggestions([]);
                setIsOpen(true);

                setError(
                    e instanceof Error
                        ? e.message
                        : "住所候補を取得できませんでした"
                );

            } finally {
                if (
                    !controller.signal.aborted &&
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                }
            }
        }, 500);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [value, disabled]);

    // ---------------------------------
    // コンポーネント外クリック
    // ---------------------------------
    useEffect(() => {
        function handleOutsideClick(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
                setActiveIndex(-1);
            }
        }

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    // ---------------------------------
    // 候補選択
    // ---------------------------------
    function handleSelect(item: AddressSuggestResponse) {
        // 検索中のリクエストを無効化
        requestIdRef.current++;

        setSuggestions([]);
        setIsOpen(false);
        setActiveIndex(-1);
        setLoading(false);
        setError(null);

        // 親コンポーネントに住所・座標を通知
        onSelect(item);
    }

    // ---------------------------------
    // キーボード操作
    // ---------------------------------
    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "ArrowDown" && suggestions.length > 0) {
            e.preventDefault();
            setIsOpen(true);

            setActiveIndex((prev) =>
                prev < suggestions.length - 1 ? prev + 1 : 0
            );

            return;
        }

        if (e.key === "ArrowUp" && suggestions.length > 0) {
            e.preventDefault();
            setIsOpen(true);

            setActiveIndex((prev) =>
                prev > 0 ? prev - 1 : suggestions.length - 1
            );

            return;
        }

        if (e.key === "Enter") {
            if (isOpen && activeIndex >= 0) {
                e.preventDefault();
                handleSelect(suggestions[activeIndex]);
            } else {
                // 候補を選択していない状態でのEnter検索を防止
                e.preventDefault();
            }

            return;
        }

        if (e.key === "Escape") {
            setIsOpen(false);
            setActiveIndex(-1);
        }
    }

    // ---------------------------------
    // JSX
    // ---------------------------------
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
                    aria-activedescendant={
                        activeIndex >= 0
                            ? `${id}-suggestion-${activeIndex}`
                            : undefined
                    }
                    onChange={(e) => {
                        const newValue = e.target.value;

                        // 入力変更時は親側で選択済み座標をクリアする
                        onChange(newValue);

                        setSuggestions([]);
                        setActiveIndex(-1);
                        setError(null);
                        setIsOpen(newValue.trim().length >= 3);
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
                            id={`${id}-suggestion-${index}`}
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

            {isOpen &&
                !loading &&
                !error &&
                suggestions.length === 0 &&
                value.trim().length >= 3 && (
                    <div className="address-suggestion-empty">
                        住所候補が見つかりませんでした。
                        <br />
                        入力内容を変更して再検索してください。
                    </div>
                )}
        </div>
    );
}