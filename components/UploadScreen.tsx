import { useDropzone } from "react-dropzone";

interface UploadScreenProps {
    onFilesPicked: (files: File[]) => void;
}

export default function UploadScreen({ onFilesPicked }: UploadScreenProps) {
    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        accept: { "image/jpeg": [".jpg", ".jpeg"] },
        noClick: true,
        noKeyboard: true,
        onDrop: (acceptedFiles, rejectedFiles) => {
            onFilesPicked([...acceptedFiles, ...rejectedFiles.map((rejected) => rejected.file)]);
        },
    });

    return (
        <main {...getRootProps()} className="relative mb-1.5 flex flex-1 items-center justify-center px-4 pb-14 min-[901px]:mb-3">
            <input {...getInputProps()} aria-label="Choose photos" />
            <div
                className={`w-full max-w-[440px] rounded-[14px] bg-card px-8 pb-8 pt-9 text-center ${isDragActive ? "shadow-[0_0_0_2px_hsl(var(--primary))]" : "shadow-frame"}`}
            >
                <h2 className="text-[1.3em] font-[620] leading-[1.2] tracking-[-0.015em] [font-stretch:108%]">Drop JPEGs here</h2>
                <button
                    type="button"
                    onClick={open}
                    className="mt-6 min-h-12 w-full rounded-[9px] bg-ink font-semibold text-ink-foreground shadow-button hover:bg-ink-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    Choose photos
                </button>
            </div>
        </main>
    );
}
