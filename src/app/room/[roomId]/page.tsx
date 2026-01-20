"use client";

import { useUsername } from "@/hooks/use-username";
import { api } from "@/lib/eden";
import { useMutation } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";

export default function RoomPage() {
    const { identity } = useUsername();

    const { roomId } = useParams<{ roomId: string }>();

    const [copied, setCopied] = useState(false);
    const copyButtonText = copied ? "Copied" : "Copy";

    const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
    const timeRemainingClass =
        timeRemaining && timeRemaining < 60 ? "text-red-500" : "text-amber-500";

    const [input, setInput] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    const copyToClipboard = () => {
        const url = window.location.href;
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => {
            setCopied(false);
        }, 2000);
    };

    const { mutate: sendMessage, isPending: isSending } = useMutation({
        mutationFn: async ({ text }: { text: string }) => {
            await api.messages.post(
                {
                    sender: identity,
                    text: text,
                },
                {
                    query: {
                        roomId,
                    },
                },
            );
        },
    });

    const formatTimeRemaining = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
    };

    return (
        <main className="flex flex-col h-screen max-h-sreen overflow-hidden">
            <header className="border-b border-zinc-800 p-4 flex items-center justify-between bg-sinc-900/30">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                        <span className="text-xs text-zinc-500 uppercase">
                            Room ID
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-green-500">
                                {roomId}
                            </span>
                            <button
                                className="text-[10px] bg-zinc-800 hover:bg-zinc-700 px-2 py-0.5 rounded text-zinc-400 hover:text-zinc-200 transition-colors"
                                onClick={copyToClipboard}
                            >
                                {copyButtonText}
                            </button>
                        </div>
                    </div>

                    <div className="h-8 w-px bg-zinc-800"></div>

                    <div className="flex flex-col">
                        <span className="text-xs text-zinc-500 uppercase">
                            Self-Destruct
                        </span>
                        <span
                            className={`text-sm font-bold flex items-center gap-2 ${timeRemainingClass}`}
                        >
                            {timeRemaining
                                ? formatTimeRemaining(timeRemaining)
                                : "--:--"}
                        </span>
                    </div>
                </div>
                <button className="text-xs bg-zinc-800 hover:bg-red-600 px-3 py-1.5 rounded text-zinc-400 hover:text-white font-bold transition-all group flex items-center gap-2 disabled:opacity-50 cursor-pointer">
                    DESTROY NOW
                </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
                {/* Chat content will go here */}
            </div>

            <div className="border-t border-zinc-800 p-4 bg-zinc-900/30">
                <div className="flex gap-4">
                    <div className="flex-1 relative group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-green-500 animate-pulse">{`>`}</span>
                        <input
                            autoFocus
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && input.trim()) {
                                    sendMessage({ text: input });
                                    setInput("");
                                    inputRef.current?.focus();
                                }
                            }}
                            className="w-full bg-black border border-zinc-800 focus:border-zinc-700 focus:outline-none transition-colors text-zinc-100 placeholder:text-zinc-700 py-3 pl-8 pr-4 text-sm"
                        />
                    </div>
                    <button
                        onClick={() => {
                            sendMessage({ text: input });
                            setInput("");
                            inputRef.current?.focus();
                        }}
                        disabled={!input.trim() || isSending}
                        className="bg-zinc-800 text-zinc-400 px-6 text-sm font-bold hover:text-zinc-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        SEND
                    </button>
                </div>
            </div>
        </main>
    );
}
