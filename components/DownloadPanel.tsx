import { useState } from "react";
import { downloadZip } from "client-zip";
import type { Message, RollPhoto } from "@/app/types/types";
import { writeEditsToPhoto } from "@/lib/exif";
import { downloadBlob } from "@/lib/files";
import { hasChanges } from "@/lib/values";
import { generateEditedPhotos, getExportMessage } from "@/lib/zip";
import ExportButton, { type ExportScope } from "./ExportButton";

interface DownloadPanelProps {
    rollPhotos: RollPhoto[];
    selectedPhotos: RollPhoto[];
    pendingFieldNames: string[];
    onMessageChange: (message: Message | null) => void;
}

const countWithoutMetadata = (photos: RollPhoto[]) =>
    photos.filter((photo) => !hasChanges(photo.existingValues, photo.edits)).length;

export default function DownloadPanel({ rollPhotos, selectedPhotos, pendingFieldNames, onMessageChange }: DownloadPanelProps) {
    const [exportProgress, setExportProgress] = useState<{ done: number; total: number } | null>(null);

    const downloadSingleFile = async (photo: RollPhoto) => {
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

    const handleExport = (scope: ExportScope) => {
        const photos = scope === "selected" ? selectedPhotos : rollPhotos;

        if (photos.length === 1) {
            downloadSingleFile(photos[0]);
        } else {
            downloadFilesAsZip(photos);
        }
    }

    return (
        <ExportButton
            totalCount={rollPhotos.length}
            selectedCount={selectedPhotos.length}
            withoutMetadataCounts={{
                selected: countWithoutMetadata(selectedPhotos),
                all: countWithoutMetadata(rollPhotos),
            }}
            pendingFieldNames={pendingFieldNames}
            canApplyEdits={false}
            exportProgress={exportProgress}
            onExport={handleExport}
        />
    );
}
