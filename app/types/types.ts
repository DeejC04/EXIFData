export interface ExifFields {
  cameraMake?: string;
  cameraModel?: string;
  lens?: string;
  filmStock?: string;
}

export interface RollPhoto {
  id: string;
  file: File;
  edits: ExifFields;
  thumbnailUrl?: string;
  aspectRatio?: number;
}

export interface Message {
  type: "error" | "warning";
  text: string;
}

export interface RejectedFile {
  name: string;
  reason: string;
}