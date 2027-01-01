"use client"

import { useState, type ChangeEvent } from "react";
import type { ExifFields, Message, RollPhoto } from "@/app/types/types";
import { applyEdits } from "@/lib/edits";
import { readJpegFiles } from "@/lib/files";
import { createThumbnail } from "@/lib/thumbnail";
import DownloadPanel from "./DownloadPanel";
import MetadataForm from "./MetadataForm";
import PhotoList from "./PhotoList";

const messageStyles = {
    error: "border-red-500 text-red-500",
    warning: "border-amber-500 text-amber-500",
};

export default function RollEditor() {
    const [rollPhotos, setRollPhotos] = useState<RollPhoto[]>([]);
    const [message, setMessage] = useState<Message | null>(null);
    const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);

    const selectedPhotos = rollPhotos.filter((photo) => selectedPhotoIds.includes(photo.id));

    const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) {
            console.log("no file");
            return;
        }

        const pickedFiles = [...e.target.files];
        
        setMessage(null);

        const { readableFiles, rejectedFiles } = await readJpegFiles(pickedFiles);

        if (rejectedFiles.length > 0) {
            setMessage({ type: "error", text: `Skipped files: ${rejectedFiles.map((file) => `${file.name} - ${file.reason}`).join(", ")}` });
        }

        const newPhotos: RollPhoto[] = readableFiles.map((file) => ({
            id: crypto.randomUUID(),
            file: file,
            edits: {},
        }));

        setRollPhotos((prevRollPhotos) => [...prevRollPhotos, ...newPhotos]);

        e.target.value = "";

        for (const newPhoto of newPhotos) {
            try {
                const thumbnailUrl = await createThumbnail(newPhoto.file);

                setRollPhotos((prevRollPhotos) =>
                    prevRollPhotos.map((photo) =>
                        photo.id === newPhoto.id ? { ...photo, thumbnailUrl } : photo
                    )
                );
            } catch {
                continue;
            }
        }
    };

    const handleApply = (newEdits: ExifFields, clearedFields: (keyof ExifFields)[]) => {
        setRollPhotos((prevRollPhotos) =>
            prevRollPhotos.map((photo) =>
                selectedPhotoIds.includes(photo.id) ? applyEdits(photo, newEdits, clearedFields) : photo
            )
        );
    }

    const handleTogglePhotoSelection = (photoId: string) => {
        setSelectedPhotoIds((prevPhotoIds) => 
            prevPhotoIds.includes(photoId)
        ? prevPhotoIds.filter((id) => id !== photoId)
        : [...prevPhotoIds, photoId]
    );
    };

    const handlePhotoRemoval = (photoId: string) => {
        const removedPhoto = rollPhotos.find((photo) => photo.id === photoId);

        if (removedPhoto?.thumbnailUrl) {
            URL.revokeObjectURL(removedPhoto.thumbnailUrl);
        }

        setRollPhotos((prevRollPhotos) => prevRollPhotos.filter((photo) => photo.id !== photoId));
        setSelectedPhotoIds((prevPhotoIds) => prevPhotoIds.filter((id) => id !== photoId));
    }
    
    return (
        <main className="mx-auto max-w-5xl space-y-6 p-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">EXIF Test</h1>
                    <p className="text-sm text-muted-foreground">
                        {rollPhotos.length} photos, {selectedPhotos.length} selected
                    </p>
                </div>
                <label htmlFor="input" className="cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                    Add photos
                    <input type="file" id="input" accept="image/jpeg" multiple onChange={handleFileChange} className="sr-only" />
                </label>
            </div>

            {message && (
                <p role="alert" className={`animate-fadeIn break-words rounded-md border px-4 py-2 text-sm ${messageStyles[message.type]}`}>
                    {message.text}
                </p>
            )}

            <div className="grid items-start gap-6 md:grid-cols-2">
                <PhotoList
                    photos={rollPhotos}
                    selectedPhotoIds={selectedPhotoIds}
                    onToggle={handleTogglePhotoSelection}
                    onSelectAll={() => setSelectedPhotoIds(rollPhotos.map((photo) => photo.id))}
                    onClearSelection={() => setSelectedPhotoIds([])}
                    onRemove={handlePhotoRemoval}
                />

                <div className="space-y-6">
                    <MetadataForm selectedPhotos={selectedPhotos} onApply={handleApply} onMessageChange={setMessage} />
                    <DownloadPanel rollPhotos={rollPhotos} selectedPhotos={selectedPhotos} onMessageChange={setMessage} />
                </div>
            </div>
        </main>
    )
}
