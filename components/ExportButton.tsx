import { useState } from "react";
import { Check, ChevronDown, Upload } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { formatPhotoCount } from "@/lib/values";

export type ExportScope = "selected" | "all";

interface ExportQuestion {
    type: "unapplied" | "withoutMetadata";
    scope: ExportScope;
}

export interface ExportButtonProps {
    totalCount: number;
    selectedCount: number;
    withoutMetadataCounts: Record<ExportScope, number>;
    pendingFieldNames: string[];
    canApplyEdits: boolean;
    exportProgress: { done: number; total: number } | null;
    finishedCount: number;
    isRollUntagged: boolean;
    onExport: (scope: ExportScope) => void;
    onApplyAndExport: (scope: ExportScope) => { needsQuestion: boolean };
}

const getWithoutMetadataText = (photoCount: number, withoutMetadataCount: number) => {
    if (photoCount === 1) return "No metadata has been added to it.";

    return `No metadata has been added to ${withoutMetadataCount === photoCount ? "any" : withoutMetadataCount} of them.`;
}

const getPendingText = (fieldNames: string[], selectedCount: number) => {
    const names = new Intl.ListFormat("en").format(fieldNames);
    const sentenceStart = names.charAt(0).toUpperCase() + names.slice(1);

    return fieldNames.length === 1
        ? `${sentenceStart} change on ${formatPhotoCount(selectedCount)} isn't applied yet.`
        : `${sentenceStart} changes on ${formatPhotoCount(selectedCount)} aren't applied yet.`;
}

export default function ExportButton({
    totalCount,
    selectedCount,
    withoutMetadataCounts,
    pendingFieldNames,
    canApplyEdits,
    exportProgress,
    finishedCount,
    isRollUntagged,
    onExport,
    onApplyAndExport,
}: ExportButtonProps) {
    const [question, setQuestion] = useState<ExportQuestion | null>(null);

    const hasSelection = selectedCount > 0;
    const isExporting = exportProgress !== null;
    const isFinished = finishedCount > 0 && !isExporting;
    const hasMenu = hasSelection && !isExporting && !isFinished;

    const photoCount = question?.scope === "all" ? totalCount : selectedCount;

    const exportWithoutApplying = (scope: ExportScope) => {
        if (withoutMetadataCounts[scope] > 0) {
            setQuestion({ type: "withoutMetadata", scope });
        } else {
            setQuestion(null);
            onExport(scope);
        }
    };

    const startExport = (scope: ExportScope) => {
        if (pendingFieldNames.length > 0) {
            setQuestion({ type: "unapplied", scope });
        } else {
            exportWithoutApplying(scope);
        }
    };

    const confirmExport = () => {
        if (!question) return;

        if (question.type === "unapplied") {
            const { needsQuestion } = onApplyAndExport(question.scope);

            setQuestion(needsQuestion ? { type: "withoutMetadata", scope: question.scope } : null);
        } else {
            setQuestion(null);
            onExport(question.scope);
        }
    };

    const buttonStyle = "transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
    const colorStyle = hasSelection || isExporting || isFinished || isRollUntagged
        ? "bg-accent font-[550] hover:bg-press data-[state=open]:bg-press"
        : "bg-ink font-semibold text-ink-foreground shadow-button hover:bg-ink-hover";

    return (
        <Popover open={question !== null} onOpenChange={(isOpen) => { if (!isOpen) setQuestion(null); }}>
            <PopoverAnchor asChild>
                <div className="flex min-w-[12.6em] gap-0.5 min-[901px]:min-w-[15.2em]">
                    <button
                        type="button"
                        disabled={isExporting}
                        onClick={() => startExport(hasSelection ? "selected" : "all")}
                        className={`flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap px-2.5 tabular-nums min-[901px]:px-4 ${buttonStyle} ${colorStyle} ${hasMenu ? "rounded-l-[9px] rounded-r-[3px]" : "rounded-[9px]"}`}
                    >
                        {isFinished && <Check size={15} strokeWidth={3} className="animate-bump" />}
                        {!isExporting && !isFinished && <Upload size={14} strokeWidth={2.6} className="hidden min-[901px]:block" />}
                        {isExporting && `Writing ${exportProgress.done} of ${exportProgress.total}`}
                        {isFinished && `${finishedCount} ${finishedCount === 1 ? "copy" : "copies"} ready`}
                        {!isExporting && !isFinished && (hasSelection ? `Export ${formatPhotoCount(selectedCount)}` : "Export all")}
                    </button>
                    {hasMenu && (
                        <DropdownMenu modal={false}>
                            <DropdownMenuTrigger
                                aria-label="More export choices"
                                className={`grid min-h-10 w-[34px] place-items-center rounded-l-[3px] rounded-r-[9px] min-[901px]:w-9 ${buttonStyle} ${colorStyle}`}
                            >
                                <ChevronDown size={14} strokeWidth={2.4} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" sideOffset={7} className="min-w-[15em]" onCloseAutoFocus={(e) => { if (question) e.preventDefault(); }}>
                                <DropdownMenuItem onSelect={() => startExport("all")}>
                                    Export all
                                    <span className="font-[450] tabular-nums text-muted-foreground">{formatPhotoCount(totalCount)}</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </PopoverAnchor>
            <PopoverContent key={question?.type} align="end" sideOffset={7} aria-labelledby="export-question" className="w-[23.5em] max-w-[calc(100vw-32px)] p-[17px] max-[620px]:translate-x-0.5">
                <h3 id="export-question" className="text-[1.05em] font-[620]">
                    {question?.type === "withoutMetadata" ? `Export ${formatPhotoCount(photoCount)}?` : "Apply changes first?"}
                </h3>
                <p className="mb-[15px] mt-[3px] text-muted-foreground">
                    {question?.type === "withoutMetadata"
                        ? getWithoutMetadataText(photoCount, withoutMetadataCounts[question.scope])
                        : getPendingText(pendingFieldNames, selectedCount)}
                </p>
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => question?.type === "unapplied" ? exportWithoutApplying(question.scope) : setQuestion(null)}
                        className={`min-h-10 whitespace-nowrap rounded-[9px] bg-accent px-3.5 font-[550] hover:bg-press ${buttonStyle}`}
                    >
                        {question?.type === "withoutMetadata" ? "Cancel" : `Export without ${pendingFieldNames.length === 1 ? "it" : "them"}`}
                    </button>
                    <button
                        type="button"
                        autoFocus
                        disabled={question?.type === "unapplied" && !canApplyEdits}
                        onClick={confirmExport}
                        className={`min-h-10 whitespace-nowrap rounded-[9px] px-3.5 shadow-button disabled:bg-accent disabled:font-medium disabled:text-muted-foreground disabled:shadow-none ${question?.type === "withoutMetadata" ? "bg-ink font-semibold text-ink-foreground hover:bg-ink-hover" : "bg-primary font-[620] text-primary-foreground hover:bg-primary-hover"} ${buttonStyle}`}
                    >
                        {question?.type === "withoutMetadata" ? "Export" : "Apply and export"}
                    </button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
