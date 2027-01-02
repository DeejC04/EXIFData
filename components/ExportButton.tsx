import { useState } from "react";
import { ChevronDown, Upload } from "lucide-react";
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
    onExport,
    onApplyAndExport,
}: ExportButtonProps) {
    const [question, setQuestion] = useState<ExportQuestion | null>(null);

    const hasSelection = selectedCount > 0;
    const isExporting = exportProgress !== null;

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

    const focusStyle = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
    const colorStyle = hasSelection
        ? "bg-black/[0.07] font-medium hover:bg-black/[0.13] data-[state=open]:bg-black/[0.13] dark:bg-white/[0.09] dark:hover:bg-white/[0.17] dark:data-[state=open]:bg-white/[0.17]"
        : "bg-primary font-medium text-primary-foreground hover:bg-primary-hover";

    return (
        <Popover open={question !== null} onOpenChange={(isOpen) => { if (!isOpen) setQuestion(null); }}>
            <PopoverAnchor asChild>
                <div className="flex gap-0.5">
                    <button
                        type="button"
                        disabled={isExporting}
                        onClick={() => startExport(hasSelection ? "selected" : "all")}
                        className={`flex min-h-10 items-center justify-center gap-2 whitespace-nowrap px-[11px] tabular-nums transition-colors min-[621px]:px-4 min-[901px]:min-w-[10.4em] ${focusStyle} ${colorStyle} ${hasSelection ? "rounded-l-[9px] rounded-r-[2px]" : "rounded-[9px]"}`}
                    >
                        <Upload size={14} strokeWidth={2.6} className="mx-px hidden min-[901px]:block" />
                        {isExporting && `Writing ${exportProgress.done} of ${exportProgress.total}`}
                        {!isExporting && (hasSelection ? `Export ${formatPhotoCount(selectedCount)}` : "Export all")}
                    </button>
                    {hasSelection && (
                        <DropdownMenu modal={false}>
                            <DropdownMenuTrigger
                                disabled={isExporting}
                                aria-label="More export choices"
                                className={`grid min-h-10 w-8 place-items-center rounded-l-[2px] rounded-r-[9px] transition-colors min-[621px]:w-9 ${focusStyle} ${colorStyle}`}
                            >
                                <ChevronDown size={14} strokeWidth={2.4} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" onCloseAutoFocus={(e) => { if (question) e.preventDefault(); }}>
                                <DropdownMenuItem onSelect={() => startExport("all")}>
                                    Export all
                                    <span className="tabular-nums text-muted-foreground">{formatPhotoCount(totalCount)}</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </PopoverAnchor>
            <PopoverContent key={question?.type} align="end" aria-labelledby="export-question" className="p-4">
                <h3 id="export-question" className="font-semibold">
                    {question?.type === "withoutMetadata" ? `Export ${formatPhotoCount(photoCount)}?` : "Apply changes first?"}
                </h3>
                <p className="mb-3.5 mt-[3px] max-w-[23em] text-muted-foreground">
                    {question?.type === "withoutMetadata"
                        ? getWithoutMetadataText(photoCount, withoutMetadataCounts[question.scope])
                        : getPendingText(pendingFieldNames, selectedCount)}
                </p>
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => question?.type === "unapplied" ? exportWithoutApplying(question.scope) : setQuestion(null)}
                        className={`min-h-10 whitespace-nowrap rounded-[9px] bg-accent px-[13px] transition-colors hover:bg-black/[0.13] dark:hover:bg-white/[0.17] ${focusStyle}`}
                    >
                        {question?.type === "withoutMetadata" ? "Cancel" : `Export without ${pendingFieldNames.length === 1 ? "it" : "them"}`}
                    </button>
                    <button
                        type="button"
                        disabled={question?.type === "unapplied" && !canApplyEdits}
                        onClick={confirmExport}
                        className={`min-h-10 whitespace-nowrap rounded-[9px] bg-primary px-4 font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:bg-accent disabled:font-medium disabled:text-muted-foreground ${focusStyle}`}
                    >
                        {question?.type === "withoutMetadata" ? "Export" : "Apply and export"}
                    </button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
