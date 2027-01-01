"use client"

import { useState, type ChangeEvent } from "react";
import { X } from "lucide-react";
import piexif from "piexifjs";
import { RollPhoto, RejectedFile, ExifFields } from "../types/types";
import { checkIfAscii, fileToDataUrl, fields, writeEditsToPhoto } from "@/lib/exif"
import { generateEditedPhotos } from "@/lib/zip";
import { downloadZip } from "client-zip";
import { Progress } from "@/components/ui/progress";

const getEditsFromForm = (formData: FormData): ExifFields => {
    const edits: ExifFields = {};

    for (const field of fields) {
        const text = getTextIfFilled(formData.get(field.name));

        if (text) {
            edits[field.name] = text;
        }
    }

    return edits;
}

const getTextIfFilled = (field: FormDataEntryValue | null) => {
    if (typeof field === "string" && field.trim()) {
        return field.trim();
    } else {
        return undefined;
    }
}

export default function ExifTest() {
    const [rollPhotos, setRollPhotos] = useState<RollPhoto[]>([]);
    const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
    const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
    const [exportProgress, setExportProgress] = useState<{ done: number; total: number } | null>(null);

    const allSelected = rollPhotos.length > 0 && selectedPhotoIds.length === rollPhotos.length;

    const selectedPhotos = rollPhotos.filter((photo) =>
    selectedPhotoIds.includes(photo.id));

    const downloadSingleFile = async () => {
        if (selectedPhotos.length < 1) {
            return;
        }

        const photo = selectedPhotos[0];

        setMessage(null);

        try {
            const blob = await writeEditsToPhoto(photo);
            downloadBlob(blob, photo.file.name);
        } catch {
            setMessage({ type: "error", text: `Could not add metadata to ${photo.file.name}` });
        }
    }

    const downloadFilesAsZip = async (photos: RollPhoto[]) => {
        setMessage(null);
        setExportProgress({ done: 0, total: photos.length });

        let failedPhoto = null as RollPhoto | null;

        try {
            const editedPhotos = generateEditedPhotos(photos, handlePhotoDone, (photo) => { failedPhoto = photo; });
            const blob = await downloadZip(editedPhotos).blob();
            downloadBlob(blob, "photos.zip");
        } catch {
            setMessage({
                type: "error",
                text: failedPhoto
                    ? `Could not add metadata to ${failedPhoto.file.name}`
                    : "Could not create the zip",
            });
        } finally {
            setExportProgress(null);
        }
    }

    const handlePhotoDone = () => {
        setExportProgress((prevProgress) =>
            prevProgress && { ...prevProgress, done: prevProgress.done + 1 }
        );
    }

    const downloadBlob = (blob: Blob, filename: string) => {
        const tempLink = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = tempLink;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(tempLink);
    }

    const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) {
            console.log("no file");
            return;
        }

        const pickedFiles = [...e.target.files];
        
        setMessage(null);

        const jpegFiles: File[] = [];
        const rejectedFiles: RejectedFile[] = [];

        for (const file of pickedFiles) {
            if (file.type === "image/jpeg") {
                jpegFiles.push(file);
            } else {
                rejectedFiles.push({name: file.name, reason: "Not a JPEG"});
            }
        }

        const readableFiles: File[] = [];

        for (const file of jpegFiles) {
            try {
                const dataUrl = await fileToDataUrl(file);
                piexif.load(dataUrl);
                readableFiles.push(file);
            } catch {
                rejectedFiles.push({name: file.name, reason: "Could not read EXIF data"})
            }
        }

        if (rejectedFiles.length > 0) {
            setMessage({ type: "error", text: `Skipped files: ${rejectedFiles.map((file) => `${file.name} - ${file.reason}`).join(", ")}` });
        }

        setRollPhotos((prevRollPhotos) => [
            ...prevRollPhotos, 
            ...readableFiles.map((file) => ({
                id: crypto.randomUUID(),
                file: file,
                edits: {},
            })),
        ]);

        e.target.value = ""
    };

    const handleApply = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const formData = new FormData(e.currentTarget);

        setMessage(null);

        if (selectedPhotoIds.length === 0) {
            setMessage({ type: "error", text: "Choose a photo first" });
            return;
        };

        const allAscii = [...formData.values()].every((value) => {
            if (typeof value !== "string") return true;

            return checkIfAscii(value);
        })

        if (!allAscii) {
            setMessage({ type: "error", text: "Invalid character(s)" });
            return;
        }

        const newEdits = getEditsFromForm(formData);
        const clearedFields = fields
            .map((field) => field.name)
            .filter((name) => getFieldDisplay(name).value && !newEdits[name]);

        if (Object.keys(newEdits).length === 0 && clearedFields.length === 0) {
            setMessage({ type: "error", text: "Fill in at least one field" });
            return;
        }

        setRollPhotos((prevRollPhotos) =>
            prevRollPhotos.map((photo) => {
                if (!selectedPhotoIds.includes(photo.id)) return photo;

                const edits = { ...photo.edits, ...newEdits };

                for (const name of clearedFields) {
                    delete edits[name];
                }

                return { ...photo, edits };
            })
        );

        e.currentTarget.reset();
        setMessage({type: "success", text: "Metadata fields updated!"})
    }

    const handleTogglePhotoSelection = (photoId: string) => {
        setSelectedPhotoIds((prevPhotoIds) => 
            prevPhotoIds.includes(photoId)
        ? prevPhotoIds.filter((id) => id !== photoId)
        : [...prevPhotoIds, photoId]
    );
    };

    const getFieldDisplay = (field: keyof ExifFields) => {
        const selectedPhotosFieldVals = selectedPhotos.map((photo) => photo.edits[field]);
        const isAllEqual = selectedPhotosFieldVals.every((fieldVal) => fieldVal === selectedPhotosFieldVals[0]);

        return isAllEqual
            ? { value: selectedPhotosFieldVals[0] ?? "", placeholder: selectedPhotosFieldVals[0] ? "Clears on Apply" : "None" }
            : { value: "", placeholder: "Mixed" };
    }

    const handlePhotoRemoval = (photoId: string) => {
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
                <p role="alert" className={`rounded-md border px-4 py-2 text-sm ${message.type === "error" ? "border-red-500 text-red-500" : "border-green-500 text-green-500"}`}>
                    {message.text}
                </p>
            )}

            <div className="grid items-start gap-6 md:grid-cols-2">
                <section className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold">Photos</h2>
                        <div className="flex gap-2">
                            {selectedPhotoIds.length > 0 && (
                                <button
                                    type="button"
                                    className="rounded-md border px-3 py-1 text-sm hover:bg-accent"
                                    onClick={() => setSelectedPhotoIds([])}
                                >
                                    Clear selection
                                </button>
                            )}
                            <button
                                type="button"
                                disabled={rollPhotos.length === 0 || allSelected}
                                className="rounded-md border px-3 py-1 text-sm hover:bg-accent disabled:opacity-50"
                                onClick={() => setSelectedPhotoIds(rollPhotos.map((photo) => photo.id))}
                            >
                                Select All
                            </button>
                        </div>
                    </div>
                    {rollPhotos.length === 0 && (
                        <p className="text-sm text-muted-foreground">No photos yet</p>
                    )}
                    <ul className="max-h-[28rem] space-y-1 overflow-y-auto">
                        {rollPhotos.map((photo) => (
                            <li key={photo.id} className="group relative">
                                <button
                                    type="button"
                                    aria-pressed={selectedPhotoIds.includes(photo.id)}
                                    className={`w-full truncate rounded-md border py-2 pl-3 pr-10 text-left text-sm ${selectedPhotoIds.includes(photo.id) ? 'border-blue-500 bg-blue-500/10 font-medium' : 'border-transparent hover:bg-accent'}`}
                                    onClick={() => handleTogglePhotoSelection(photo.id)}
                                >
                                    {photo.file.name}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePhotoRemoval(photo.id)}
                                    aria-label={`Remove ${photo.file.name}`}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground opacity-0 hover:bg-red-500/20 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100"
                                >
                                    <X size={16} />
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>

                <div className="space-y-6">
                    <form onSubmit={handleApply} className="space-y-4 rounded-lg border p-4">
                        <h2 className="break-words font-semibold">
                            {selectedPhotos.length === 0 && "Metadata"}
                            {selectedPhotos.length === 1 && selectedPhotos[0].file.name}
                            {selectedPhotos.length > 1 && `${selectedPhotos.length} photos selected`}
                        </h2>
                        {selectedPhotos.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Select a photo to see and edit its metadata</p>
                        ) : (
                            <>
                                <div className="divide-y rounded-md border">
                                    {fields.map((field) => {
                                        const { value, placeholder } = getFieldDisplay(field.name);

                                        return (
                                            <div key={field.name} className="grid grid-cols-[8rem_1fr] items-center">
                                                <label htmlFor={field.name} className="px-3 text-sm text-muted-foreground">{field.label}</label>
                                                <input
                                                    key={`${selectedPhotoIds.join()}-${value}`}
                                                    id={field.name}
                                                    name={field.name}
                                                    type="text"
                                                    autoComplete="off"
                                                    defaultValue={value}
                                                    placeholder={placeholder}
                                                    className={`w-full cursor-pointer bg-transparent px-3 py-2 font-mono text-sm hover:bg-accent focus:cursor-text focus:bg-accent focus:outline-none focus:ring-1 focus:ring-inset focus:ring-ring ${value ? "placeholder:text-amber-500 placeholder-shown:bg-amber-500/10 placeholder-shown:ring-1 placeholder-shown:ring-inset placeholder-shown:ring-amber-500" : "placeholder:text-muted-foreground"}`}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                                <button type="submit" className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Apply</button>
                            </>
                        )}
                    </form>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            disabled={rollPhotos.length === 0 || exportProgress !== null}
                            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
                            onClick={() => downloadFilesAsZip(rollPhotos)}
                        >
                            Download all
                        </button>
                        {selectedPhotos.length > 0 && (
                            <button
                                type="button"
                                disabled={exportProgress !== null}
                                className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
                                onClick={() => selectedPhotos.length === 1 ? downloadSingleFile() : downloadFilesAsZip(selectedPhotos)}
                            >
                                Download selected ({selectedPhotos.length})
                            </button>
                        )}
                    </div>

                    {exportProgress && (
                        <div className="space-y-2">
                            <p className="text-sm text-muted-foreground">
                                {exportProgress.done} of {exportProgress.total} photos ready
                            </p>
                            <Progress value={(exportProgress.done / exportProgress.total) * 100} />
                        </div>
                    )}
                </div>
            </div>
        </main>
    )
}