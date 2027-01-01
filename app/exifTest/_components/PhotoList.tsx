import Image from "next/image";
import { X } from "lucide-react";
import type { RollPhoto } from "@/app/types/types";

interface PhotoListProps {
    photos: RollPhoto[];
    selectedPhotoIds: string[];
    onToggle: (photoId: string) => void;
    onSelectAll: () => void;
    onClearSelection: () => void;
    onRemove: (photoId: string) => void;
}

export default function PhotoList({
    photos,
    selectedPhotoIds,
    onToggle,
    onSelectAll,
    onClearSelection,
    onRemove,
}: PhotoListProps) {
    const allSelected = photos.length > 0 && selectedPhotoIds.length === photos.length;

    return (
        <section className="rounded-lg border p-4">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="font-semibold">Photos</h2>
                <div className="flex gap-2">
                    {selectedPhotoIds.length > 0 && (
                        <button
                            type="button"
                            className="rounded-md border px-3 py-1 text-sm hover:bg-accent"
                            onClick={onClearSelection}
                        >
                            Clear selection
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={photos.length === 0 || allSelected}
                        className="rounded-md border px-3 py-1 text-sm hover:bg-accent disabled:opacity-50"
                        onClick={onSelectAll}
                    >
                        Select All
                    </button>
                </div>
            </div>
            {photos.length === 0 && (
                <p className="text-sm text-muted-foreground">No photos yet</p>
            )}
            <ul className="grid max-h-[36rem] grid-cols-3 gap-2 overflow-y-auto">
                {photos.map((photo) => (
                    <li key={photo.id} className="group relative">
                        <button
                            type="button"
                            aria-pressed={selectedPhotoIds.includes(photo.id)}
                            className={`w-full rounded-md border p-1 text-sm ${selectedPhotoIds.includes(photo.id) ? 'border-blue-500 bg-blue-500/10 font-medium' : 'border-transparent hover:bg-accent'}`}
                            onClick={() => onToggle(photo.id)}
                        >
                            <span className="relative block aspect-square rounded bg-muted">
                                {photo.thumbnailUrl && (
                                    <Image src={photo.thumbnailUrl} alt="" fill className="object-contain" />
                                )}
                            </span>
                            <span className="mt-1 block truncate">{photo.file.name}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onRemove(photo.id)}
                            aria-label={`Remove ${photo.file.name}`}
                            className="absolute right-2 top-2 rounded bg-background p-1 text-muted-foreground opacity-0 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100"
                        >
                            <X size={16} />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
