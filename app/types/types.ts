export interface ExifFields {
  cameraMake?: string;
  cameraModel?: string;
  lens?: string;
  filmStock?: string;
}

export interface RollPhoto {
  id: string;
  file: File;
  existingValues: ExifFields;
  edits: ExifFields;
  thumbnailUrl?: string;
  aspectRatio?: number;
}

export interface Message {
  type: "error" | "warning";
  text: string;
}

export interface ReadableFile {
  file: File;
  existingValues: ExifFields;
}

export interface RejectedFile {
  name: string;
  reason: string;
}