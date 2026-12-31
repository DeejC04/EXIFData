"use client"

import { useState, type ChangeEvent } from "react";
import piexif from "piexifjs";
import { RollPhoto, RejectedFile, ExifMetadata } from "../types/types";

const noteFields = ["cameraMake", "cameraModel", "lens", "filmStock"] as const; // only used once rn, page will be refactored to have only one source of truth for fields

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

const getNotesFromForm = (formData: FormData): ExifMetadata => {
    const notes: ExifMetadata = {};

    for (const field of noteFields) {
        const text = getTextIfFilled(formData.get(field));

        if (text) {
            notes[field] = text;
        }
    }

    return notes;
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

const returnDataURLPromise = (fileToCheck: File) => 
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

    const handleFileChange = async (files: ChangeEvent<HTMLInputElement>) => {
        if (!files.target.files) {
            console.log("no file");
            return;
        }

        const pickedFiles = [...files.target.files];
        
        setMessage(null);

        const validJpegs: File[] = [];
        const rejectedFiles: RejectedFile[] = [];

        for (const file of pickedFiles) {
            if (file.type === "image/jpeg") {
                validJpegs.push(file);
            } else {
                rejectedFiles.push({name: file.name, reason: "Not a JPEG"});
            }
        }

        const fullCheckedJpegs: File[] = [];

        for (const file of validJpegs) {
            try {
                const dataURL = await returnDataURLPromise(file);
                piexif.load(dataURL);
                fullCheckedJpegs.push(file);
            } catch {
                rejectedFiles.push({name: file.name, reason: "Could not read EXIF data"})
            }
        }

        if (rejectedFiles.length > 0) {
            setMessage({ type: "error", text: `Skipped files: ${rejectedFiles.map((file) => `${file.name} - ${file.reason}`).join(", ")}` });
        }

        setRollPhotos((prevRollPhotos) => [
            ...prevRollPhotos, 
            ...fullCheckedJpegs.map((file) => ({
                id: crypto.randomUUID(),
                file: file,
                exifNotes: {},
            })),
        ]);

        files.target.value = ""
    };

    const handleApply = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const formData = new FormData(e.currentTarget);

        setMessage(null);

        if (rollPhotos.length === 0) {
            setMessage({ type: "error", text: "Choose a photo first" });
            return;
        };

        console.log(Object.fromEntries(formData));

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
        
        const metadataObj = getNotesFromForm(formData);

        const updatedPhotos = rollPhotos.map((photo) => ({
            ...photo,
            exifNotes: { ...photo.exifNotes, ...metadataObj }, 
        }));

        setRollPhotos(updatedPhotos);

        setMessage({type: "success", text: "Metadata fields updated!"})
    }

    return (
        <main>
            <p>{rollPhotos.length} photos</p>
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
            {/* {dataUrl && <a href={dataUrl ?? undefined} download="test.jpg">Download</a>} */}
            {message && (
                <p role="alert" className={message.type === "error" ? "text-red-500" : "text-green-500"}>
                    {message.text}
                </p>
            )}
        </main>
    )
}