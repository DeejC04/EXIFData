import piexif from "piexifjs";
import type { ExifFields } from "@/app/types/types";
import { fileToDataUrl, writeEditsToPhoto } from "@/lib/exif";

interface SampleRollProps {
    onFilesPicked: (files: File[]) => Promise<void>;
}

const pictureIds = [
    164, 76, 111, 128, 57, 77, 49, 183, 78, 129, 155, 133,
    100, 142, 74, 58, 50, 124, 108, 22, 146, 190, 85, 195,
    15, 65, 69, 134, 110, 82, 103, 95, 112, 101, 177, 196,
];
const portraitNumbers = [5, 9, 16, 19, 20, 22, 24, 25, 26, 30];

let isLoading = false;

const getSampleLens = (number: number) => {
    if ([4, 5, 6, 16, 17, 18].includes(number)) return undefined;
    if (number >= 7 && number <= 12) return "FD 28mm f/2.8";

    return number > 30 ? "FD 135mm f/3.5" : "FD 50mm f/1.4";
}

const createSampleFile = async (number: number) => {
    const size = portraitNumbers.includes(number) ? "600/900" : "900/600";
    const response = await fetch(`https://picsum.photos/id/${pictureIds[number - 1]}/${size}.jpg`);
    const name = `${String(number).padStart(4, "0")}.jpg`;
    const strippedImage = await fetch(piexif.remove(await fileToDataUrl(await response.blob())));
    const file = new File([await strippedImage.blob()], name, { type: "image/jpeg" });

    if (new URLSearchParams(window.location.search).get("sample") !== "tagged") return file;

    const metadata: ExifFields = { cameraMake: "Canon", cameraModel: "AE-1", filmStock: "Kodak Portra 400" };
    const lens = getSampleLens(number);
    const taggedImage = await writeEditsToPhoto({ id: name, file, existingValues: {}, edits: lens ? { ...metadata, lens } : metadata });

    return new File([taggedImage], name, { type: "image/jpeg" });
}

export default function SampleRoll({ onFilesPicked }: SampleRollProps) {
    const loadSamplePhotos = async () => {
        if (isLoading || !new URLSearchParams(window.location.search).has("sample")) return;

        isLoading = true;

        try {
            const numbers = pictureIds.map((_, index) => index + 1);
            await onFilesPicked(await Promise.all(numbers.map(createSampleFile)));
        } finally {
            isLoading = false;
        }
    };

    return <span hidden ref={(element) => { if (element) loadSamplePhotos(); }} />;
}
