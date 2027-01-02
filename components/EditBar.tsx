import { ChevronDown, X } from "lucide-react";
import type { ExifFields } from "@/app/types/types";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { canApplyEdits, fieldNames, formatPhotoCount, getCompleteSetups, joinValues, setPendingValues } from "@/lib/values";
import EditField from "./EditField";

interface EditBarProps {
    selectedValues: ExifFields[];
    rollValues: ExifFields[];
    pendingEdits: ExifFields;
    onPendingEditsChange: (pendingEdits: ExifFields) => void;
    savedSetups?: ExifFields[];
    onToggleSavedSetup?: (setup: ExifFields) => void;
    onApply: () => void;
    onClearSelection: () => void;
}

export default function EditBar({
    selectedValues,
    rollValues,
    pendingEdits,
    onPendingEditsChange,
    savedSetups = [],
    onToggleSavedSetup,
    onApply,
    onClearSelection,
}: EditBarProps) {
    const canApply = canApplyEdits(selectedValues, pendingEdits);
    const getSetupText = (setup: ExifFields) => joinValues(setup, [...fieldNames]);
    const rollSetups = getCompleteSetups(rollValues);
    const otherSetups = getCompleteSetups(savedSetups).filter((saved) => !rollSetups.some((setup) => setup.text === saved.text));
    const setupGroups = [
        { title: "On this roll", setups: rollSetups, hasCounts: true },
        { title: "Saved from before", setups: otherSetups, hasCounts: false },
    ].filter((group) => group.setups.length > 0);

    const handleApply = () => {
        if (canApply) {
            onApply();
        }
    };

    const fieldProps = {
        selectedValues,
        suggestedValues: [...rollValues, ...savedSetups],
        pendingEdits,
        onPendingEditsChange,
        onApply: handleApply,
    };

    return (
        <section
            aria-label="Details for the selected photos"
            className="absolute bottom-2 left-1/2 z-40 flex w-[calc(100%-16px)] -translate-x-1/2 flex-wrap items-center gap-y-2 rounded-2xl bg-tray p-2 shadow-lift min-[621px]:w-[min(46em,calc(100%-32px))] min-[901px]:bottom-5 min-[1081px]:w-max min-[1081px]:max-w-[calc(100%-32px)] min-[1081px]:flex-nowrap"
        >
            <div className="flex min-w-[7.6em] flex-1 items-center gap-0.5 whitespace-nowrap font-semibold tabular-nums min-[1081px]:mr-3.5 min-[1081px]:flex-none">
                <button
                    type="button"
                    aria-label="Clear selection"
                    onClick={onClearSelection}
                    className="group/clear relative grid size-9 shrink-0 place-items-center rounded-[9px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    <X size={17} strokeWidth={2.3} />
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-full left-0 mb-3.5 hidden rounded-lg bg-[#1c1c1c] px-[11px] py-1.5 text-[13px] font-medium leading-[19px] text-white shadow-[0_4px_14px_rgb(0_0_0/0.35)] min-[901px]:group-hover/clear:block min-[901px]:group-focus-visible/clear:block dark:bg-[#f0f0f0] dark:text-[#161616]"
                    >
                        Clear selection
                    </span>
                </button>
                {formatPhotoCount(selectedValues.length)}
            </div>

            <div className="order-3 grid flex-[1_0_100%] grid-cols-2 gap-1 min-[621px]:grid-cols-[1fr_1.1fr_1.1fr] min-[1081px]:order-none min-[1081px]:flex min-[1081px]:flex-none">
                <EditField
                    {...fieldProps}
                    label="Camera"
                    inputs={[
                        { name: "cameraMake", label: "Camera make", emptyText: "Make", className: "min-w-[2.6em] max-w-[5.5em] flex-none [field-sizing:content]" },
                        { name: "cameraModel", label: "Camera model", emptyText: "Model" },
                    ]}
                    className="col-span-2 min-[621px]:col-span-1 min-[1081px]:w-[11.4em]"
                    listClassName="left-0 right-0 min-[621px]:right-auto"
                />
                <EditField
                    {...fieldProps}
                    label="Lens"
                    inputs={[{ name: "lens", label: "Lens", emptyText: "Not set" }]}
                    className="min-[1081px]:w-[14.6em]"
                    listClassName="left-0"
                />
                <EditField
                    {...fieldProps}
                    label="Film"
                    inputs={[{ name: "filmStock", label: "Film stock", emptyText: "Not set" }]}
                    className="min-[1081px]:w-[14.6em]"
                    listClassName="right-0 min-[1081px]:left-0 min-[1081px]:right-auto"
                />
            </div>

            <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                    disabled={setupGroups.length === 0}
                    className="group flex min-h-11 items-center gap-[7px] whitespace-nowrap rounded-[9px] px-3 font-[450] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-accent data-[state=open]:text-foreground min-[621px]:mr-2 min-[1081px]:ml-1 min-[1081px]:mr-3"
                >
                    Use setup
                    <ChevronDown size={14} strokeWidth={2.4} className="transition-transform group-data-[state=open]:rotate-180" />
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="end" sideOffset={25} className="max-h-[50vh] w-[31em] max-w-[calc(100vw-32px)] overflow-y-auto">
                    {setupGroups.map(({ title, setups, hasCounts }) => (
                        <DropdownMenuGroup key={title} aria-label={title}>
                            <p className="px-3 pb-1 pt-1.5 text-[12.5px] font-[450] text-muted-foreground">{title}</p>
                            {setups.map(({ values, text, count }) => {
                                const isSaved = savedSetups.some((saved) => getSetupText(saved) === text);

                                return (
                                    <div key={text} className="flex items-center">
                                        <DropdownMenuItem
                                            onSelect={() => onPendingEditsChange(setPendingValues(pendingEdits, values, [...fieldNames], selectedValues))}
                                            className="min-w-0 flex-1 py-[7px]"
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate">{values.lens}</span>
                                                <span className="block truncate text-[12.5px] text-muted-foreground">
                                                    {joinValues(values, ["cameraMake", "cameraModel"])}, {values.filmStock}
                                                </span>
                                            </span>
                                            {hasCounts && <span className="text-[12.5px] tabular-nums text-muted-foreground">{formatPhotoCount(count)}</span>}
                                        </DropdownMenuItem>
                                        {onToggleSavedSetup && (
                                            <DropdownMenuItem
                                                aria-label={isSaved ? `Remove from saved: ${values.lens}` : `Save ${values.lens}`}
                                                onSelect={(e) => {
                                                    e.preventDefault();
                                                    onToggleSavedSetup(values);
                                                }}
                                                className={`min-h-9 min-w-[5em] justify-center px-[13px] ${isSaved ? "text-primary" : "text-muted-foreground"}`}
                                            >
                                                {isSaved ? "Saved" : "Save"}
                                            </DropdownMenuItem>
                                        )}
                                    </div>
                                );
                            })}
                        </DropdownMenuGroup>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <button
                type="button"
                disabled={!canApply}
                onClick={handleApply}
                className="order-4 min-h-[46px] min-w-[11em] flex-[1_0_100%] whitespace-nowrap rounded-[9px] bg-primary px-5 font-semibold tabular-nums text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:bg-accent disabled:font-medium disabled:text-muted-foreground min-[621px]:order-none min-[621px]:flex-none [body:has(#export-question)_&]:bg-accent [body:has(#export-question)_&]:font-medium [body:has(#export-question)_&]:text-foreground"
            >
                Apply to {formatPhotoCount(selectedValues.length)}
            </button>
        </section>
    );
}
