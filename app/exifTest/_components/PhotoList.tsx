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
            <ul className="max-h-[28rem] space-y-1 overflow-y-auto">
                {photos.map((photo) => (
                    <li key={photo.id} className="group relative">
                        <button
                            type="button"
                            aria-pressed={selectedPhotoIds.includes(photo.id)}
                            className={`w-full truncate rounded-md border py-2 pl-3 pr-10 text-left text-sm ${selectedPhotoIds.includes(photo.id) ? 'border-blue-500 bg-blue-500/10 font-medium' : 'border-transparent hover:bg-accent'}`}
                            onClick={() => onToggle(photo.id)}
                        >
                            {photo.file.name}
                        </button>
                        <button
                            type="button"
                            onClick={() => onRemove(photo.id)}
                            aria-label={`Remove ${photo.file.name}`}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground opacity-0 hover:bg-red-500/20 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100"
                        >
                            <X size={16} />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
