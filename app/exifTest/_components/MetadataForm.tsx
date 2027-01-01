import type { SubmitEvent } from "react";
import { toast } from "sonner";
import type { ExifFields, Message, RollPhoto } from "@/app/types/types";
import { getEditsFromForm, getFieldDisplay } from "@/lib/edits";
import { checkIfAscii, fields } from "@/lib/exif";

interface MetadataFormProps {
    selectedPhotos: RollPhoto[];
    onApply: (newEdits: ExifFields, clearedFields: (keyof ExifFields)[]) => void;
    onMessageChange: (message: Message | null) => void;
}

export default function MetadataForm({ selectedPhotos, onApply, onMessageChange }: MetadataFormProps) {
    const selectionKey = selectedPhotos.map((photo) => photo.id).join();

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const formData = new FormData(e.currentTarget);

        onMessageChange(null);

        if (selectedPhotos.length === 0) {
            onMessageChange({ type: "error", text: "Choose a photo first" });
            return;
        };

        const allAscii = [...formData.values()].every((value) => {
            if (typeof value !== "string") return true;

            return checkIfAscii(value);
        })

        if (!allAscii) {
            onMessageChange({ type: "error", text: "Invalid character(s)" });
            return;
        }

        const newEdits = getEditsFromForm(formData);
        const clearedFields = fields
            .map((field) => field.name)
            .filter((name) => getFieldDisplay(selectedPhotos, name).value && !newEdits[name]);

        if (Object.keys(newEdits).length === 0 && clearedFields.length === 0) {
            onMessageChange({ type: "error", text: "Fill in at least one field" });
            return;
        }

        onApply(newEdits, clearedFields);
        e.currentTarget.reset();
        toast.success("Metadata fields updated!");
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border p-4">
            <h2 className="break-words font-semibold">
                {selectedPhotos.length === 0 && "Metadata"}
                {selectedPhotos.length === 1 && selectedPhotos[0].file.name}
                {selectedPhotos.length > 1 && `${selectedPhotos.length} photos selected`}
            </h2>
            {selectedPhotos.length === 0 ? (
                <p className="text-sm text-muted-foreground">Select a photo to see and edit its metadata</p>
            ) : (
                <>
                    <div className="divide-y rounded-md border">
                        {fields.map((field) => {
                            const { value, placeholder } = getFieldDisplay(selectedPhotos, field.name);

                            return (
                                <div key={field.name} className="grid grid-cols-[8rem_1fr] items-center">
                                    <label htmlFor={field.name} className="px-3 text-sm text-muted-foreground">{field.label}</label>
                                    <input
                                        key={`${selectionKey}-${value}`}
                                        id={field.name}
                                        name={field.name}
                                        type="text"
                                        autoComplete="off"
                                        defaultValue={value}
                                        placeholder={placeholder}
                                        className={`w-full cursor-pointer bg-transparent px-3 py-2 font-mono text-sm hover:bg-accent focus:cursor-text focus:bg-accent focus:outline-none focus:ring-1 focus:ring-inset focus:ring-ring ${value ? "placeholder:text-amber-500 placeholder-shown:bg-amber-500/10 placeholder-shown:ring-1 placeholder-shown:ring-inset placeholder-shown:ring-amber-500" : "placeholder:text-muted-foreground"}`}
                                    />
                                </div>
                            );
                        })}
                    </div>
                    <button type="submit" className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Apply</button>
                </>
            )}
        </form>
    );
}
