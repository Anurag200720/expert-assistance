
"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type EventItem = {
    id: string;
    title: string;
    description?: string | null;
    starts_at: string;
    ends_at?: string | null;
    location?: string | null;
};

const emptyForm = {
    title: "",
    description: "",
    starts_at: "",
    ends_at: "",
    location: "",
};

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString();
}

function toLocalInput(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 16);
}

export default function EventsPage() {
    const [events, setEvents] = useState<EventItem[]>([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadEvents = useCallback(async () => {
        try {
            const response = await fetch(`${API_URL}/api/events`, {
                credentials: "include",
            });

            if (!response.ok) {
                throw new Error(
                    response.status === 401
                        ? "Please sign in again."
                        : "Could not load events."
                );
            }

            setEvents(await response.json());
            setError("");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Connection failed.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadEvents();
    }, [loadEvents]);

    function resetForm() {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(false);
    }

    function editEvent(event: EventItem) {
        setEditingId(event.id);
        setForm({
            title: event.title,
            description: event.description || "",
            starts_at: toLocalInput(event.starts_at),
            ends_at: event.ends_at ? toLocalInput(event.ends_at) : "",
            location: event.location || "",
        });
        setShowForm(true);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSaving(true);
        setError("");

        const payload = {
            title: form.title,
            description: form.description || null,
            starts_at: new Date(form.starts_at).toISOString(),
            ends_at: form.ends_at
                ? new Date(form.ends_at).toISOString()
                : null,
            location: form.location || null,
        };

        try {
            const response = await fetch(
                editingId
                    ? `${API_URL}/api/events/${editingId}`
                    : `${API_URL}/api/events`,
                {
                    method: editingId ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify(payload),
                }
            );

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || "Unable to save event.");
            }

            resetForm();
            await loadEvents();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setSaving(false);
        }
    }

    async function deleteEvent(id: string) {
        if (!window.confirm("Are you sure you want to delete this event?")) return;

        try {
            const response = await fetch(`${API_URL}/api/events/${id}`, {
                method: "DELETE",
                credentials: "include",
            });

            if (!response.ok) {
                throw new Error("Unable to delete event.");
            }

            await loadEvents();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Delete failed.");
        }
    }

    return (
        <div className="mx-auto max-w-5xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">My Calendar</h1>
                    <p className="mt-2 text-gray-500">
                        Organize your meetings, plans and important events.
                    </p>
                </div>

                <button
                    onClick={() => {
                        resetForm();
                        setShowForm(true);
                    }}
                    className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
                >
                    + Add Event
                </button>
            </div>

            {error && (
                <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
                    {error}
                </div>
            )}

            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="mb-8 space-y-4 rounded-xl border bg-white p-6 shadow-sm"
                >
                    <h2 className="text-xl font-semibold">
                        {editingId ? "Edit Event" : "Create New Event"}
                    </h2>

                    <input
                        required
                        maxLength={160}
                        placeholder="Event title"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        className="w-full rounded-lg border p-3"
                    />

                    <textarea
                        maxLength={1000}
                        rows={3}
                        placeholder="Event description (optional)"
                        value={form.description}
                        onChange={(e) =>
                            setForm({ ...form, description: e.target.value })
                        }
                        className="w-full rounded-lg border p-3"
                    />

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Start date and time *
                        </label>
                        <input
                            type="datetime-local"
                            required
                            value={form.starts_at}
                            onChange={(e) =>
                                setForm({ ...form, starts_at: e.target.value })
                            }
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            End date and time (optional)
                        </label>
                        <input
                            type="datetime-local"
                            value={form.ends_at}
                            onChange={(e) =>
                                setForm({ ...form, ends_at: e.target.value })
                            }
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <input
                        maxLength={160}
                        placeholder="Location (optional)"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        className="w-full rounded-lg border p-3"
                    />

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Event"
                                    : "Save Event"}
                        </button>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg border px-5 py-3"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <p className="text-gray-500">Loading events...</p>
            ) : events.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-white p-12 text-center">
                    <h2 className="text-xl font-semibold text-gray-800">
                        No events yet
                    </h2>
                    <p className="mt-2 text-gray-500">
                        Click Add Event to schedule your first event.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {events.map((event) => (
                        <div
                            key={event.id}
                            className="rounded-xl border bg-white p-5 shadow-sm"
                        >
                            <h3 className="text-lg font-semibold text-gray-900">
                                {event.title}
                            </h3>

                            {event.description && (
                                <p className="mt-2 text-gray-600">{event.description}</p>
                            )}

                            <div className="mt-4 space-y-2 text-sm text-gray-600">
                                <p>
                                    <strong>Starts:</strong> {formatDate(event.starts_at)}
                                </p>

                                {event.ends_at && (
                                    <p>
                                        <strong>Ends:</strong> {formatDate(event.ends_at)}
                                    </p>
                                )}

                                {event.location && (
                                    <p>
                                        <strong>Location:</strong> {event.location}
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 flex gap-2 border-t pt-4">
                                <button
                                    onClick={() => editEvent(event)}
                                    className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
                                >
                                    Edit
                                </button>

                                <button
                                    onClick={() => deleteEvent(event.id)}
                                    className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
