import { Check, ChevronDown, X } from "lucide-react";
import type { ExifFields } from "@/app/types/types";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { canApplyEdits, fieldNames, formatPhotoCount, getCompleteSetups, joinValues, setPendingValues } from "@/lib/values";
import CountText from "./CountText";
import EditField from "./EditField";

interface EditBarProps {
    isOpen: boolean;
    selectedValues: ExifFields[];
    rollValues: ExifFields[];
    pendingEdits: ExifFields;
    onPendingEditsChange: (pendingEdits: ExifFields) => void;
    savedSetups?: ExifFields[];
    onToggleSavedSetup?: (setup: ExifFields) => void;
    isApplied: boolean;
    onApply: () => void;
    onClearSelection: () => void;
}

export default function EditBar({
    isOpen,
    selectedValues,
    rollValues,
    pendingEdits,
    onPendingEditsChange,
    savedSetups = [],
    onToggleSavedSetup,
    isApplied,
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

    const showsApplied = isApplied && !canApply;
    const photoCountText = formatPhotoCount(selectedValues.length);

    const getApplyStyle = () => {
        if (showsApplied) return "cursor-default font-semibold";
        if (!canApply) return "cursor-default font-medium text-muted-foreground";

        return "bg-primary font-[620] text-primary-foreground shadow-button hover:bg-primary-hover [body:has(#export-question)_&]:bg-accent [body:has(#export-question)_&]:text-foreground [body:has(#export-question)_&]:shadow-none";
    };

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
            inert={!isOpen}
            className={`absolute bottom-2 left-1/2 z-20 grid w-[calc(100%-16px)] -translate-x-1/2 grid-cols-[auto_1fr_auto] items-center gap-x-0.5 gap-y-1.5 rounded-2xl bg-tray p-2 shadow-lift min-[621px]:bottom-5 min-[621px]:w-[min(46em,calc(100%-32px))] min-[621px]:grid-cols-[1fr_auto_auto] min-[621px]:gap-x-1 min-[621px]:gap-y-2 min-[1081px]:flex min-[1081px]:w-max min-[1081px]:gap-2 transition-[opacity,transform,visibility] ${isOpen ? "" : "invisible translate-y-1.5 opacity-0"}`}
        >
            <div className="flex items-center gap-0.5 whitespace-nowrap font-[620] tabular-nums min-[1081px]:min-w-[8.2em]">
                <button
                    type="button"
                    aria-label="Clear selection"
                    title="Clear selection"
                    onClick={onClearSelection}
                    className="grid h-11 w-10 shrink-0 place-items-center rounded-[9px] text-muted-foreground transition-colors min-[621px]:size-9 hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    <X size={17} strokeWidth={2.3} />
                </button>
                <span className="max-[620px]:sr-only"><CountText text={photoCountText} /></span>
            </div>

            <div className="col-span-full row-start-2 grid grid-cols-[.9fr_1.1fr] rounded-[10px] bg-muted min-[621px]:row-start-1 min-[621px]:flex">
                <EditField
                    {...fieldProps}
                    label="Camera"
                    inputs={[
                        { name: "cameraMake", label: "Camera make", emptyText: "Make", className: "min-w-[2.4em] max-w-[6em] flex-none [field-sizing:content]" },
                        { name: "cameraModel", label: "Camera model", emptyText: "Model" },
                    ]}
                    className="col-span-2 after:absolute after:inset-x-[13px] after:bottom-0 after:h-px after:bg-border focus-within:after:opacity-0 data-[changed=true]:after:opacity-0 min-[621px]:flex-1 min-[621px]:after:hidden min-[1081px]:w-[12em] min-[1081px]:flex-none"
                />
                <EditField
                    {...fieldProps}
                    label="Lens"
                    inputs={[{ name: "lens", label: "Lens", emptyText: "Not set" }]}
                    className="min-[621px]:flex-1 min-[1081px]:w-[14.8em] min-[1081px]:flex-none"
                />
                <EditField
                    {...fieldProps}
                    label="Film"
                    inputs={[{ name: "filmStock", label: "Film stock", emptyText: "Not set" }]}
                    className="min-[621px]:flex-1 min-[1081px]:w-[14.8em] min-[1081px]:flex-none"
                />
            </div>

            <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                    disabled={setupGroups.length === 0}
                    className="flex min-h-11 items-center gap-[7px] justify-self-start whitespace-nowrap rounded-[9px] px-2.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-accent data-[state=open]:text-foreground min-[621px]:px-3 min-[1081px]:min-h-12"
                >
                    Use setup
                    <ChevronDown size={14} strokeWidth={2.4} />
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="end" sideOffset={15} className="max-h-[50vh] w-[27em] max-w-[calc(100vw-32px)] overflow-y-auto">
                    {setupGroups.map(({ title, setups, hasCounts }) => (
                        <DropdownMenuGroup key={title} aria-label={title}>
                            <p className="px-[11px] pb-1 pt-[5px] text-[12.5px] text-muted-foreground">{title}</p>
                            {setups.map(({ values, text, count }) => {
                                const isSaved = savedSetups.some((saved) => getSetupText(saved) === text);

                                return (
                                    <div key={text} className="flex items-center">
                                        <DropdownMenuItem
                                            onSelect={() => onPendingEditsChange(setPendingValues(pendingEdits, values, [...fieldNames], selectedValues))}
                                            className="min-h-[50px] min-w-0 flex-1"
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate">{values.lens}</span>
                                                <span className="block truncate text-[12.5px] font-[450] leading-[17px] text-muted-foreground">
                                                    {joinValues(values, ["cameraMake", "cameraModel"])}, {values.filmStock}
                                                </span>
                                            </span>
                                            {hasCounts && <span className="font-[450] tabular-nums text-muted-foreground">{formatPhotoCount(count)}</span>}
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
                aria-disabled={!canApply}
                onClick={handleApply}
                className={`flex min-h-11 min-w-[12.6em] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3 tabular-nums transition-[background-color,color,box-shadow] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring min-[621px]:min-w-[13.8em] min-[1081px]:min-h-12 ${getApplyStyle()}`}
            >
                {showsApplied && <Check size={15} strokeWidth={3} className="animate-bump" />}
                {showsApplied ? "Applied" : "Apply"} to {photoCountText}
            </button>
            <p role="status" className="sr-only">{showsApplied && `Applied to ${photoCountText}`}</p>
        </section>
    );
}
