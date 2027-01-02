import type { ExifFields } from "@/app/types/types";
import { getTextWidth } from "@/lib/text";
import { countValues, getFocalLength, getMissingNames, getPendingFieldNames, joinValues } from "@/lib/values";

export interface Caption {
    parts: string[];
    description: string;
    status: "normal" | "missing" | "pending";
    isApplied: boolean;
}

export interface RollDetails {
    commonCamera?: string;
    commonFilm?: string;
    isMostlyTagged: boolean;
}

const captionOrder = ["lens", "film", "camera"] as const;
const fontSize = 13;
const valueWeight = 600;
const frameWeight = 450;
const iconRoom = 15;
const spareRoom = 3;

const getCamera = (values: ExifFields) => joinValues(values, ["cameraMake", "cameraModel"]);

const formatOrList = (names: string[]) => new Intl.ListFormat("en", { type: "disjunction" }).format(names);

export const getRollDetails = (rollValues: ExifFields[]): RollDetails => ({
    commonCamera: countValues(rollValues, ["cameraMake", "cameraModel"])[0]?.text,
    commonFilm: countValues(rollValues, ["filmStock"])[0]?.text,
    isMostlyTagged: rollValues.filter((values) => getMissingNames(values).length > 0).length * 2 <= rollValues.length,
});

export const getCaption = (values: ExifFields, pendingEdits: ExifFields, isApplied: boolean, roll: RollDetails): Caption => {
    const camera = getCamera(values);
    const missingNames = getMissingNames(values);
    const description = [
        camera,
        values.lens,
        values.filmStock,
        missingNames.length > 0 && `no ${formatOrList(missingNames)}`,
    ].filter(Boolean).join(", ");

    const pendingNames = getPendingFieldNames([values], pendingEdits);

    if (pendingNames.length > 0) {
        const nextValues = { ...values, ...pendingEdits };
        const nextTexts = {
            lens: nextValues.lens,
            film: nextValues.filmStock,
            camera: getCamera(nextValues),
        };
        const parts = captionOrder
            .filter((name) => pendingNames.includes(name))
            .map((name) => nextTexts[name]?.trim() || `No ${name}`);

        return { parts, description: `${description}, changing to ${parts.join(", ")}, not applied yet`, status: "pending", isApplied: false };
    }

    if (missingNames.length > 0 && roll.isMostlyTagged) {
        const otherMissing = missingNames.filter((name) => name !== "lens").map((name) => `no ${name}`);

        return { parts: [values.lens || "No lens", ...otherMissing], description, status: "missing", isApplied };
    }

    const parts = [
        values.lens ?? "",
        camera === roll.commonCamera ? "" : camera,
        values.filmStock === roll.commonFilm ? "" : values.filmStock ?? "",
    ].filter((part) => part !== "");

    if (isApplied && parts.length === 0) {
        parts.push(values.filmStock || camera || "Cleared");
    }

    return { parts, description, status: "normal", isApplied };
}

export const fitCaption = ({ parts, status, isApplied }: Caption, frameName: string, tileWidth: number, gap: number) => {
    const fullRoom = tileWidth - getTextWidth(frameName, frameWeight, fontSize) - gap - spareRoom;
    const roomWithIcon = fullRoom - iconRoom;
    const room = status === "pending" || isApplied ? roomWithIcon : fullRoom;
    const shortest = getFocalLength(parts[0]) ?? parts[0] ?? "";
    const text = [parts.join(", "), parts[0] ?? ""].find((option) => getTextWidth(option, valueWeight, fontSize) <= room) ?? shortest;
    const textWidth = getTextWidth(text, valueWeight, fontSize);
    const hasIcon = status === "pending" || (isApplied && textWidth <= roomWithIcon);

    return { text, hasIcon, isTight: textWidth > (hasIcon ? roomWithIcon : fullRoom) };
}
