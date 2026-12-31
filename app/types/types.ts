import axios, { CancelTokenSource } from "axios";

export interface FileProps {
  fileName: string;
  uploadProgress?: number;
  fileExtension?: string;
  previewImage: string;
  removeFunction: any;
}

export interface FileWithPreview extends File {
  preview: string;
}

export interface UploadProgress {
  progress: number;
  File: File & { path?: string };
  source: CancelTokenSource | null;
  publicID: string;
  previewBase64: string;
}

export interface ExifMetadata {
  cameraMake?: string;
  cameraModel?: string;
  lens?: string;
  filmStock?: string;
}

export interface RollPhoto {
  id: string;
  file: File;
  exifNotes: ExifMetadata;
}

export interface RejectedFile {
  name: string;
  reason: string;
}