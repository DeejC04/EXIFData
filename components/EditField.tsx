import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { ChevronDown, Plus, Undo2 } from "lucide-react";
import type { ExifFields } from "@/app/types/types";
import { checkIfAscii } from "@/lib/exif";
import { countValues, formatPhotoCount, getFocalLength, setPendingValues, withoutFields } from "@/lib/values";

export interface FieldInput {
    name: keyof ExifFields;
    label: string;
    emptyText: string;
    className?: string;
}

interface EditFieldProps {
    label: string;
    inputs: FieldInput[];
    className: string;
    selectedValues: ExifFields[];
    suggestedValues: ExifFields[];
    pendingEdits: ExifFields;
    onPendingEditsChange: (pendingEdits: ExifFields) => void;
    onApply: () => void;
}

interface ListState {
    inputName: keyof ExifFields;
    isFiltering: boolean;
    highlightedIndex: number;
}

interface Option {
    values: ExifFields | null;
    text: string;
    note?: string;
}

export default function EditField({
    label,
    inputs,
    className,
    selectedValues,
    suggestedValues,
    pendingEdits,
    onPendingEditsChange,
    onApply,
}: EditFieldProps) {
    const [list, setList] = useState<ListState | null>(null);

    const names = inputs.map((input) => input.name);
    const fieldId = `edit-${names[0]}`;
    const listId = `${fieldId}-list`;

    const currentCounts = countValues(selectedValues, names);
    const isMixed = currentCounts.length > 1;
    const isChanged = names.some((name) => pendingEdits[name] !== undefined);
    const isInvalid = names.some((name) => !checkIfAscii(pendingEdits[name] ?? ""));

    const searchText = list?.isFiltering ? (pendingEdits[list.inputName] ?? "").trim() : "";
    const activeName = list?.inputName ?? names[0];

    const currentOptions: Option[] = isMixed && !searchText
        ? currentCounts.map(({ values, text, count }) => ({ values, text: text || "Not set", note: formatPhotoCount(count) }))
        : [];

    const previousOptions: Option[] = countValues(suggestedValues, names)
        .filter(({ text }) => text && !currentOptions.some((current) => current.text === text))
        .filter(({ values }) => (values[activeName] ?? "").toLowerCase().includes(searchText.toLowerCase()))
        .sort((a, b) => a.text.localeCompare(b.text, "en", { numeric: true }))
        .map(({ values, text }) => ({ values, text, note: !isMixed && currentCounts[0]?.text === text ? "Now" : undefined }));

    const isNewText = searchText !== "" && ![...suggestedValues, ...selectedValues].some(
        (values) => (values[activeName] ?? "").toLowerCase() === searchText.toLowerCase()
    );
    const newTextOptions: Option[] = isNewText ? [{ values: null, text: searchText }] : [];

    const options = [...currentOptions, ...previousOptions, ...newTextOptions];
    const isListVisible = list !== null && options.length > 0;

    const oldText = isMixed ? "mixed" : currentCounts[0]?.text;
    const shortOldText = (names.includes("lens") && getFocalLength(oldText)) || oldText;

    const renderLabel = () => {
        if (isInvalid) return "Plain letters only";
        if (!isChanged || !oldText) return label;

        return (
            <>
                {label}, was <span className="max-[620px]:hidden">{oldText}</span>
                <span className="min-[621px]:hidden">{shortOldText}</span>
            </>
        );
    };

    const getPlaceholder = (input: FieldInput) => {
        if (pendingEdits[input.name] !== undefined) return "Cleared";

        return isMixed ? "Mixed" : input.emptyText;
    };

    const getInputValue = (name: keyof ExifFields) => {
        const pendingValue = pendingEdits[name];

        if (pendingValue !== undefined) return pendingValue;

        const firstValue = selectedValues[0]?.[name] ?? "";

        return selectedValues.every((values) => (values[name] ?? "") === firstValue) ? firstValue : "";
    };

    const openList = (inputName: keyof ExifFields) => setList({ inputName, isFiltering: false, highlightedIndex: -1 });

    const handleTextChange = (name: keyof ExifFields, text: string) => {
        onPendingEditsChange(setPendingValues(pendingEdits, { [name]: text }, [name], selectedValues));
        setList({ inputName: name, isFiltering: true, highlightedIndex: -1 });
    };

    const chooseOption = (option: Option) => {
        if (option.values) {
            onPendingEditsChange(setPendingValues(pendingEdits, option.values, names, selectedValues));
        }

        setList(null);
    };

    const moveHighlight = (inputName: keyof ExifFields, step: 1 | -1) => {
        if (!list) {
            setList({ inputName, isFiltering: false, highlightedIndex: 0 });
            return;
        }

        if (options.length === 0) return;

        const isFirstMove = list.highlightedIndex === -1;
        const startIndex = step === 1 ? 0 : options.length - 1;
        const nextIndex = isFirstMove ? startIndex : (list.highlightedIndex + step + options.length) % options.length;

        setList({ ...list, highlightedIndex: nextIndex });
        document.getElementById(`${listId}-${nextIndex}`)?.scrollIntoView({ block: "nearest" });
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, inputName: keyof ExifFields) => {
        if (e.nativeEvent.isComposing) return;

        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            moveHighlight(inputName, e.key === "ArrowDown" ? 1 : -1);
        } else if (e.key === "Enter") {
            e.preventDefault();

            const highlightedOption = list && options[list.highlightedIndex];

            if (!isListVisible || e.ctrlKey || e.metaKey) {
                setList(null);
                onApply();
            } else if (highlightedOption) {
                chooseOption(highlightedOption);
            } else {
                setList(null);
            }
        } else if (e.key === "Escape") {
            e.preventDefault();

            if (isListVisible) {
                setList(null);
            } else {
                e.currentTarget.blur();
            }
        }
    };

    const handleFieldClick = (e: MouseEvent<HTMLDivElement>) => {
        if (!(e.target instanceof Element) || e.target.closest("input, button, [role=listbox]")) return;

        const input = e.currentTarget.querySelector("input");

        if (input === document.activeElement) {
            openList(names[0]);
        } else {
            input?.focus();
        }
    };

    const renderOption = (option: Option, index: number) => (
        <div
            key={index}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={list?.highlightedIndex === index}
            onClick={() => chooseOption(option)}
            className={`flex min-h-9 cursor-pointer items-center justify-between gap-[26px] whitespace-pre rounded-md px-[11px] font-medium hover:bg-accent ${list?.highlightedIndex === index ? "bg-accent" : ""}`}
        >
            {option.values ? (
                <>
                    <span>
                        <MatchedText text={option.text} searchText={searchText} />
                    </span>
                    {option.note && <span className="font-[450] tabular-nums text-muted-foreground">{option.note}</span>}
                </>
            ) : (
                <span className="flex items-center gap-[9px]">
                    <Plus size={15} strokeWidth={2.1} />
                    Use “{option.text}”
                </span>
            )}
        </div>
    );

    const headingStyle = "px-[11px] pb-1 pt-[5px] text-[12.5px] text-muted-foreground";
    const separator = <div className="mx-[11px] my-1.5 h-px bg-border" />;

    return (
        <div
            onClick={handleFieldClick}
            data-changed={isChanged}
            className={`relative min-h-12 min-w-0 cursor-text rounded-[10px] transition-[background-color,box-shadow] py-1.5 pl-[13px] before:absolute before:inset-y-[9px] before:left-0 before:hidden before:w-px before:bg-border focus-within:z-[2] focus-within:shadow-[0_0_0_2px_hsl(var(--primary))] focus-within:before:opacity-0 data-[changed=true]:before:opacity-0 min-[621px]:before:block min-[621px]:first:before:hidden [:focus-within+&]:before:opacity-0 [[data-changed=true]+&]:before:opacity-0 ${isChanged ? "bg-changed pr-[38px]" : "pr-8 hover:bg-accent"} ${className}`}
        >
            <label
                htmlFor={fieldId}
                title={isChanged ? oldText : undefined}
                className={`block truncate text-[12.5px] leading-[17px] transition-colors ${isInvalid ? "text-destructive" : isChanged ? "text-changed-foreground" : "text-muted-foreground"}`}
            >
                {renderLabel()}
            </label>
            <div className="flex gap-[.3em]">
                {inputs.map((input) => (
                    <input
                        key={input.name}
                        id={`edit-${input.name}`}
                        type="text"
                        role="combobox"
                        aria-label={input.label}
                        aria-autocomplete="list"
                        aria-expanded={isListVisible && list.inputName === input.name}
                        aria-controls={listId}
                        aria-activedescendant={list?.inputName === input.name && list.highlightedIndex >= 0 ? `${listId}-${list.highlightedIndex}` : undefined}
                        aria-invalid={isInvalid}
                        autoComplete="off"
                        spellCheck={false}
                        value={getInputValue(input.name)}
                        placeholder={getPlaceholder(input)}
                        onChange={(e) => handleTextChange(input.name, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, input.name)}
                        onFocus={(e) => { e.currentTarget.select(); openList(input.name); }}
                        onClick={() => { if (!list) openList(input.name); }}
                        onBlur={() => setList(null)}
                        onMouseEnter={(e) => {
                            const { scrollWidth, clientWidth, value } = e.currentTarget;
                            e.currentTarget.title = scrollWidth > clientWidth ? value : "";
                        }}
                        className={`min-w-0 text-ellipsis bg-transparent font-[560] leading-5 outline-none placeholder:font-[450] placeholder:text-muted-foreground max-[620px]:text-[16px] ${input.className ?? "w-full"}`}
                    />
                ))}
            </div>
            {isChanged ? (
                <button
                    type="button"
                    aria-label={`Undo ${label.toLowerCase()} change`}
                    title={`Undo ${label.toLowerCase()} change`}
                    onClick={() => {
                        onPendingEditsChange(withoutFields(pendingEdits, names));
                        document.getElementById(fieldId)?.focus();
                    }}
                    className="absolute right-[5px] top-1/2 grid size-[30px] -translate-y-1/2 place-items-center rounded-md text-changed-foreground hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    <Undo2 size={15} strokeWidth={2.4} />
                </button>
            ) : (
                <ChevronDown
                    size={14}
                    strokeWidth={2.4}
                    className="pointer-events-none absolute right-[11px] top-1/2 -translate-y-1/2 text-muted-foreground"
                />
            )}
            {isListVisible && (
                <div onMouseDown={(e) => e.preventDefault()} className="absolute bottom-full left-0 z-10 min-w-full cursor-default pb-[15px] max-[620px]:fixed max-[620px]:inset-x-0 max-[620px]:bottom-[calc(100%+8px)] max-[620px]:pb-0">
                    <div
                        id={listId}
                        role="listbox"
                        aria-label={label}
                        className="max-h-[min(24em,46vh)] min-w-[17.5em] animate-pop overflow-y-auto rounded-[13px] bg-popover p-[7px] text-popover-foreground shadow-lift"
                    >
                        {currentOptions.length > 0 && (
                            <div role="group" aria-label="On these photos">
                                <p className={headingStyle}>On these photos</p>
                                {currentOptions.map((option, index) => renderOption(option, index))}
                            </div>
                        )}
                        {currentOptions.length > 0 && previousOptions.length > 0 && separator}
                        {previousOptions.length > 0 && (
                            <div role="group" aria-label="Previously used">
                                <p className={headingStyle}>Previously used</p>
                                {previousOptions.map((option, index) => renderOption(option, currentOptions.length + index))}
                            </div>
                        )}
                        {newTextOptions.length > 0 && options.length > 1 && separator}
                        {newTextOptions.map((option) => renderOption(option, options.length - 1))}
                    </div>
                </div>
            )}
        </div>
    );
}

interface MatchedTextProps {
    text: string;
    searchText: string;
}

function MatchedText({ text, searchText }: MatchedTextProps) {
    const matchIndex = searchText ? text.toLowerCase().indexOf(searchText.toLowerCase()) : -1;

    if (matchIndex === -1) return text;

    const matchEnd = matchIndex + searchText.length;

    return (
        <>
            {text.slice(0, matchIndex)}
            <b className="font-bold">{text.slice(matchIndex, matchEnd)}</b>
            {text.slice(matchEnd)}
        </>
    );
}
