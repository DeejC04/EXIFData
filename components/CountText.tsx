import { useState } from "react";

interface CountTextProps {
    text: string;
}

export default function CountText({ text }: CountTextProps) {
    const [current, setCurrent] = useState({ text, hasChanged: false });

    if (text !== current.text) {
        setCurrent({ text, hasChanged: true });
    }

    return <span key={text} className={current.hasChanged ? "animate-bump" : ""}>{text}</span>;
}
