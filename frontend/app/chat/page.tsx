
"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import type { UploadedDocument } from "@/types/workspace";
import {
    Bot,
    FileText,
    Paperclip,
    Send,
    Upload,
    User,
    Loader2,
    AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Message = {
    id: string;
    role: "user" | "assistant";
    content: string;
};

export default function ChatPage() {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: "welcome",
            role: "assistant",
            content:
                "Welcome to Expert Assistant! Upload documents to your Knowledge Files or ask a question. AI integration will be added in Day 2.",
        },
    ]);

    const [prompt, setPrompt] = useState("");
    const [documents, setDocuments] = useState<UploadedDocument[]>([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    async function loadDocuments() {
        try {
            const data = await apiFetch<UploadedDocument[]>("/api/documents");
            setDocuments(data);
        } catch {
            setError("Could not load your Knowledge Files. Please sign in again.");
        }
    }

    useEffect(() => {
        void loadDocuments();
    }, []);

    async function handleUpload(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];
        if (!file) return;

        setError("");

        const allowedExtensions = [".pdf", ".txt", ".md"];
        const extension = file.name
            .substring(file.name.lastIndexOf("."))
            .toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            setError("Only PDF, TXT and MD files are allowed.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("File size must not exceed 5 MB.");
            event.target.value = "";
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setUploading(true);

        try {
            await apiFetch<UploadedDocument>("/api/documents/upload", {
                method: "POST",
                body: formData,
            });

            await loadDocuments();
        } catch (err) {
            setError(
                err instanceof ApiError
                    ? err.message
                    : "Document upload failed. Please try again."
            );
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    }

    async function handleSend(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const text = prompt.trim();
        if (!text || loading) return;

        const userMessage: Message = {
            id: crypto.randomUUID(),
            role: "user",
            content: text,
        };

        setMessages((previous) => [...previous, userMessage]);
        setPrompt("");
        setLoading(true);
        setError("");

        // Day 1 placeholder only. This is not a real AI response.
        await new Promise((resolve) => setTimeout(resolve, 700));

        setMessages((previous) => [
            ...previous,
            {
                id: crypto.randomUUID(),
                role: "assistant",
                content:
                    "[Day 1 UI Ready] Your message has been received. Real AI responses and document-based answers will be connected during Day 2 AI integration.",
            },
        ]);

        setLoading(false);
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">
                    AI Assistant
                </h1>
                <p className="text-muted-foreground mt-1">
                    Your workspace for conversations and knowledge files.
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
                <Card className="flex min-h-[650px] flex-col overflow-hidden">
                    <div className="flex items-center gap-3 border-b p-4">
                        <div className="rounded-full bg-primary/10 p-2">
                            <Bot className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h2 className="font-semibold">Expert Assistant</h2>
                            <p className="text-xs text-muted-foreground">
                                Day 1 workspace
                            </p>
                        </div>
                    </div>

                    <div className="flex-1 space-y-4 overflow-y-auto p-4">
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex gap-3 ${message.role === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                    }`}
                            >
                                {message.role === "assistant" && (
                                    <div className="h-8 w-8 shrink-0 rounded-full bg-primary/10 flex items-center justify-center">
                                        <Bot className="h-4 w-4" />
                                    </div>
                                )}

                                <div
                                    className={`max-w-[80%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm ${message.role === "user"
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-muted"
                                        }`}
                                >
                                    {message.content}
                                </div>

                                {message.role === "user" && (
                                    <div className="h-8 w-8 shrink-0 rounded-full bg-muted flex items-center justify-center">
                                        <User className="h-4 w-4" />
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Preparing response...
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="mx-4 mb-2 flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                            <AlertCircle className="h-4 w-4" />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSend} className="flex gap-2 border-t p-4">
                        <Input
                            value={prompt}
                            onChange={(event) => setPrompt(event.target.value)}
                            placeholder="Ask your assistant something..."
                            disabled={loading}
                        />
                        <Button type="submit" disabled={loading || !prompt.trim()}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </Card>

                <Card className="h-fit p-4">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-semibold">Knowledge Files</h2>
                            <p className="text-xs text-muted-foreground">
                                Your uploaded documents
                            </p>
                        </div>
                        <FileText className="h-5 w-5 text-muted-foreground" />
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.txt,.md"
                        className="hidden"
                        onChange={handleUpload}
                    />

                    <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        {uploading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Upload className="mr-2 h-4 w-4" />
                        )}
                        {uploading ? "Uploading..." : "Upload Document"}
                    </Button>

                    <p className="mt-2 text-xs text-muted-foreground">
                        PDF, TXT, MD · Maximum 5 MB
                    </p>

                    <div className="mt-5 space-y-3">
                        <h3 className="text-sm font-medium">
                            Uploaded Files ({documents.length})
                        </h3>

                        {documents.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No documents uploaded yet.
                            </p>
                        ) : (
                            documents.map((document) => (
                                <div
                                    key={document.id}
                                    className="flex items-start gap-2 rounded-lg border p-3"
                                >
                                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    <div className="min-w-0">
                                        <p className="break-all text-sm font-medium">
                                            {document.filename}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {(document.size_bytes / 1024).toFixed(1)} KB
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
}
