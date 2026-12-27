"use client"

import { useState, type ChangeEvent } from "react";
import piexif from "piexifjs";

export default function ExifTest() {
    const [dataUrl, setDataUrl] = useState<string | null>(null);
    const [make, setMake] = useState<string | null>(null);

    const handleFileChange = (files: ChangeEvent<HTMLInputElement>) => {
        const file = files.target.files?.[0];
        if (!file) {
            console.log("no file");
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setDataUrl(reader.result)
            }
        };

        reader.readAsDataURL(file);
    };

    const insertNewMetadata = (jpegData: string, newMake: string) => {
        const zeroth: Record<number, string | number | number[] | number[][]> = {};
        const exif: Record<number, string | number | number[] | number[][]> = {};
        const gps: Record<number, string | number | number[] | number[][]> = {};

        zeroth[piexif.ImageIFD.Make] = newMake;

        const exifObj = {"0th":zeroth, "Exif":exif, "GPS":gps};
        const exifbytes = piexif.dump(exifObj);
        const newJpeg = piexif.insert(exifbytes, jpegData);
        setDataUrl(newJpeg);

        const checkExif = piexif.load(newJpeg);
        console.log("Saved Make:", checkExif["0th"]?.[piexif.ImageIFD.Make]);
    };

    const handleMakeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setMake(e.target.value);
    };

    const handleButtonClick = () => {
        if (!dataUrl || !make) return;

        insertNewMetadata(dataUrl, make);
    }

    return (
        <main>
            <h1>EXIF Test</h1>
            <input type="file" id="input" onChange={handleFileChange}/>
            <input type="text" value={make ?? ""} onChange={handleMakeChange} />
            <button type="button" onClick={handleButtonClick} > Insert exif </button>
            <a href={dataUrl ?? undefined} download={`test.jpg`}>Download</a>
        </main>
    )
}