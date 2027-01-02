import { useDropzone } from "react-dropzone";

interface UploadScreenProps {
    loadProgress: number | null;
    onFilesPicked: (files: File[]) => void;
}

export default function UploadScreen({ loadProgress, onFilesPicked }: UploadScreenProps) {
    const isLoading = loadProgress !== null;

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        accept: { "image/jpeg": [".jpg", ".jpeg"] },
        noClick: true,
        noKeyboard: true,
        onDrop: (acceptedFiles, rejectedFiles) => {
            if (isLoading) return;

            onFilesPicked([...acceptedFiles, ...rejectedFiles.map((rejected) => rejected.file)]);
        },
    });

    return (
        <main {...getRootProps()} className="relative mb-1.5 flex flex-1 items-center justify-center px-4 pb-14 min-[901px]:mb-3">
            <input {...getInputProps()} aria-label="Choose photos" />
            <div
                className={`w-full max-w-[440px] rounded-[14px] bg-card px-8 pb-8 pt-9 text-center transition-shadow ${isDragActive && !isLoading ? "shadow-[0_0_0_2px_hsl(var(--primary))]" : "shadow-frame"}`}
            >
                <h2 className="text-[1.3em] font-[620] leading-[1.2] tracking-[-0.015em] [font-stretch:108%]">
                    {isLoading ? "Loading photos" : "Drop JPEGs here"}
                </h2>
                {isLoading ? (
                    <div className="mt-6 flex h-12 items-center">
                        <div
                            role="progressbar"
                            aria-label="Loading photos"
                            aria-valuenow={Math.round(loadProgress * 100)}
                            className="h-1.5 w-full overflow-hidden rounded-full bg-accent"
                        >
                            <div style={{ width: `${loadProgress * 100}%` }} className="h-full rounded-full bg-ink transition-[width]" />
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={open}
                        className="mt-6 min-h-12 w-full rounded-[9px] bg-ink font-semibold text-ink-foreground shadow-button transition-colors hover:bg-ink-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                        Choose photos
                    </button>
                )}
            </div>
        </main>
    );
}
