import type { RollPhoto } from "@/app/types/types";
import { getPhotoValues } from "@/lib/values";

export interface LensSlot {
    name: string;
    previousNames: string[];
}

export interface LensGroup extends LensSlot {
    hasNoLens: boolean;
    photoIds: string[];
}

const noLensName = "No lens";

const getLensName = (photo: RollPhoto) => getPhotoValues(photo).lens || noLensName;

export const getLensGroups = (rollPhotos: RollPhoto[], lensSlots: LensSlot[]): LensGroup[] => {
    const uniqueLenses = new Set(rollPhotos.map(getLensName));

    const getPosition = (name: string) => {
        const index = lensSlots.findIndex((slot) => slot.name === name);

        return index === -1 ? lensSlots.length : index;
    };

    return [...uniqueLenses]
        .map((name) => ({
            name,
            previousNames: lensSlots.find((slot) => slot.name === name)?.previousNames ?? [],
            hasNoLens: name === noLensName,
            photoIds: rollPhotos.filter((photo) => getLensName(photo) === name).map((photo) => photo.id),
        }))
        .sort((a, b) =>
            Number(a.hasNoLens) - Number(b.hasNoLens) ||
            getPosition(a.name) - getPosition(b.name) ||
            b.photoIds.length - a.photoIds.length
        );
}

export const renameLensSlot = (lensGroups: LensGroup[], editedPhotoIds: string[], newLens?: string): LensSlot[] => {
    if (!newLens || lensGroups.some((group) => group.name === newLens)) return lensGroups;

    const renamedGroup = lensGroups.find((group) =>
        !group.hasNoLens && group.photoIds.every((id) => editedPhotoIds.includes(id))
    );

    return lensGroups.map((group) =>
        group === renamedGroup
            ? { name: newLens, previousNames: [...group.previousNames, group.name] }
            : group
    );
}
