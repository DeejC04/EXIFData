let context: CanvasRenderingContext2D | null = null;

export const getTextWidth = (text: string, fontWeight: number, fontSize: number) => {
    context ??= document.createElement("canvas").getContext("2d");

    if (!context) return 0;

    context.font = `${fontWeight} ${fontSize}px ${getComputedStyle(document.body).fontFamily}`;

    return context.measureText(text).width;
}
