import { useState } from "react";
import { downloadZip } from "client-zip";
import type { Message, RollPhoto } from "@/app/types/types";
import { writeEditsToPhoto } from "@/lib/exif";
import { downloadBlob } from "@/lib/files";
import { getPhotoValues, hasChanges, isUntagged } from "@/lib/values";
import { generateEditedPhotos, getExportMessage } from "@/lib/zip";
import ExportButton, { type ExportScope } from "./ExportButton";

interface DownloadPanelProps {
    rollPhotos: RollPhoto[];
    selectedPhotos: RollPhoto[];
    pendingFieldNames: string[];
    canApplyEdits: boolean;
    onApply: () => RollPhoto[];
    onMessageChange: (message: Message | null) => void;
}

const FINISHED_DURATION = 4000;

const countWithoutMetadata = (photos: RollPhoto[]) =>
    photos.filter((photo) => !hasChanges(photo.existingValues, photo.edits)).length;

export default function DownloadPanel({ rollPhotos, selectedPhotos, pendingFieldNames, canApplyEdits, onApply, onMessageChange }: DownloadPanelProps) {
    const [exportProgress, setExportProgress] = useState<{ done: number; total: number } | null>(null);

    const [finishedExport, setFinishedExport] = useState<{ count: number; selectionKey: string } | null>(null);

    const selectionKey = selectedPhotos.map((photo) => photo.id).join();

    const showFinishedExport = (count: number) => {
        const newFinishedExport = { count, selectionKey };

        setFinishedExport(newFinishedExport);
        setTimeout(() => {
            setFinishedExport((prevExport) => prevExport === newFinishedExport ? null : prevExport);
        }, FINISHED_DURATION);
    }

    const downloadSingleFile = async (photo: RollPhoto) => {
        onMessageChange(null);

        try {
            const blob = await writeEditsToPhoto(photo);
            downloadBlob(blob, photo.file.name);
            showFinishedExport(1);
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
                showFinishedExport(photos.length - failedPhotos.length);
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

    const exportPhotos = (photos: RollPhoto[]) => {
        if (photos.length === 1) {
            downloadSingleFile(photos[0]);
        } else {
            downloadFilesAsZip(photos);
        }
    }

    const handleExport = (scope: ExportScope) => {
        exportPhotos(scope === "selected" ? selectedPhotos : rollPhotos);
    }

    const handleApplyAndExport = (scope: ExportScope) => {
        const selectedIds = selectedPhotos.map((photo) => photo.id);
        const editedPhotos = onApply();
        const photos = scope === "selected"
            ? editedPhotos.filter((photo) => selectedIds.includes(photo.id))
            : editedPhotos;
        const needsQuestion = countWithoutMetadata(photos) > 0;

        if (!needsQuestion) {
            exportPhotos(photos);
        }

        return { needsQuestion };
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
            canApplyEdits={canApplyEdits}
            exportProgress={exportProgress}
            finishedCount={finishedExport?.selectionKey === selectionKey ? finishedExport.count : 0}
            isRollUntagged={rollPhotos.every((photo) => isUntagged(getPhotoValues(photo)))}
            onExport={handleExport}
            onApplyAndExport={handleApplyAndExport}
        />
    );
}
