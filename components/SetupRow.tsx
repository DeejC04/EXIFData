import { useCallback, useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getTextWidth } from "@/lib/text";
import { formatPhotoCount, getFocalLength } from "@/lib/values";
import CountText from "./CountText";

export interface SetupOption {
    id: string;
    name: string;
    previousNames: string[];
    description: string;
    photoCount: number;
    selectedCount: number;
    isIncomplete: boolean;
}

interface SizedSetup extends SetupOption {
    longestCount: string;
}

interface SetupRowProps {
    setups: SetupOption[];
    totalCount: number;
    selectedCount: number;
    onToggleAll: () => void;
    onToggleSetup: (setupId: string) => void;
    onSetupHover: (setupId: string | null) => void;
}

interface RowSize {
    width: number;
    fontSize: number;
    checkboxSpace: number;
    allMargin: number;
    moreWidth: number;
    menuOffset: number;
    isPhone: boolean;
}

const getRowSize = (row: HTMLElement): RowSize => {
    const { fontSize, paddingLeft, paddingRight } = getComputedStyle(row);
    const isPhone = window.innerWidth <= 620;
    const isWide = window.innerWidth > 900;

    return {
        width: row.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
        fontSize: parseFloat(fontSize),
        checkboxSpace: isPhone ? 44 : isWide ? 54 : 49,
        allMargin: isPhone ? 0 : isWide ? 4 : 2,
        moreWidth: isPhone ? 112 : 170,
        menuOffset: isWide ? 16 : 10,
        isPhone,
    };
}

const getLongestCount = (photoCount: number, totalCount: number, isPhone: boolean) => {
    if (!isPhone) return `${totalCount} of ${totalCount}`;

    return photoCount === 1 ? "1" : `${photoCount} of ${photoCount}`;
}

const getCheckboxWidth = (names: string[], longestCount: string, { fontSize, checkboxSpace }: RowSize) => {
    const nameWidths = names.map((name) => getTextWidth(name, 500, fontSize));

    return checkboxSpace + Math.max(...nameWidths) + getTextWidth(longestCount, 450, fontSize);
}

const splitSetups = (setups: SizedSetup[], allCount: string, rowSize: RowSize) => {
    const getSetupWidth = (setup: SizedSetup) => getCheckboxWidth([setup.name, ...setup.previousNames], setup.longestCount, rowSize);
    const getTotalWidth = (setupsToAdd: SizedSetup[]) => setupsToAdd.reduce((total, setup) => total + getSetupWidth(setup), 0);
    const availableWidth = rowSize.width - getCheckboxWidth(["All"], allCount, rowSize) - rowSize.allMargin;

    if (getTotalWidth(setups) <= availableWidth) {
        return { visibleSetups: setups, hiddenSetups: [] };
    }

    let spaceLeft = availableWidth - rowSize.moreWidth - getTotalWidth(setups.filter((setup) => setup.isIncomplete));
    const visibleSetups: SizedSetup[] = [];
    const hiddenSetups: SizedSetup[] = [];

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
    const [rowSize, setRowSize] = useState<RowSize | null>(null);

    const measureRow = useCallback((row: HTMLDivElement) => {
        const observer = new ResizeObserver(() => setRowSize(getRowSize(row)));

        observer.observe(row);

        return () => observer.disconnect();
    }, []);

    const isPhone = rowSize?.isPhone ?? false;
    const allCount = getLongestCount(totalCount, totalCount, isPhone);

    const getShortName = (name: string) => {
        const focalLength = getFocalLength(name);
        const isShared = setups.some((setup) => setup.name !== name && getFocalLength(setup.name) === focalLength);

        return focalLength && !isShared ? focalLength : name;
    };

    const hasOnlyNoLens = setups.length === 1 && setups[0].isIncomplete;
    const sizedSetups = (hasOnlyNoLens ? [] : setups).map((setup) => ({
        ...setup,
        name: isPhone ? getShortName(setup.name) : setup.name,
        previousNames: isPhone ? setup.previousNames.map(getShortName) : setup.previousNames,
        longestCount: getLongestCount(setup.photoCount, totalCount, isPhone),
    }));
    const { visibleSetups, hiddenSetups } = rowSize
        ? splitSetups(sizedSetups, allCount, rowSize)
        : { visibleSetups: sizedSetups, hiddenSetups: [] };
    const getCheckboxProps = (setup: SizedSetup) => ({
        name: setup.name,
        previousNames: setup.previousNames,
        label: `Select the ${formatPhotoCount(setup.photoCount)} with ${setup.description}`,
        photoCount: setup.photoCount,
        selectedCount: setup.selectedCount,
        longestCount: setup.longestCount,
        onToggle: () => {
            onSetupHover(null);
            onToggleSetup(setup.id);
        },
        onHoverChange: (isHovered: boolean) => onSetupHover(isHovered ? setup.id : null),
    });

    const hasHiddenSelection = hiddenSetups.some((setup) => setup.selectedCount > 0);

    return (
        <Popover>
            <PopoverAnchor asChild>
                <div ref={measureRow} role="group" aria-label="Select photos" className="flex shrink-0 items-center pb-1 pl-1.5 pr-3.5 pt-0.5 min-[901px]:pb-[5px] min-[901px]:pl-[11px] min-[901px]:pr-5 min-[901px]:pt-[3px]">
                    <SetupCheckbox name="All" label="Select all photos" photoCount={totalCount} selectedCount={selectedCount} longestCount={allCount} onToggle={onToggleAll} />
                    {visibleSetups.map((setup) => (
                        <SetupCheckbox key={setup.id} {...getCheckboxProps(setup)} />
                    ))}
                    {hiddenSetups.length > 0 && (
                        <>
                            <PopoverTrigger className="flex min-h-11 shrink-0 items-center gap-[7px] whitespace-nowrap rounded-[9px] px-[9px] font-medium max-[620px]:gap-[5px] max-[620px]:px-0.5 hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-accent">
                                <span className={`mr-0.5 grid size-[17px] place-items-center rounded-[5px] bg-foreground text-card ${hasHiddenSelection ? "" : "invisible"}`}>
                                    <Minus size={11} strokeWidth={4} />
                                </span>
                                {hiddenSetups.length} more
                                {hasHiddenSelection && <span className="sr-only">, some selected</span>}
                                <ChevronDown size={14} strokeWidth={2.4} />
                            </PopoverTrigger>
                            <PopoverContent align="end" alignOffset={rowSize?.menuOffset} sideOffset={-2} aria-label="More lenses" className="max-h-[50vh] min-w-[16em] max-w-[78vw] overflow-y-auto">
                                {hiddenSetups.map((setup) => (
                                    <SetupCheckbox key={setup.id} {...getCheckboxProps(setup)} isFullWidth />
                                ))}
                            </PopoverContent>
                        </>
                    )}
                </div>
            </PopoverAnchor>
        </Popover>
    );
}

interface SetupCheckboxProps {
    name: string;
    previousNames?: string[];
    label: string;
    photoCount: number;
    selectedCount: number;
    longestCount: string;
    isFullWidth?: boolean;
    onToggle: () => void;
    onHoverChange?: (isHovered: boolean) => void;
}

function SetupCheckbox({ name, previousNames = [], label, photoCount, selectedCount, longestCount, isFullWidth, onToggle, onHoverChange }: SetupCheckboxProps) {
    const isAllSelected = photoCount > 0 && selectedCount === photoCount;
    const isSomeSelected = selectedCount > 0 && !isAllSelected;
    const labelStyle = "flex gap-[7px] min-[621px]:gap-2 min-[901px]:gap-[9px]";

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
            className={`group/setup flex min-h-11 shrink-0 items-center gap-[7px] whitespace-nowrap rounded-[9px] pl-2 pr-[5px] font-medium transition-colors hover:bg-accent active:bg-press focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring min-[621px]:gap-2 min-[621px]:px-2 min-[621px]:first:mr-0.5 min-[901px]:gap-[9px] min-[901px]:pl-[9px] min-[901px]:pr-2.5 min-[901px]:first:mr-1 ${isFullWidth ? "w-full" : ""}`}
        >
            <span
                className={`grid size-[17px] shrink-0 place-items-center rounded-[5px] border-[1.5px] text-card group-hover/setup:border-foreground ${selectedCount > 0 ? "border-foreground bg-foreground" : "border-outline"}`}
            >
                {isAllSelected && <Check size={11} strokeWidth={4} />}
                {isSomeSelected && <Minus size={11} strokeWidth={4} />}
            </span>
            <span className={`grid ${isFullWidth ? "flex-1" : ""}`}>
                <span className={labelStyle}>
                    {name}
                    <span className={`grid justify-items-start font-[450] tabular-nums ${isFullWidth ? "ml-auto" : ""} ${selectedCount > 0 ? "text-foreground" : "text-muted-foreground"}`}>
                        <span className="col-start-1 row-start-1">
                            <CountText text={isSomeSelected ? `${selectedCount} of ${photoCount}` : `${photoCount}`} />
                        </span>
                        <span aria-hidden="true" className="invisible col-start-1 row-start-1">{longestCount}</span>
                    </span>
                </span>
                {previousNames.map((previousName) => (
                    <span key={previousName} aria-hidden="true" className={`invisible h-0 ${labelStyle}`}>
                        {previousName}
                        <span className="font-[450] tabular-nums">{longestCount}</span>
                    </span>
                ))}
            </span>
        </button>
    );
}
