import type { ExifFields, RollPhoto } from "@/app/types/types";
import { fields } from "./exif";

export const getEditsFromForm = (formData: FormData): ExifFields => {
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

export const getFieldDisplay = (photos: RollPhoto[], field: keyof ExifFields) => {
    const values = photos.map((photo) => photo.edits[field]);
    const isAllEqual = values.every((value) => value === values[0]);

    return isAllEqual
        ? { value: values[0] ?? "", placeholder: values[0] ? "Clears on Apply" : "None" }
        : { value: "", placeholder: "Mixed" };
}

export const applyEdits = (photo: RollPhoto, newEdits: ExifFields, clearedFields: (keyof ExifFields)[]): RollPhoto => {
    const edits = { ...photo.edits, ...newEdits };

    for (const name of clearedFields) {
        delete edits[name];
    }

    return { ...photo, edits };
}
