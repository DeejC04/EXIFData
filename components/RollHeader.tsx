import type { ChangeEvent, ReactNode } from "react";
import { Plus } from "lucide-react";

interface RollHeaderProps {
    totalCount: number;
    rollSummary: string;
    onFilesPicked: (files: File[]) => void;
    children: ReactNode;
}

export default function RollHeader({ totalCount, rollSummary, onFilesPicked, children }: RollHeaderProps) {
    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const files = [...(e.target.files ?? [])];

        e.target.value = "";

        if (files.length > 0) {
            onFilesPicked(files);
        }
    };

    return (
        <div className="flex shrink-0 flex-wrap items-center gap-x-2 px-3.5 pt-3 min-[901px]:flex-nowrap min-[901px]:gap-x-4 min-[901px]:px-5 min-[901px]:pt-3.5">
            <div className="contents min-[901px]:flex min-[901px]:min-w-0 min-[901px]:flex-1 min-[901px]:items-baseline min-[901px]:gap-3.5">
                <h2 className="flex-1 whitespace-nowrap text-[1.3em] font-[620] leading-[1.2] tracking-[-0.015em] [font-stretch:108%] min-[901px]:flex-none min-[901px]:text-[1.72em]">
                    {totalCount} {totalCount === 1 ? "photo" : "photos"}
                </h2>
                <p className="order-last mt-0.5 basis-full truncate text-[13px] leading-[17px] text-muted-foreground min-[901px]:order-none min-[901px]:mt-0 min-[901px]:basis-auto min-[901px]:text-[1.04em] min-[901px]:leading-[1.45]">
                    {rollSummary}
                </p>
            </div>
            <div className="flex items-center gap-1.5">
                <label className="flex min-h-10 w-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[9px] font-medium transition-colors hover:bg-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring min-[621px]:w-auto min-[621px]:px-4">
                    <Plus size={17} strokeWidth={2.1} />
                    <span className="hidden min-[621px]:inline">Add photos</span>
                    <input type="file" aria-label="Add photos" accept="image/jpeg" multiple onChange={handleFileChange} className="sr-only" />
                </label>
                {children}
            </div>
        </div>
    );
}
