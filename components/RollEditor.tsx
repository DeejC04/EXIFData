"use client"

import { useState } from "react";
import type { ExifFields, Message, RollPhoto } from "@/app/types/types";
import { getCaption, getRollDetails } from "@/lib/captions";
import { readJpegFiles } from "@/lib/files";
import { getLensGroups, renameLensSlot, type LensSlot } from "@/lib/lenses";
import { createThumbnail } from "@/lib/thumbnail";
import { canApplyEdits, getPendingFieldNames, getPhotoValues, getRollSummary, hasChanges, trimValues } from "@/lib/values";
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

interface Selection {
    values: ExifFields[];
    pendingEdits: ExifFields;
    isApplied: boolean;
}

export default function RollEditor() {
    const [rollPhotos, setRollPhotos] = useState<RollPhoto[]>([]);
    const [loadProgress, setLoadProgress] = useState<number | null>(null);
    const [message, setMessage] = useState<Message | null>(null);
    const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
    const [pendingEdits, setPendingEdits] = useState<ExifFields>({});
    const [hoveredLens, setHoveredLens] = useState<string | null>(null);
    const [appliedPhotoIds, setAppliedPhotoIds] = useState<string[]>([]);
    const [lastSelection, setLastSelection] = useState<Selection>({ values: [], pendingEdits: {}, isApplied: false });
    const [lensSlots, setLensSlots] = useState<LensSlot[]>([]);
    
    const selectedPhotos = rollPhotos.filter((photo) => selectedPhotoIds.includes(photo.id));
    const lensGroups = getLensGroups(rollPhotos, lensSlots);
    const selectedValues = selectedPhotos.map(getPhotoValues);
    const selection: Selection = { values: selectedValues, pendingEdits, isApplied: appliedPhotoIds.length > 0 };

    const handleFilesPicked = async (pickedFiles: File[]) => {
        setMessage(null);
        setLensSlots(lensGroups);
        setLoadProgress(0);

        const { readableFiles, rejectedFiles } = await readJpegFiles(pickedFiles, setLoadProgress);

        setLoadProgress(null);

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

        const changedPhotos = selectedPhotos.filter((photo) => hasChanges(getPhotoValues(photo), trimmedEdits));

        setRollPhotos(editedPhotos);
        setPendingEdits({});
        setAppliedPhotoIds(changedPhotos.map((photo) => photo.id));
        setLensSlots(renameLensSlot(lensGroups, selectedPhotoIds, trimmedEdits.lens));

        return editedPhotos;
    }

    const handlePendingEditsChange = (newPendingEdits: ExifFields) => {
        setPendingEdits(newPendingEdits);
        setAppliedPhotoIds([]);
    }

    const updateSelection = (newPhotoIds: string[]) => {
        setSelectedPhotoIds(newPhotoIds);
        setAppliedPhotoIds([]);

        if (newPhotoIds.length === 0) {
            setLastSelection(selection);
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

        setLensSlots(lensGroups);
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
    const shownSelection = selectedPhotos.length > 0 ? selection : lastSelection;
    const rollDetails = getRollDetails(rollValues);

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
                    <UploadScreen loadProgress={loadProgress} onFilesPicked={handleFilesPicked} />
                </>
            ) : (
                <div className="relative mx-1.5 mb-1.5 flex min-h-0 flex-1 flex-col rounded-[14px] bg-card shadow-frame after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-edge min-[901px]:mx-[--page-margin] min-[901px]:mb-3">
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
                            previousNames: group.previousNames,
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
                        getCaption={(photo) => getCaption(
                            getPhotoValues(photo),
                            selectedPhotoIds.includes(photo.id) ? pendingEdits : {},
                            appliedPhotoIds.includes(photo.id),
                            rollDetails,
                        )}
                        onPhotoClick={handleTogglePhotoSelection}
                        onRemove={handlePhotoRemoval}
                    />
                    <EditBar
                        isOpen={selectedPhotos.length > 0}
                        selectedValues={shownSelection.values}
                        rollValues={rollValues}
                        pendingEdits={shownSelection.pendingEdits}
                        onPendingEditsChange={handlePendingEditsChange}
                        isApplied={shownSelection.isApplied}
                        onApply={handleApply}
                        onClearSelection={() => updateSelection([])}
                    />
                </div>
            )}
        </div>
    )
}
