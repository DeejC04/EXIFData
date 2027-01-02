import { useCallback, useState } from "react";
import Image from "next/image";
import { Check, Pencil, X } from "lucide-react";
import type { RollPhoto } from "@/app/types/types";
import { fitCaption, type Caption } from "@/lib/captions";

interface PhotoGridProps {
    photos: RollPhoto[];
    selectedPhotoIds: string[];
    highlightedPhotoIds: string[];
    getCaption: (photo: RollPhoto) => Caption;
    onPhotoClick: (photoId: string) => void;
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
    getCaption,
    onPhotoClick,
    onRemove,
}: PhotoGridProps) {
    const [gridSize, setGridSize] = useState<GridSize | null>(null);

    const measureGrid = useCallback((area: HTMLElement) => {
        const updateSize = () => {
            const isWide = window.innerWidth > 900;
            const isPhone = window.innerWidth <= 620;
            const smallestHeight = window.innerWidth <= 1080 ? 138 : 120;
            const fittedHeight = Math.min(270, window.innerWidth * 0.09, window.innerHeight * 0.18);

            setGridSize({
                width: area.clientWidth - (isWide ? 40 : 28),
                rowHeight: isPhone ? 145 : Math.max(smallestHeight, fittedHeight),
                gap: isWide ? 12 : isPhone ? 10 : 8,
            });
        };
        const observer = new ResizeObserver(updateSize);

        observer.observe(area);

        return () => observer.disconnect();
    }, []);

    const aspectRatios = photos.map((photo) => photo.aspectRatio ?? DEFAULT_ASPECT_RATIO);
    const tileHeights = gridSize ? getTileHeights(aspectRatios, gridSize) : [];

    return (
        <main ref={measureGrid} aria-label="Photos" className="min-h-0 flex-1 overflow-hidden rounded-b-[14px]">
            <div className="h-full overflow-y-auto overflow-x-hidden pb-[190px] pl-3.5 pt-[5px] [overflow-anchor:none] [scroll-padding:10px_0_190px] [scrollbar-color:hsl(var(--outline))_transparent] [scrollbar-width:thin] min-[621px]:pb-[154px] min-[621px]:[scroll-padding:10px_0_154px] min-[901px]:pl-5 min-[1081px]:pb-[100px] min-[1081px]:[scroll-padding:10px_0_100px]">
                <ul style={{ width: gridSize?.width }} className="flex flex-wrap gap-x-2.5 gap-y-3 min-[621px]:gap-x-2 min-[901px]:gap-x-3 min-[901px]:gap-y-[13px]">
                    {gridSize && photos.map((photo, index) => (
                        <PhotoTile
                            key={photo.id}
                            photo={photo}
                            isSelected={selectedPhotoIds.includes(photo.id)}
                            isHighlighted={highlightedPhotoIds.includes(photo.id)}
                            width={aspectRatios[index] * tileHeights[index] - ROUNDING_ROOM}
                            height={tileHeights[index]}
                            caption={getCaption(photo)}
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
    caption: Caption;
    onPhotoClick: (photoId: string) => void;
    onRemove: (photoId: string) => void;
}

const captionStyles = {
    normal: "",
    missing: "font-[560] text-foreground",
    pending: "font-semibold text-changed-foreground",
};

function PhotoTile({ photo, isSelected, isHighlighted, width, height, caption, onPhotoClick, onRemove }: PhotoTileProps) {
    const frameName = photo.file.name.replace(/\.[^.]+$/, "");
    const isPreviewed = isHighlighted && !isSelected;
    const captionGap = width < 130 ? 6 : 8;
    const { text, hasIcon, isTight } = fitCaption(caption, frameName, width, captionGap);

    const getRingStyle = () => {
        if (isSelected) return "ring-2 ring-foreground ring-offset-2 ring-offset-card";
        if (isPreviewed) return "ring-[1.5px] ring-outline ring-offset-2 ring-offset-card";

        return "";
    };

    return (
        <li style={{ width }} className="group relative shrink-0">
            <button
                type="button"
                aria-pressed={isSelected}
                aria-label={`${frameName}, ${caption.description}`}
                style={{ height }}
                onClick={() => onPhotoClick(photo.id)}
                className={`group/photo relative block w-full select-none rounded bg-muted transition-shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-ring ${getRingStyle()}`}
            >
                {photo.thumbnailUrl && (
                    <Image src={photo.thumbnailUrl} alt="" fill draggable={false} className="rounded object-cover" />
                )}
                <span
                    className={`absolute bottom-2 right-2 grid size-[22px] place-items-center rounded-full transition-opacity ${isSelected ? "bg-[#161616] text-white shadow-[0_0_0_1.5px_#fff] dark:bg-white dark:text-[#161616] dark:shadow-[0_0_0_1.5px_rgb(0_0_0/0.55)]" : `border-[1.5px] border-white bg-black/30 group-focus-visible/photo:opacity-100 group-hover:opacity-100 ${isPreviewed ? "opacity-100" : "opacity-0"}`}`}
                >
                    {isSelected && <Check size={12} strokeWidth={4} />}
                </span>
            </button>

            <button
                type="button"
                aria-label={`Remove ${frameName}`}
                onClick={() => onRemove(photo.id)}
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/[0.78] text-white opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-hover:opacity-100 [@media(hover:none)]:size-[26px] [@media(hover:none)]:bg-black/60 [@media(hover:none)]:opacity-100"
            >
                <X size={14} strokeWidth={2.4} />
            </button>

            <div
                aria-hidden="true"
                title={caption.description}
                style={{ gap: isTight || (caption.status === "pending" && width < 130) ? 5 : captionGap }}
                className="mt-[7px] flex h-[18px] items-center whitespace-nowrap text-[13px] leading-[18px] text-muted-foreground"
            >
                <span className={`min-w-0 truncate tabular-nums transition-colors ${isSelected ? "text-foreground" : ""}`}>{frameName}</span>
                {text && (
                    <span className={`min-w-0 shrink-[999] truncate transition-colors ${captionStyles[caption.status]} ${caption.isApplied ? "animate-land motion-reduce:text-foreground" : ""} ${isTight ? "tracking-[-0.02em] [font-stretch:78%]" : ""}`}>
                        {text}
                    </span>
                )}
                {hasIcon && (
                    <span className={`relative h-3 shrink-0 ${caption.isApplied ? "w-3" : "w-[11px]"} ${width < 130 ? "-ml-0.5" : "-ml-1"}`}>
                        <Pencil
                            size={11}
                            strokeWidth={2.6}
                            className={`absolute left-0 top-0 animate-appear text-changed-foreground transition-opacity ${caption.isApplied ? "opacity-0" : ""}`}
                        />
                        {caption.isApplied && (
                            <Check size={12} strokeWidth={3.4} className="absolute left-0 top-0 animate-seen text-foreground opacity-0 motion-reduce:opacity-100" />
                        )}
                    </span>
                )}
            </div>
        </li>
    );
}
