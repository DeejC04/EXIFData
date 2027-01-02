const THUMBNAIL_WIDTH = 400;

const loadImage = (file: File) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
        const fileUrl = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            URL.revokeObjectURL(fileUrl);
            resolve(image);
        };

        image.onerror = () => {
            URL.revokeObjectURL(fileUrl);
            reject(new Error("Could not load photo"));
        };

        image.src = fileUrl;
    });

const drawAtWidth = (source: HTMLImageElement | HTMLCanvasElement, width: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round(width * (source.height / source.width));
    canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);

    return canvas;
}

const shrinkImage = (image: HTMLImageElement) => {
    let width = THUMBNAIL_WIDTH;

    while (width * 2 < image.width) {
        width = width * 2;
    }

    let canvas = drawAtWidth(image, width);

    while (width > THUMBNAIL_WIDTH) {
        width = width / 2;
        canvas = drawAtWidth(canvas, width);
    }

    return canvas;
}

const canvasToJpeg = (canvas: HTMLCanvasElement) =>
    new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error("Could not create thumbnail"));
            }
        }, "image/jpeg", 0.8);
    });

export const createThumbnail = async (file: File) => {
    const image = await loadImage(file);
    const canvas = shrinkImage(image);
    const blob = await canvasToJpeg(canvas);

    return { thumbnailUrl: URL.createObjectURL(blob), aspectRatio: canvas.width / canvas.height };
}
