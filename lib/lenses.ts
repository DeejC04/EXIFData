import type { RollPhoto } from "@/app/types/types";
import { getPhotoValues } from "@/lib/values";

const noLensName = "No lens";

const getLensName = (photo: RollPhoto) => getPhotoValues(photo).lens || noLensName;

export const getLensGroups = (rollPhotos: RollPhoto[]) => {
    const uniqueLenses = new Set(rollPhotos.map(getLensName));

    return [...uniqueLenses]
        .map((name) => ({
            name,
            hasNoLens: name === noLensName,
            photoIds: rollPhotos.filter((photo) => getLensName(photo) === name).map((photo) => photo.id),
        }))
        .sort((a, b) => Number(a.hasNoLens) - Number(b.hasNoLens) || b.photoIds.length - a.photoIds.length);
}
