import { useCallback, useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatPhotoCount } from "@/lib/values";

export interface SetupOption {
    id: string;
    name: string;
    description: string;
    photoCount: number;
    selectedCount: number;
    isIncomplete: boolean;
}

interface SetupRowProps {
    setups: SetupOption[];
    totalCount: number;
    selectedCount: number;
    onToggleAll: () => void;
    onToggleSetup: (setupId: string) => void;
    onSetupHover: (setupId: string | null) => void;
}

const CHARACTER_WIDTH = 0.5;
const CHECKBOX_WIDTH = 4.4;
const ALL_WIDTH = 12;
const MORE_WIDTH = 10;

const getSetupWidth = (setup: SetupOption) => {
    const longestCount = `${setup.photoCount} of ${setup.photoCount}`;

    return (setup.name.length + longestCount.length) * CHARACTER_WIDTH + CHECKBOX_WIDTH;
}

const getTotalWidth = (setups: SetupOption[]) => setups.reduce((total, setup) => total + getSetupWidth(setup), 0);

const splitSetups = (setups: SetupOption[], rowWidth: number) => {
    if (getTotalWidth(setups) <= rowWidth - ALL_WIDTH) {
        return { visibleSetups: setups, hiddenSetups: [] };
    }

    let spaceLeft = rowWidth - ALL_WIDTH - MORE_WIDTH - getTotalWidth(setups.filter((setup) => setup.isIncomplete));
    const visibleSetups: SetupOption[] = [];
    const hiddenSetups: SetupOption[] = [];

    for (const setup of setups) {
        if (setup.isIncomplete) {
            visibleSetups.push(setup);
        } else if (hiddenSetups.length === 0 && getSetupWidth(setup) <= spaceLeft) {
            visibleSetups.push(setup);
            spaceLeft -= getSetupWidth(setup);
        } else {
            hiddenSetups.push(setup);
        }
    }

    return { visibleSetups, hiddenSetups };
}

export default function SetupRow({ setups, totalCount, selectedCount, onToggleAll, onToggleSetup, onSetupHover }: SetupRowProps) {
    const [rowWidth, setRowWidth] = useState(Infinity);

    const measureRow = useCallback((row: HTMLDivElement) => {
        const observer = new ResizeObserver(() => {
            const fontSize = parseFloat(getComputedStyle(row).fontSize);
            setRowWidth(row.clientWidth / fontSize);
        });

        observer.observe(row);

        return () => observer.disconnect();
    }, []);

    const { visibleSetups, hiddenSetups } = splitSetups(setups, rowWidth);
    const getCheckboxProps = (setup: SetupOption) => ({
        name: setup.name,
        label: `Select the ${formatPhotoCount(setup.photoCount)} with ${setup.description}`,
        photoCount: setup.photoCount,
        selectedCount: setup.selectedCount,
        onToggle: () => {
            onSetupHover(null);
            onToggleSetup(setup.id);
        },
        onHoverChange: (isHovered: boolean) => onSetupHover(isHovered ? setup.id : null),
    });

    const hiddenSelectedCount = hiddenSetups.filter((setup) => setup.selectedCount > 0).length;

    return (
        <div ref={measureRow} role="group" aria-label="Select photos" className="flex shrink-0 items-center gap-0.5 px-4 pb-3 pt-0.5 min-[901px]:px-5">
            <span className="mr-1.5 hidden font-[450] text-muted-foreground min-[621px]:block">Select</span>
            <SetupCheckbox name="All" label="Select all photos" photoCount={totalCount} selectedCount={selectedCount} onToggle={onToggleAll} />
            {setups.length > 0 && <span className="ml-1.5 mr-[9px] hidden h-[18px] w-px shrink-0 bg-border min-[621px]:block" />}
            {visibleSetups.map((setup) => (
                <SetupCheckbox key={setup.id} {...getCheckboxProps(setup)} />
            ))}
            {hiddenSetups.length > 0 && (
                <Popover>
                    <PopoverTrigger className="group flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-[9px] px-3 transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-accent">
                        {hiddenSetups.length} more
                        {hiddenSelectedCount > 0 && (
                            <span className="hidden text-muted-foreground min-[621px]:inline">{hiddenSelectedCount} selected</span>
                        )}
                        <ChevronDown size={14} strokeWidth={2.4} className="group-data-[state=open]:rotate-180" />
                    </PopoverTrigger>
                    <PopoverContent align="end" sideOffset={4} aria-label="More setups" className="max-h-[min(24em,52vh)] w-[19em] max-w-[78vw] overflow-y-auto">
                        {hiddenSetups.map((setup) => (
                            <SetupCheckbox key={setup.id} {...getCheckboxProps(setup)} isFullWidth />
                        ))}
                    </PopoverContent>
                </Popover>
            )}
        </div>
    );
}

interface SetupCheckboxProps {
    name: string;
    label: string;
    photoCount: number;
    selectedCount: number;
    isFullWidth?: boolean;
    onToggle: () => void;
    onHoverChange?: (isHovered: boolean) => void;
}

function SetupCheckbox({ name, label, photoCount, selectedCount, isFullWidth, onToggle, onHoverChange }: SetupCheckboxProps) {
    const isAllSelected = photoCount > 0 && selectedCount === photoCount;
    const isSomeSelected = selectedCount > 0 && !isAllSelected;

    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={isSomeSelected ? "mixed" : isAllSelected}
            aria-label={label}
            onClick={onToggle}
            onMouseEnter={() => onHoverChange?.(true)}
            onMouseLeave={() => onHoverChange?.(false)}
            onFocus={() => onHoverChange?.(true)}
            onBlur={() => onHoverChange?.(false)}
            className={`group/setup flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[9px] pl-[11px] pr-3.5 transition-colors hover:bg-accent active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring dark:active:bg-white/[0.13] ${isAllSelected ? "bg-accent" : ""} ${isFullWidth ? "w-full" : ""}`}
        >
            <span
                className={`grid size-[18px] shrink-0 place-items-center rounded-[5px] border-[1.5px] text-card group-hover/setup:border-foreground ${selectedCount > 0 ? "border-foreground bg-foreground" : "border-[#8a8a8a]"}`}
            >
                {isAllSelected && <Check size={12} strokeWidth={4} />}
                {isSomeSelected && <Minus size={12} strokeWidth={4} />}
            </span>
            {name}
            <span className={`font-[450] tabular-nums ${isFullWidth ? "ml-auto" : ""} ${isSomeSelected ? "text-foreground" : "text-muted-foreground"}`}>
                {isSomeSelected ? `${selectedCount} of ${photoCount}` : photoCount}
            </span>
        </button>
    );
}
