
"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Note = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  category_id?: string | null;
};

const emptyForm = {
  title: "",
  content: "",
  tags: "",
};

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadNotes = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/notes`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? "Please sign in again."
            : "Could not load notes."
        );
      }

      setNotes(await response.json());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  function editNote(note: Note) {
    setEditingId(note.id);
    setForm({
      title: note.title,
      content: note.content,
      tags: note.tags.join(", "),
    });
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      title: form.title,
      content: form.content,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/api/notes/${editingId}`
          : `${API_URL}/api/notes`,
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Unable to save note.");
      }

      resetForm();
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(id: string) {
    if (!window.confirm("Are you sure you want to delete this note?")) return;

    try {
      const response = await fetch(`${API_URL}/api/notes/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Unable to delete note.");
      }

      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  const filteredNotes = notes.filter((note) => {
    const text = `${note.title} ${note.content} ${note.tags.join(" ")}`;
    return text.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Notes</h1>
          <p className="mt-2 text-gray-500">
            Save your ideas, thoughts and important information.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
        >
          + Create Note
        </button>
      </div>

      <input
        type="search"
        placeholder="Search notes, content or tags..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-6 w-full rounded-lg border bg-white p-3 outline-none focus:border-blue-500"
      />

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
            {editingId ? "Edit Note" : "Create New Note"}
          </h2>

          <input
            required
            minLength={1}
            maxLength={160}
            placeholder="Note title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-lg border p-3"
          />

          <textarea
            required
            maxLength={10000}
            rows={7}
            placeholder="Write your note here..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="w-full rounded-lg border p-3"
          />

          <input
            placeholder="Tags separated by commas (e.g. college, ideas)"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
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
                  ? "Update Note"
                  : "Save Note"}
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
        <p className="text-gray-500">Loading notes...</p>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-12 text-center">
          <h2 className="text-xl font-semibold text-gray-800">
            {search ? "No matching notes" : "No notes yet"}
          </h2>
          <p className="mt-2 text-gray-500">
            {search
              ? "Try another search."
              : "Click Create Note to save your first idea."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-xl border bg-white p-5 shadow-sm"
            >
              <h3 className="text-lg font-semibold text-gray-900">
                {note.title}
              </h3>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-gray-600">
                {note.content}
              </p>

              {note.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {note.tags.map((tag, index) => (
                    <span
                      key={`${tag}-${index}`}
                      className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 flex gap-2 border-t pt-4">
                <button
                  onClick={() => editNote(note)}
                  className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
                >
                  Edit
                </button>

                <button
                  onClick={() => deleteNote(note.id)}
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
