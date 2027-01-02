"use client"

import { useState } from "react";
import type { ExifFields, Message, RollPhoto } from "@/app/types/types";
import { readJpegFiles } from "@/lib/files";
import { getLensGroups } from "@/lib/lenses";
import { createThumbnail } from "@/lib/thumbnail";
import { canApplyEdits, getMissingText, getPendingFieldNames, getPhotoSummary, getPhotoValues, getRollSummary, hasChanges, trimValues } from "@/lib/values";
import DownloadPanel from "./DownloadPanel";
import EditBar from "./EditBar";
import PhotoGrid from "./PhotoGrid";
import RollHeader from "./RollHeader";
import SampleRoll from "./SampleRoll";
import SetupRow from "./SetupRow";
import TopBar from "./TopBar";
import UploadScreen from "./UploadScreen";

const messageStyles = {
    error: "border-red-500 text-red-500",
    warning: "border-amber-500 text-amber-500",
};

export default function RollEditor() {
    const [rollPhotos, setRollPhotos] = useState<RollPhoto[]>([]);
    const [message, setMessage] = useState<Message | null>(null);
    const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
    const [pendingEdits, setPendingEdits] = useState<ExifFields>({});
    const [hoveredLens, setHoveredLens] = useState<string | null>(null);
    
    const selectedPhotos = rollPhotos.filter((photo) => selectedPhotoIds.includes(photo.id));
    const lensGroups = getLensGroups(rollPhotos);

    const handleFilesPicked = async (pickedFiles: File[]) => {
        setMessage(null);

        const { readableFiles, rejectedFiles } = await readJpegFiles(pickedFiles);

        if (rejectedFiles.length > 0) {
            setMessage({ type: "error", text: `Skipped files: ${rejectedFiles.map((file) => `${file.name} - ${file.reason}`).join(", ")}` });
        }

        const newPhotos: RollPhoto[] = readableFiles.map(({ file, existingValues }) => ({
            id: crypto.randomUUID(),
            file: file,
            existingValues,
            edits: {},
        }));

        setRollPhotos((prevRollPhotos) => [...prevRollPhotos, ...newPhotos]);

        for (const newPhoto of newPhotos) {
            try {
                const { thumbnailUrl, aspectRatio } = await createThumbnail(newPhoto.file);

                setRollPhotos((prevRollPhotos) =>
                    prevRollPhotos.map((photo) =>
                        photo.id === newPhoto.id ? { ...photo, thumbnailUrl, aspectRatio } : photo
                    )
                );
            } catch {
                continue;
            }
        }
    };

    const handleApply = () => {
        const trimmedEdits = trimValues(pendingEdits);

        const editedPhotos = rollPhotos.map((photo) =>
            selectedPhotoIds.includes(photo.id) 
            ? { ...photo, 
                edits: { ...photo.edits, ...trimmedEdits }
            }
            : photo
        );

        setRollPhotos(editedPhotos);
        setPendingEdits({});

        return editedPhotos;
    }

    const updateSelection = (newPhotoIds: string[]) => {
        setSelectedPhotoIds(newPhotoIds);

        if (newPhotoIds.length === 0) {
            setPendingEdits({});
        }
    }

    const handleTogglePhotoSelection = (photoId: string) => {
        updateSelection(
            selectedPhotoIds.includes(photoId)
                ? selectedPhotoIds.filter((id) => id !== photoId)
                : [...selectedPhotoIds, photoId]
        );
    };

    const handlePhotoRemoval = (photoId: string) => {
        const removedPhoto = rollPhotos.find((photo) => photo.id === photoId);

        if (removedPhoto?.thumbnailUrl) {
            URL.revokeObjectURL(removedPhoto.thumbnailUrl);
        }

        setRollPhotos((prevRollPhotos) => prevRollPhotos.filter((photo) => photo.id !== photoId));
        updateSelection(selectedPhotoIds.filter((id) => id !== photoId));
    }
    
    const handleToggleAll = () => {
        updateSelection(selectedPhotos.length === rollPhotos.length ? [] : rollPhotos.map((photo) => photo.id));
    };

    const handleToggleLens = (lensName: string) => {
        const lensPhotoIds = lensGroups.find((group) => group.name === lensName)?.photoIds ?? [];
        const otherPhotoIds = selectedPhotoIds.filter((id) => !lensPhotoIds.includes(id));
        const isAllSelected = lensPhotoIds.every((id) => selectedPhotoIds.includes(id));

        updateSelection(isAllSelected ? otherPhotoIds : [...otherPhotoIds, ...lensPhotoIds]);
    };

    const rollValues = rollPhotos.map(getPhotoValues);
    const selectedValues = selectedPhotos.map(getPhotoValues);

    return (
        <div className="flex h-dvh flex-col">
            <TopBar />

            {message && (
                <p role="alert" className={`mx-3 mb-3 animate-fadeIn break-words rounded-md border px-4 py-2 text-sm ${messageStyles[message.type]}`}>
                    {message.text}
                </p>
            )}

            {rollPhotos.length === 0 ? (
                <>
                    {process.env.NODE_ENV === "development" && <SampleRoll onFilesPicked={handleFilesPicked} />}
                    <UploadScreen onFilesPicked={handleFilesPicked} />
                </>
            ) : (
                <div className="relative mx-1.5 mb-1.5 flex min-h-0 flex-1 flex-col rounded-[14px] bg-card pt-3.5 shadow-[0_0_0_1px_hsl(var(--border))] min-[901px]:mx-[--page-margin] min-[901px]:mb-3">
                    <RollHeader totalCount={rollPhotos.length} rollSummary={getRollSummary(rollValues)} onFilesPicked={handleFilesPicked}>
                        <DownloadPanel
                            rollPhotos={rollPhotos}
                            selectedPhotos={selectedPhotos}
                            pendingFieldNames={getPendingFieldNames(selectedValues, pendingEdits)}
                            canApplyEdits={canApplyEdits(selectedValues, pendingEdits)}
                            onApply={handleApply}
                            onMessageChange={setMessage}
                        />
                    </RollHeader>
                    <SetupRow
                        setups={lensGroups.map((group) => ({
                            id: group.name,
                            name: group.name,
                            description: group.hasNoLens ? "no lens" : group.name,
                            photoCount: group.photoIds.length,
                            selectedCount: group.photoIds.filter((id) => selectedPhotoIds.includes(id)).length,
                            isIncomplete: group.hasNoLens,
                        }))}
                        totalCount={rollPhotos.length}
                        selectedCount={selectedPhotos.length}
                        onToggleAll={handleToggleAll}
                        onToggleSetup={handleToggleLens}
                        onSetupHover={setHoveredLens}
                    />
                    <PhotoGrid
                        photos={rollPhotos}
                        selectedPhotoIds={selectedPhotoIds}
                        highlightedPhotoIds={lensGroups.find((group) => group.name === hoveredLens)?.photoIds ?? []}
                        getSummary={(photo) => getPhotoSummary(getPhotoValues(photo), rollValues)}
                        getMissingText={(photo) => getMissingText(getPhotoValues(photo))}
                        hasPendingChange={(photo) => hasChanges(getPhotoValues(photo), pendingEdits)}
                        onPhotoClick={handleTogglePhotoSelection}
                        onRemove={handlePhotoRemoval}
                    />
                    {selectedPhotos.length > 0 && (
                        <EditBar
                            selectedValues={selectedValues}
                            rollValues={rollValues}
                            pendingEdits={pendingEdits}
                            onPendingEditsChange={setPendingEdits}
                            onApply={handleApply}
                            onClearSelection={() => updateSelection([])}
                        />
                    )}
                </div>
            )}
        </div>
    )
}
