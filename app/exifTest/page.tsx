"use client"

import { useState, type ChangeEvent } from "react";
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
    
    return (
        <main>
            <p>{rollPhotos.length} photos</p>
            <div>
                <ul>
                {rollPhotos.map((photo) => (
                    <li key={photo.id}>
                        <button type="button" 
                        className={`text-left hover:underline ${selectedPhotoIds.includes(photo.id) ? 'font-bold text-blue-600' : 'text-gray-700'}`}
                        onClick={() => handleTogglePhotoSelection(photo.id)}
                        >{photo.file.name}</button>
                    </li>
                ))}
                </ul>
                <button
                    onClick={() =>
                        setSelectedPhotoIds(allSelected ? [] : rollPhotos.map((photo) => photo.id))
                    }
                    >
                    {allSelected ? 'Deselect All' : 'Select All'}
                </button>
            </div>
            <h1>EXIF Test</h1>
            <form onSubmit={handleApply}>
                <div>
                    <label htmlFor="camera-make">Camera Make:</label>
                    <input id="camera-make" name="cameraMake" type="text" />
                </div>
                <div>
                    <label htmlFor="camera-model">Camera Model:</label>
                    <input id="camera-model" name="cameraModel" type="text" />
                </div>     
                <div>
                    <label htmlFor="lens">Lens:</label>
                    <input id="lens" name="lens" type="text" />
                </div>       
                <div>
                    <label htmlFor="film-stock">Film Stock:</label>
                    <input id="film-stock" name="filmStock" type="text" />
                </div>
                <button type="submit">Apply</button>      
            </form>
            <input type="file" id="input" accept="image/jpeg" multiple onChange={handleFileChange}/>
            {message && (
                <p role="alert" className={message.type === "error" ? "text-red-500" : "text-green-500"}>
                    {message.text}
                </p>
            )}   

            {selectedPhotoIds.length > 0 && (
                <div>
                    <p>
                        Filename:
                        {selectedPhotos.length === 1
                            ? selectedPhotos[0].file.name
                            : `${selectedPhotos.length} files selected`}
                    </p>
                    <p>Make: {getSharedValue("cameraMake")}</p>
                    <p>Model: {getSharedValue("cameraModel")}</p>
                    <p>Lens: {getSharedValue("lens")}</p>
                    <p>Film stock: {getSharedValue("filmStock")}</p>
                </div>
            )}
        </main>
    )
}