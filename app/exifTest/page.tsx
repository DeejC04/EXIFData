"use client"

import { useState, type ChangeEvent } from "react";
import { X } from "lucide-react";
import piexif from "piexifjs";
import { RollPhoto, RejectedFile, ExifFields } from "../types/types";

const fieldNames = ["cameraMake", "cameraModel", "lens", "filmStock"] as const; // only used once rn, page will be refactored to have only one source of truth for fields

const insertNewMetadata = (jpegData: string, newMetadata: FormData) => {
    const exifObj = piexif.load(jpegData);

    const zeroth = (exifObj["0th"] ??= {});
    const exif = (exifObj.Exif ??= {});

    const make = newMetadata.get("camera-make");
    const model = newMetadata.get("camera-model")
    const lens = newMetadata.get("lens");
    const filmStock = newMetadata.get("film-stock");


    setTag(zeroth, piexif.ImageIFD.Make, make);
    setTag(zeroth, piexif.ImageIFD.Model, model);
    setTag(exif, piexif.ExifIFD.LensModel, lens);
    setTag(zeroth, piexif.ImageIFD.ImageDescription, filmStock);


    const exifbytes = piexif.dump(exifObj);

    return piexif.insert(exifbytes, jpegData);
};

const setTag = (group: Record<number, unknown>, tag: number, value: FormDataEntryValue | null) => {
    if (typeof value === "string" && value.trim()) {
        group[tag] = value.trim();
    }
}

const getEditsFromForm = (formData: FormData): ExifFields => {
    const edits: ExifFields = {};

    for (const field of fieldNames) {
        const text = getTextIfFilled(formData.get(field));

        if (text) {
            edits[field] = text;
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

const checkIfAscii = (input: string) => {
    const charArray = [...input];
    const allAscii = charArray.every(char => char.charCodeAt(0) < 128);

    return allAscii;
}

const readAsDataUrl = (fileToCheck: File) => 
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            }
        }
        
        reader.onerror = () => reject(new Error("Could not load EXIF"));

        reader.readAsDataURL(fileToCheck);
    });


export default function ExifTest() {
    const [rollPhotos, setRollPhotos] = useState<RollPhoto[]>([]);
    const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
    const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);

    const allSelected = rollPhotos.length > 0 && selectedPhotoIds.length === rollPhotos.length;

    const selectedPhotos = rollPhotos.filter((photo) =>
    selectedPhotoIds.includes(photo.id));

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
                const dataUrl = await readAsDataUrl(file);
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

        const allBlank = [...formData.values()].every((value) => {
            return typeof value === "string" && value.trim() === "";
        });

        if (allBlank) {
            setMessage({ type: "error", text: "Fill in at least one field" });
            return;
        }
        
        const newEdits = getEditsFromForm(formData);

        setRollPhotos((prevRollPhotos) =>
        prevRollPhotos.map((photo) =>
            selectedPhotoIds.includes(photo.id)
            ? { ...photo, edits: { ...photo.edits, ...newEdits } }
            : photo
        )
        );

        setMessage({type: "success", text: "Metadata fields updated!"})
    }

    const handleTogglePhotoSelection = (photoId: string) => {
        setSelectedPhotoIds((prevPhotoIds) => 
            prevPhotoIds.includes(photoId)
        ? prevPhotoIds.filter((id) => id !== photoId)
        : [...prevPhotoIds, photoId]
    );
    };

    const getSharedValue = (field: keyof ExifFields) => {
        const selectedPhotosFieldVals = selectedPhotos.map((photo) => photo.edits[field]);
        const isAllEqual = selectedPhotosFieldVals.every((fieldVal) => fieldVal === selectedPhotosFieldVals[0]);

        return isAllEqual ? selectedPhotosFieldVals[0] ?? "None" : "Mixed";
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
                        <button
                            type="button"
                            disabled={rollPhotos.length === 0}
                            className="rounded-md border px-3 py-1 text-sm hover:bg-accent disabled:opacity-50"
                            onClick={() =>
                                setSelectedPhotoIds(allSelected ? [] : rollPhotos.map((photo) => photo.id))
                            }
                        >
                            {allSelected ? 'Deselect All' : 'Select All'}
                        </button>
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
                    <section className="rounded-lg border p-4">
                        <h2 className="mb-3 font-semibold">Current edits</h2>
                        {selectedPhotos.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Select a photo to see its edits</p>
                        ) : (
                            <dl className="grid grid-cols-[6rem_1fr] gap-y-1 text-sm">
                                <dt className="text-muted-foreground">Filename</dt>
                                <dd className="break-words">
                                    {selectedPhotos.length === 1
                                        ? selectedPhotos[0].file.name
                                        : `${selectedPhotos.length} files selected`}
                                </dd>
                                <dt className="text-muted-foreground">Make</dt>
                                <dd className="break-words">{getSharedValue("cameraMake")}</dd>
                                <dt className="text-muted-foreground">Model</dt>
                                <dd className="break-words">{getSharedValue("cameraModel")}</dd>
                                <dt className="text-muted-foreground">Lens</dt>
                                <dd className="break-words">{getSharedValue("lens")}</dd>
                                <dt className="text-muted-foreground">Film stock</dt>
                                <dd className="break-words">{getSharedValue("filmStock")}</dd>
                            </dl>
                        )}
                    </section>

                    <form onSubmit={handleApply} className="space-y-4 rounded-lg border p-4">
                        <h2 className="font-semibold">Edit selected photos</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="camera-make" className="text-sm font-medium">Camera Make</label>
                                <input id="camera-make" name="cameraMake" type="text" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                            </div>
                            <div>
                                <label htmlFor="camera-model" className="text-sm font-medium">Camera Model</label>
                                <input id="camera-model" name="cameraModel" type="text" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                            </div>
                            <div>
                                <label htmlFor="lens" className="text-sm font-medium">Lens</label>
                                <input id="lens" name="lens" type="text" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                            </div>
                            <div>
                                <label htmlFor="film-stock" className="text-sm font-medium">Film Stock</label>
                                <input id="film-stock" name="filmStock" type="text" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                            </div>
                        </div>
                        <button type="submit" className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Apply</button>
                    </form>
                </div>
            </div>
        </main>
    )
}