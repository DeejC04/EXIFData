import piexif from "piexifjs";
import { RollPhoto } from "@/app/types/types";

export const fields = [
    { name: "cameraMake", label: "Camera Make", group: "0th", tag: piexif.ImageIFD.Make },
    { name: "cameraModel", label: "Camera Model", group: "0th", tag: piexif.ImageIFD.Model },
    { name: "lens", label: "Lens", group: "Exif", tag: piexif.ExifIFD.LensModel },
    { name: "filmStock", label: "Film Stock", group: "0th", tag: piexif.ImageIFD.ImageDescription },
] as const;

export const checkIfAscii = (input: string) => {
    const charArray = [...input];
    const allAscii = charArray.every(char => char.charCodeAt(0) < 128);

    return allAscii;
}

export const fileToDataUrl = (fileToCheck: File) => 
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

export const writeEditsToPhoto = async (photoToEdit: RollPhoto) => {
    const dataUrl = await fileToDataUrl(photoToEdit.file)
    const exifObj = piexif.load(dataUrl)

    for (const field of fields) {
        const group = (exifObj[field.group] ??= {});
        const editValue = photoToEdit.edits[field.name];

        if (editValue) {
            group[field.tag] = editValue;
        }
    }

    const exifBytes = piexif.dump(exifObj);
    const finalDataUrl = piexif.insert(exifBytes, dataUrl);

    const response = await fetch(finalDataUrl);
    return response.blob();
}