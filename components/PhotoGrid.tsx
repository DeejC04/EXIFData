import { useCallback, useState, type MouseEvent, type ReactNode } from "react";
import Image from "next/image";
import { Check, CircleAlert, Pencil, X } from "lucide-react";
import type { RollPhoto } from "@/app/types/types";

interface PhotoGridProps {
    photos: RollPhoto[];
    selectedPhotoIds: string[];
    highlightedPhotoIds: string[];
    getSummary: (photo: RollPhoto) => string;
    getMissingText: (photo: RollPhoto) => string | undefined;
    hasPendingChange: (photo: RollPhoto) => boolean;
    onPhotoClick: (photoId: string, isShiftHeld: boolean) => void;
    onRemove: (photoId: string) => void;
}

interface GridSize {
    width: number;
    rowHeight: number;
    gap: number;
}

const DEFAULT_ASPECT_RATIO = 3 / 2;
const ROUNDING_ROOM = 0.1;

const getTileHeights = (aspectRatios: number[], { width, rowHeight, gap }: GridSize) => {
    const heights: number[] = [];
    let rowCount = 0;
    let rowRatio = 0;

    const closeRow = (height: number) => {
        heights.push(...Array<number>(rowCount).fill(height));
        rowCount = 0;
        rowRatio = 0;
    };

    for (const aspectRatio of aspectRatios) {
        const currentHeight = (width - gap * (rowCount - 1)) / rowRatio;
        const nextHeight = (width - gap * rowCount) / (rowRatio + aspectRatio);

        if (rowCount > 0 && nextHeight < rowHeight && rowHeight - nextHeight > currentHeight - rowHeight) {
            closeRow(currentHeight);
        }

        rowCount++;
        rowRatio += aspectRatio;
    }

    if (rowCount > 0) {
        closeRow(Math.min(rowHeight, (width - gap * (rowCount - 1)) / rowRatio));
    }

    return heights;
}

export default function PhotoGrid({
    photos,
    selectedPhotoIds,
    highlightedPhotoIds,
    getSummary,
    getMissingText,
    hasPendingChange,
    onPhotoClick,
    onRemove,
}: PhotoGridProps) {
    const [gridSize, setGridSize] = useState<GridSize | null>(null);

    const measureGrid = useCallback((area: HTMLElement) => {
        const updateSize = () => {
            const isWide = window.innerWidth > 900;

            setGridSize({
                width: area.clientWidth - (isWide ? 40 : 32),
                rowHeight: Math.max(104, Math.min(250, window.innerWidth * 0.082, window.innerHeight * 0.165)),
                gap: isWide ? 12 : 8,
            });
        };
        const observer = new ResizeObserver(updateSize);

        observer.observe(area);

        return () => observer.disconnect();
    }, []);

    const aspectRatios = photos.map((photo) => photo.aspectRatio ?? DEFAULT_ASPECT_RATIO);
    const tileHeights = gridSize ? getTileHeights(aspectRatios, gridSize) : [];
    const barSpace = selectedPhotoIds.length > 0 ? "pb-[258px] min-[621px]:pb-[152px] min-[901px]:pb-[164px] min-[1081px]:pb-[110px]" : "pb-14";

    return (
        <main ref={measureGrid} aria-label="Photos" className="min-h-0 flex-1 overflow-hidden">
            <div className={`h-full overflow-y-auto overflow-x-hidden pl-4 pt-1 [mask-image:linear-gradient(#000_calc(100%-52px),transparent_calc(100%-20px))] [scroll-padding:8px_0_258px] [scrollbar-color:color-mix(in_srgb,hsl(var(--foreground))_28%,transparent)_transparent] [scrollbar-width:thin] min-[621px]:[scroll-padding:8px_0_152px] min-[901px]:pl-5 min-[901px]:[scroll-padding:8px_0_164px] min-[1081px]:[scroll-padding:8px_0_110px] ${barSpace}`}>
                <ul style={{ width: gridSize?.width }} className="flex flex-wrap gap-x-2 gap-y-3.5 min-[901px]:gap-x-3">
                    {gridSize && photos.map((photo, index) => (
                        <PhotoTile
                            key={photo.id}
                            photo={photo}
                            isSelected={selectedPhotoIds.includes(photo.id)}
                            isHighlighted={highlightedPhotoIds.includes(photo.id)}
                            width={aspectRatios[index] * tileHeights[index] - ROUNDING_ROOM}
                            height={tileHeights[index]}
                            isPending={selectedPhotoIds.includes(photo.id) && hasPendingChange(photo)}
                            summary={getSummary(photo)}
                            missingText={getMissingText(photo)}
                            onPhotoClick={onPhotoClick}
                            onRemove={onRemove}
                        />
                    ))}
                </ul>
            </div>
        </main>
    );
}

interface PhotoTileProps {
    photo: RollPhoto;
    isSelected: boolean;
    isHighlighted: boolean;
    width: number;
    height: number;
    isPending: boolean;
    summary: string;
    missingText?: string;
    onPhotoClick: (photoId: string, isShiftHeld: boolean) => void;
    onRemove: (photoId: string) => void;
}

function PhotoTile({ photo, isSelected, isHighlighted, width, height, isPending, summary, missingText, onPhotoClick, onRemove }: PhotoTileProps) {
    const frameName = photo.file.name.replace(/\.[^.]+$/, "");
    const isPreviewed = isHighlighted && !isSelected;
    const caption = isPending ? "Not applied yet" : missingText ?? summary;

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
        const tile = e.currentTarget.parentElement;

        onPhotoClick(photo.id, e.shiftKey);

        if (!isSelected) {
            requestAnimationFrame(() => tile?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
        }
    };

    const getRingStyle = () => {
        if (isSelected) return "ring-[3px] ring-foreground ring-offset-2 ring-offset-card dark:ring-2";
        if (isPreviewed) return "ring-[1.5px] ring-foreground/50 ring-offset-2 ring-offset-card";

        return "";
    };

    return (
        <li style={{ width }} className="group relative shrink-0">
            <button
                type="button"
                aria-pressed={isSelected}
                aria-label={`${frameName}, ${caption === summary ? summary : `${summary}, ${caption.toLowerCase()}`}`}
                style={{ height }}
                onClick={handleClick}
                className={`relative block w-full select-none rounded bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-ring ${getRingStyle()}`}
            >
                {photo.thumbnailUrl && (
                    <Image src={photo.thumbnailUrl} alt="" fill draggable={false} className="rounded object-cover" />
                )}
                <span
                    className={`absolute bottom-2 right-2 grid size-6 place-items-center rounded-full ${isSelected ? "bg-[#161616] text-white shadow-[0_0_0_1.5px_#fff,0_1px_5px_rgb(0_0_0/0.4)] dark:bg-white dark:text-[#161616] dark:shadow-[0_0_0_1.5px_rgb(0_0_0/0.5),0_1px_5px_rgb(0_0_0/0.4)]" : `border-[1.5px] border-white/90 bg-black/30 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 ${isPreviewed ? "opacity-100" : "opacity-0"}`}`}
                >
                    {isSelected && <Check size={12} strokeWidth={4} />}
                </span>
            </button>

            <button
                type="button"
                aria-label={`Remove ${frameName}`}
                onClick={() => onRemove(photo.id)}
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/80 text-white opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            >
                <X size={15} strokeWidth={2.4} />
            </button>

            <div className={`mt-2 flex h-[18px] items-center gap-[9px] whitespace-nowrap text-[13px] font-[450] leading-[18px] ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>
                <span className="truncate tabular-nums">{frameName}</span>
                {isPending && (
                    <StatusIcon text="Not applied yet" className="text-changed-foreground">
                        <Pencil size={14} strokeWidth={2.9} />
                    </StatusIcon>
                )}
                {!isPending && missingText && (
                    <StatusIcon text={missingText} className="text-[#3d3d3d] dark:text-[#e2e2e2]">
                        <CircleAlert size={14} strokeWidth={2.6} fill="currentColor" className="[&_line]:stroke-card" />
                    </StatusIcon>
                )}
                <span aria-hidden="true" className={`min-w-0 flex-1 truncate opacity-0 transition-opacity [@media(hover:none)]:opacity-100 ${isPending || missingText ? "" : "group-focus-within:opacity-100 group-hover:opacity-100"}`}>
                    {caption}
                </span>
            </div>
        </li>
    );
}

interface StatusIconProps {
    text: string;
    className: string;
    children: ReactNode;
}

function StatusIcon({ text, className, children }: StatusIconProps) {
    return (
        <span className={`group/status relative -ml-[5px] -mr-1 grid size-[22px] shrink-0 place-items-center ${className}`}>
            {children}
            <span className="sr-only">{text}</span>
            <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-1.5 bottom-full z-10 mb-1 hidden rounded-lg bg-[#1c1c1c] px-[11px] py-1.5 text-[13px] font-medium leading-[19px] text-white shadow-[0_4px_14px_rgb(0_0_0/0.35)] min-[901px]:group-hover/status:block dark:bg-[#f0f0f0] dark:text-[#161616]"
            >
                {text}
            </span>
        </span>
    );
}
