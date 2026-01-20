"use client";

import { useUsername } from "@/hooks/use-username";
import { api } from "@/lib/eden";
import { useRealtime } from "@/lib/realtime-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function RoomPage() {

    const router = useRouter();
    const queryClient = useQueryClient();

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

    const { data: messages } = useQuery({
        queryKey: ["messages", roomId],
        queryFn: async () => {
            const res = await api.messages.get({
                query: {
                    roomId,
                },
            });
            return res.data;
        },
    });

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

            setInput("");
        },
    });

    useRealtime({
        channels: [roomId],
        events: ["chat.message", "chat.destroy"],
        onData: ({ event }) => {
            if (event === "chat.message") {
                // refetch();
                queryClient.invalidateQueries({ queryKey: ["messages", roomId] });
            }

            if (event === "chat.destroy") {
                router.push("/?destroyed=true");
            }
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
                {messages?.messages.length === 0 && (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-zinc-600 text-sm font-mono">
                            No messages yet, start the conversation.
                        </p>
                    </div>
                )}

                {messages?.messages.map((msg) => (
                    <div key={msg.id} className="flex flex-col items-start">
                        <div className="max-w-[80%] group">
                            <div className="flex items-baseline gap-3 mb-1">
                                <span
                                    className={`text-xs font-bold ${
                                        msg.sender === identity
                                            ? "text-green-500"
                                            : "text-blue-500"
                                    }`}
                                >
                                    {msg.sender === identity
                                        ? "YOU"
                                        : msg.sender}
                                </span>

                                <span className="text-[10px] text-zinc-600">
                                    {format(msg.timestamp, "HH:mm")}
                                </span>
                            </div>

                            <p className="text-sm text-zinc-300 leading-relaxed break-all">
                                {msg.text}
                            </p>
                        </div>
                    </div>
                ))}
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
                                    inputRef.current?.focus();
                                }
                            }}
                            className="w-full bg-black border border-zinc-800 focus:border-zinc-700 focus:outline-none transition-colors text-zinc-100 placeholder:text-zinc-700 py-3 pl-8 pr-4 text-sm"
                        />
                    </div>
                    <button
                        onClick={() => {
                            sendMessage({ text: input });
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
