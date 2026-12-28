"use client"

import { useState, type ChangeEvent } from "react";
import piexif from "piexifjs";

const insertNewMetadata = (jpegData: string, newMetadata: FormData) => {
    const exifObj = piexif.load(jpegData);

    const zeroth = (exifObj["0th"] ??= {});
    const exif = (exifObj.Exif ??= {});

    const make = newMetadata.get("camera-make");
    const model = newMetadata.get("camera-model")
    const lens = newMetadata.get("lens");
    const filmStock = newMetadata.get("film-stock");


    setTag(zeroth, piexif.ImageIFD.Make, make);
    setTag(zeroth, piexif.ImageIFD.Model, model);
    setTag(exif, piexif.ExifIFD.LensModel, lens);
    setTag(zeroth, piexif.ImageIFD.ImageDescription, filmStock);


    const exifbytes = piexif.dump(exifObj);

    return piexif.insert(exifbytes, jpegData);
};

const setTag = (group: Record<number, unknown>, tag: number, value: FormDataEntryValue | null) => {
    if (typeof value === "string" && value.trim()) {
        group[tag] = value.trim();
    }
}

export default function ExifTest() {
    const [dataUrl, setDataUrl] = useState<string | null>(null);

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

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const formData = new FormData(e.currentTarget);

        if (!dataUrl) return;

        const newJpeg = insertNewMetadata(dataUrl, formData);
        setDataUrl(newJpeg);
    }
    return (
        <main>
            <h1>EXIF Test</h1>
            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="camera-make">Camera Make:</label>
                    <input id="camera-make" name="camera-make" type="text" />
                </div>
                <div>
                    <label htmlFor="camera-model">Camera Model:</label>
                    <input id="camera-model" name="camera-model" type="text" />
                </div>     
                <div>
                    <label htmlFor="lens">Lens:</label>
                    <input id="lens" name="lens" type="text" />
                </div>       
                <div>
                    <label htmlFor="film-stock">Film Stock:</label>
                    <input id="film-stock" name="film-stock" type="text" />
                </div>
                <button type="submit">Submit</button>      
            </form>
            <input type="file" id="input" accept="image/jpeg" onChange={handleFileChange}/>
            <a href={dataUrl ?? undefined} download="test.jpg">Download</a>
        </main>
    )
}