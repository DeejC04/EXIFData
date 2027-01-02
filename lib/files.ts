import piexif from "piexifjs";
import type { ReadableFile, RejectedFile } from "@/app/types/types";
import { fileToDataUrl, getExistingValues } from "./exif";

export const readJpegFiles = async (files: File[], onProgress: (progress: number) => void) => {
    const jpegFiles: File[] = [];
    const rejectedFiles: RejectedFile[] = [];

    for (const file of files) {
        if (file.type === "image/jpeg") {
            jpegFiles.push(file);
        } else {
            rejectedFiles.push({name: file.name, reason: "Not a JPEG"});
        }
    }

    const readableFiles: ReadableFile[] = [];

    for (const [index, file] of jpegFiles.entries()) {
        try {
            const dataUrl = await fileToDataUrl(file);
            const existingValues = getExistingValues(piexif.load(dataUrl));
            readableFiles.push({ file, existingValues });
        } catch {
            rejectedFiles.push({name: file.name, reason: "Could not read EXIF data"})
        }

        onProgress((index + 1) / jpegFiles.length);
    }

    return { readableFiles, rejectedFiles };
}

export const downloadBlob = (blob: Blob, filename: string) => {
    const tempLink = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = tempLink;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(tempLink);
}
