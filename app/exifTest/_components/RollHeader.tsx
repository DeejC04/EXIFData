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
        <div className="flex shrink-0 items-center px-4 pb-3 pt-0.5 min-[901px]:px-5 min-[901px]:pt-1">
            <div>
                <h2 className="whitespace-nowrap text-[1.25em] font-semibold leading-tight tracking-[-0.01em] [font-stretch:106%] min-[901px]:text-[1.72em]">
                    {totalCount} {totalCount === 1 ? "photo" : "photos"}
                </h2>
                {rollSummary && <p className="mt-0.5 hidden font-[450] text-muted-foreground min-[901px]:block">{rollSummary}</p>}
            </div>
            <div className="ml-auto flex items-center gap-0.5 min-[621px]:gap-1.5">
                <label className="flex min-h-[38px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[9px] px-2 transition-colors hover:bg-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring min-[901px]:px-[13px]">
                    <Plus size={16} strokeWidth={1.7} className="hidden min-[901px]:block" />
                    Add photos
                    <input type="file" accept="image/jpeg" multiple onChange={handleFileChange} className="sr-only" />
                </label>
                {children}
            </div>
        </div>
    );
}
