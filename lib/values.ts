import type { ExifFields, RollPhoto } from "@/app/types/types";
import { checkIfAscii } from "@/lib/exif";

export interface ValueCount {
    values: ExifFields;
    text: string;
    count: number;
}

export const fieldNames = ["cameraMake", "cameraModel", "lens", "filmStock"] as const;

export const getPhotoValues = (photo: RollPhoto): ExifFields => ({ ...photo.existingValues, ...photo.edits });

export const formatPhotoCount = (count: number) => `${count} ${count === 1 ? "photo" : "photos"}`;

export const joinValues = (values: ExifFields, names: (keyof ExifFields)[]) =>
    names.map((name) => values[name]).filter(Boolean).join(" ");

export const countValues = (valuesList: ExifFields[], names: (keyof ExifFields)[]): ValueCount[] => {
    const counts = new Map<string, ValueCount>();

    for (const values of valuesList) {
        const key = JSON.stringify(names.map((name) => values[name] ?? ""));
        const existing = counts.get(key);

        if (existing) {
            existing.count++;
        } else {
            counts.set(key, { values, text: joinValues(values, names), count: 1 });
        }
    }

    return [...counts.values()].sort((a, b) => b.count - a.count);
}

export const getCompleteSetups = (valuesList: ExifFields[]) =>
    countValues(valuesList.filter((values) => fieldNames.every((name) => values[name])), [...fieldNames]);

export const hasChanges = (values: ExifFields, pendingEdits: ExifFields) =>
    fieldNames.some((name) => pendingEdits[name] !== undefined && (values[name] ?? "") !== pendingEdits[name]);

export const getPendingFieldNames = (selectedValues: ExifFields[], pendingEdits: ExifFields) => {
    const isPending = (name: keyof ExifFields) =>
        selectedValues.some((values) => hasChanges(values, { [name]: pendingEdits[name] }));

    return [
        (isPending("cameraMake") || isPending("cameraModel")) && "camera",
        isPending("lens") && "lens",
        isPending("filmStock") && "film",
    ].filter((name) => name !== false);
}

export const canApplyEdits = (selectedValues: ExifFields[], pendingEdits: ExifFields) =>
    selectedValues.some((values) => hasChanges(values, pendingEdits)) &&
    Object.values(pendingEdits).every((value) => checkIfAscii(value ?? ""));

export const getMissingText = (values: ExifFields) => {
    const missingNames = [
        !(values.cameraMake && values.cameraModel) && "camera",
        !values.lens && "lens",
        !values.filmStock && "film",
    ].filter((name) => name !== false);

    return missingNames.length > 0
        ? `No ${new Intl.ListFormat("en", { type: "disjunction" }).format(missingNames)}`
        : undefined;
}

export const getPhotoSummary = (values: ExifFields, rollValues: ExifFields[]) => {
    const camera = joinValues(values, ["cameraMake", "cameraModel"]);
    const commonCamera = countValues(rollValues, ["cameraMake", "cameraModel"])[0]?.text;
    const commonFilm = countValues(rollValues, ["filmStock"])[0]?.text;

    return [
        values.lens || "No lens",
        camera !== commonCamera && (camera || "No camera"),
        (values.filmStock ?? "") !== commonFilm && (values.filmStock || "No film"),
    ].filter(Boolean).join(", ");
}

export const getRollSummary = (valuesList: ExifFields[]) => {
    const cameras = countValues(valuesList, ["cameraMake", "cameraModel"]);
    const films = countValues(valuesList, ["filmStock"]);

    if (![...cameras, ...films].some(({ text }) => text)) return "";

    return [
        cameras.length > 1 ? `${cameras.length} cameras` : cameras[0]?.text || "No camera",
        films.length > 1 ? `${films.length} film stocks` : films[0]?.text || "No film",
    ].join(", ");
}

export const trimValues = (values: ExifFields): ExifFields =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value?.trim()]));

export const withoutFields = (edits: ExifFields, names: (keyof ExifFields)[]) => {
    const remainingEdits = { ...edits };

    for (const name of names) {
        delete remainingEdits[name];
    }

    return remainingEdits;
}

export const setPendingValues = (
    pendingEdits: ExifFields,
    newValues: ExifFields,
    names: (keyof ExifFields)[],
    selectedValues: ExifFields[],
) => {
    const nextEdits = withoutFields(pendingEdits, names);

    for (const name of names) {
        const newValue = newValues[name] ?? "";

        if (selectedValues.some((values) => (values[name] ?? "") !== newValue)) {
            nextEdits[name] = newValue;
        }
    }

    return nextEdits;
}
