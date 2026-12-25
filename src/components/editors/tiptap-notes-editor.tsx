"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import LinkExtension from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  CheckSquare,
  Code,
  FileCode,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Table2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { Card } from "@/components/ui/primitives";

type SaveState = "idle" | "saving" | "saved" | "error";

export function TiptapNotesEditor({
  questionId,
  initialContent,
}: {
  questionId: string;
  initialContent: Record<string, unknown> | null;
}) {
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const saveSeqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistNote = useCallback(
    async (docJson: Record<string, unknown>, plainText: string) => {
      const seq = ++saveSeqRef.current;
      setSaveState("saving");
      try {
        const res = await fetch("/api/v1/notes", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId,
            content: docJson,
            plainText,
          }),
        });
        if (!res.ok) throw new Error("Failed");
        if (seq === saveSeqRef.current) {
          setSaveState("saved");
        }
      } catch {
        if (seq === saveSeqRef.current) {
          setSaveState("error");
        }
      }
    },
    [questionId]
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      LinkExtension.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder:
          "Document your intuition, step-by-step approach, edge cases, mistakes, and complexity analysis...",
      }),
    ],
    content: initialContent ?? {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Intuition & Approach" }],
        },
        { type: "paragraph" },
      ],
    },
    onUpdate: ({ editor: ed }) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      const json = ed.getJSON() as Record<string, unknown>;
      const text = ed.getText();
      timerRef.current = setTimeout(() => {
        persistNote(json, text);
      }, 1000);
    },
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!editor) {
    return (
      <Card className="p-6 text-xs text-[var(--text-muted)]">
        Loading notes editor...
      </Card>
    );
  }

  const toolbarBtn = (
    active: boolean,
    onClick: () => void,
    label: string,
    icon: React.ReactNode
  ) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`rounded p-1.5 transition-colors cursor-pointer ${
        active
          ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      }`}
    >
      {icon}
    </button>
  );

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {toolbarBtn(
            editor.isActive("bold"),
            () => editor.chain().focus().toggleBold().run(),
            "Bold",
            <Bold className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("italic"),
            () => editor.chain().focus().toggleItalic().run(),
            "Italic",
            <Italic className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("underline"),
            () => editor.chain().focus().toggleUnderline().run(),
            "Underline",
            <UnderlineIcon className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("highlight"),
            () => editor.chain().focus().toggleHighlight().run(),
            "Highlight",
            <Highlighter className="h-3.5 w-3.5" />
          )}
          <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
          {toolbarBtn(
            editor.isActive("heading", { level: 1 }),
            () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
            "Heading 1",
            <Heading1 className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("heading", { level: 2 }),
            () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            "Heading 2",
            <Heading2 className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("bulletList"),
            () => editor.chain().focus().toggleBulletList().run(),
            "Bullet List",
            <List className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("orderedList"),
            () => editor.chain().focus().toggleOrderedList().run(),
            "Numbered List",
            <ListOrdered className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("taskList"),
            () => editor.chain().focus().toggleTaskList().run(),
            "Checklist",
            <CheckSquare className="h-3.5 w-3.5" />
          )}
          <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
          {toolbarBtn(
            editor.isActive("blockquote"),
            () => editor.chain().focus().toggleBlockquote().run(),
            "Blockquote",
            <Quote className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("code"),
            () => editor.chain().focus().toggleCode().run(),
            "Inline Code",
            <Code className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("codeBlock"),
            () => editor.chain().focus().toggleCodeBlock().run(),
            "Code Block",
            <FileCode className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            false,
            () =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run(),
            "Insert Table",
            <Table2 className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            editor.isActive("link"),
            () => {
              const url = window.prompt("Enter URL");
              if (url) {
                editor.chain().focus().setLink({ href: url }).run();
              }
            },
            "Add Link",
            <Link2 className="h-3.5 w-3.5" />
          )}
          <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
          {toolbarBtn(
            false,
            () => editor.chain().focus().undo().run(),
            "Undo",
            <Undo2 className="h-3.5 w-3.5" />
          )}
          {toolbarBtn(
            false,
            () => editor.chain().focus().redo().run(),
            "Redo",
            <Redo2 className="h-3.5 w-3.5" />
          )}
        </div>

        <div className="text-xs">
          {saveState === "saving" && (
            <span className="text-[var(--text-muted)]">Saving…</span>
          )}
          {saveState === "saved" && (
            <span className="text-emerald-600 dark:text-emerald-400">Saved</span>
          )}
          {saveState === "error" && (
            <button
              type="button"
              onClick={() =>
                persistNote(
                  editor.getJSON() as Record<string, unknown>,
                  editor.getText()
                )
              }
              className="text-red-500 underline cursor-pointer"
            >
              Retry Save
            </button>
          )}
        </div>
      </div>

      <div className="tiptap-editor prose prose-sm dark:prose-invert max-w-none p-4 text-sm text-[var(--text-primary)]">
        <EditorContent editor={editor} />
      </div>
    </Card>
  );
}
