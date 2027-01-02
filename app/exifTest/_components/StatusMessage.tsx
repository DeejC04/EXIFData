interface StatusMessageProps {
    text: string;
    isAboveBar: boolean;
    onUndo?: () => void;
}

export default function StatusMessage({ text, isAboveBar, onUndo }: StatusMessageProps) {
    const position = isAboveBar
        ? "bottom-[244px] min-[621px]:bottom-[146px] min-[1081px]:bottom-[92px]"
        : "bottom-2 min-[901px]:bottom-5";

    return (
        <div
            role="status"
            className={`absolute left-1/2 z-40 flex w-max max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-2 rounded-2xl bg-tray py-1.5 pl-[18px] shadow-lift min-[901px]:max-w-[calc(100%-32px)] ${onUndo ? "pr-2" : "pr-[18px]"} ${position}`}
        >
            <span className="flex min-h-9 items-center">{text}</span>
            {onUndo && (
                <button
                    type="button"
                    onClick={onUndo}
                    className="min-h-9 rounded-[9px] px-[13px] text-changed-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    Undo
                </button>
            )}
        </div>
    );
}
