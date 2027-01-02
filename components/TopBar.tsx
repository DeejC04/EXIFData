import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";

interface TopBarProps {
    feedbackUrl?: string;
}

export default function TopBar({ feedbackUrl }: TopBarProps) {
    const { resolvedTheme, setTheme } = useTheme();

    const handleThemeToggle = () => {
        const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");

        if (document.startViewTransition) {
            document.startViewTransition(() => flushSync(toggleTheme));
        } else {
            toggleTheme();
        }
    };

    return (
        <header className="flex h-12 shrink-0 items-center pl-5 pr-[7px] text-muted-foreground min-[901px]:px-[calc(var(--page-margin)+20px)]">
            <h1 className="text-[1.04em] font-[620] tracking-[-0.005em] text-foreground [font-stretch:112%]">MetaDelivery</h1>
            <div className="ml-auto flex items-center gap-1.5">
                {feedbackUrl && (
                    <a
                        href={feedbackUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-[9px] px-3 py-2 text-[13px] transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        Feedback
                    </a>
                )}
                <button
                    type="button"
                    onMouseEnter={(e) => { e.currentTarget.title = resolvedTheme === "dark" ? "Switch to light" : "Switch to dark"; }}
                    onClick={handleThemeToggle}
                    className="grid min-[901px]:-mr-[9px] size-9 place-items-center rounded-[9px] transition-colors hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    <Sun size={18} strokeWidth={2} className="hidden dark:block" />
                    <Moon size={18} strokeWidth={2} className="dark:hidden" />
                    <span className="sr-only dark:hidden">Switch to dark</span>
                    <span className="sr-only hidden dark:inline">Switch to light</span>
                </button>
            </div>
        </header>
    );
}
