import type { ReactNode } from "react";
import type { RollPhoto } from "@/app/types/types";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface DownloadButtonProps {
    photos: RollPhoto[];
    disabled: boolean;
    onDownload: () => void;
    children: ReactNode;
}

export default function DownloadButton({ photos, disabled, onDownload, children }: DownloadButtonProps) {
    const missingCount = photos.filter((photo) => Object.keys(photo.edits).length === 0).length;

    if (missingCount === 0) {
        return (
            <Button type="button" variant="outline" disabled={disabled} onClick={onDownload}>
                {children}
            </Button>
        );
    }

    const isSinglePhoto = photos.length === 1;

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button type="button" variant="outline" disabled={disabled}>
                    {children}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        {isSinglePhoto ? "Download this photo?" : `Download ${photos.length} photos?`}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        {isSinglePhoto
                            ? "No metadata has been added to it."
                            : `No metadata has been added to ${missingCount} of them.`}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onDownload}>Download</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
