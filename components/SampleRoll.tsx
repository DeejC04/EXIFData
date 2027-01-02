import type { ExifFields } from "@/app/types/types";
import { writeEditsToPhoto } from "@/lib/exif";

interface SampleRollProps {
    onFilesPicked: (files: File[]) => void;
}

const PHOTO_COUNT = 36;
const portraitNumbers = [5, 9, 16, 19, 20, 22, 24, 25, 26, 30];

let isLoading = false;

const getSampleLens = (number: number) => {
    if ([4, 5, 6, 16, 17, 18].includes(number)) return undefined;
    if (number >= 7 && number <= 12) return "FD 28mm f/2.8";

    return number > 30 ? "FD 135mm f/3.5" : "FD 50mm f/1.4";
}

const createSampleFile = async (number: number) => {
    const isPortrait = portraitNumbers.includes(number);
    const canvas = document.createElement("canvas");
    canvas.width = isPortrait ? 600 : 900;
    canvas.height = isPortrait ? 900 : 600;

    const context = canvas.getContext("2d");

    if (context) {
        context.fillStyle = `hsl(${number * 10} 30% 45%)`;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = "white";
        context.font = "200px sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(String(number), canvas.width / 2, canvas.height / 2);
    }

    const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    const name = `${String(number).padStart(4, "0")}.jpg`;
    const file = new File(image ? [image] : [], name, { type: "image/jpeg" });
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
            const numbers = Array.from({ length: PHOTO_COUNT }, (_, index) => index + 1);
            onFilesPicked(await Promise.all(numbers.map(createSampleFile)));
        } finally {
            isLoading = false;
        }
    };

    return <span hidden ref={(element) => { if (element) loadSamplePhotos(); }} />;
}
