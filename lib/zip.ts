import { RollPhoto } from "@/app/types/types";
import { writeEditsToPhoto } from "./exif";

export const getFreeName = (fileName: string, usedNames: Set<string>) => {
    const dotIndex = fileName.lastIndexOf(".");
    const baseName = fileName.slice(0, dotIndex);
    const extension = fileName.slice(dotIndex);

    let freeName = fileName;
    let number = 2;

    while (usedNames.has(freeName.toLowerCase())) {
        freeName = `${baseName}-${number}${extension}`;
        number++;
    }

    return freeName;
}

export async function* generateEditedPhotos(
    photos: RollPhoto[],
    onPhotoDone: () => void,
    onPhotoFailed: (photo: RollPhoto) => void,
) {
    const usedNames = new Set<string>();

    for (const photo of photos) {
        let editedPhoto: Blob;

        try {
            editedPhoto = await writeEditsToPhoto(photo);
        } catch (error) {
            onPhotoFailed(photo);
            throw error;
        }

        onPhotoDone();

        const name = getFreeName(photo.file.name, usedNames);

        usedNames.add(name.toLowerCase());

        yield { name, input: editedPhoto };
    }
}
