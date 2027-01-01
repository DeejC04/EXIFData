import { useState } from "react";
import { downloadZip } from "client-zip";
import type { Message, RollPhoto } from "@/app/types/types";
import DownloadButton from "@/components/DownloadButton";
import { Progress } from "@/components/ui/progress";
import { writeEditsToPhoto } from "@/lib/exif";
import { downloadBlob } from "@/lib/files";
import { generateEditedPhotos, getExportMessage } from "@/lib/zip";

interface DownloadPanelProps {
    rollPhotos: RollPhoto[];
    selectedPhotos: RollPhoto[];
    onMessageChange: (message: Message | null) => void;
}

export default function DownloadPanel({ rollPhotos, selectedPhotos, onMessageChange }: DownloadPanelProps) {
    const [exportProgress, setExportProgress] = useState<{ done: number; total: number } | null>(null);

    const downloadSingleFile = async () => {
        if (selectedPhotos.length < 1) {
            return;
        }

        const photo = selectedPhotos[0];

        onMessageChange(null);

        try {
            const blob = await writeEditsToPhoto(photo);
            downloadBlob(blob, photo.file.name);
        } catch {
            onMessageChange({ type: "error", text: `Could not add metadata to ${photo.file.name}` });
        }
    }

    const downloadFilesAsZip = async (photos: RollPhoto[]) => {
        onMessageChange(null);
        setExportProgress({ done: 0, total: photos.length });

        const failedPhotos: RollPhoto[] = [];

        try {
            const editedPhotos = generateEditedPhotos(photos, handlePhotoDone, (photo) => { failedPhotos.push(photo); });
            const blob = await downloadZip(editedPhotos).blob();

            if (failedPhotos.length < photos.length) {
                downloadBlob(blob, "photos.zip");
            }

            onMessageChange(getExportMessage(failedPhotos, photos.length));
        } catch {
            onMessageChange({ type: "error", text: "Could not create the zip" });
        } finally {
            setExportProgress(null);
        }
    }

    const handlePhotoDone = () => {
        setExportProgress((prevProgress) =>
            prevProgress && { ...prevProgress, done: prevProgress.done + 1 }
        );
    }

    return (
        <>
            <div className="flex gap-3">
                <DownloadButton
                    photos={rollPhotos}
                    disabled={rollPhotos.length === 0 || exportProgress !== null}
                    onDownload={() => downloadFilesAsZip(rollPhotos)}
                >
                    Download all
                </DownloadButton>
                {selectedPhotos.length > 0 && (
                    <DownloadButton
                        photos={selectedPhotos}
                        disabled={exportProgress !== null}
                        onDownload={() => selectedPhotos.length === 1 ? downloadSingleFile() : downloadFilesAsZip(selectedPhotos)}
                    >
                        Download selected ({selectedPhotos.length})
                    </DownloadButton>
                )}
            </div>

            {exportProgress && (
                <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                        {exportProgress.done} of {exportProgress.total} photos ready
                    </p>
                    <Progress value={(exportProgress.done / exportProgress.total) * 100} />
                </div>
            )}
        </>
    );
}
