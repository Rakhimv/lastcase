"use client";

import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { PostgreSQL, sql } from "@codemirror/lang-sql";
import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import type { SchemaTable } from "@lastcase/shared";

const theme = EditorView.theme(
  {
    "&": {
      backgroundColor: "transparent",
      color: "#e7eaf0",
      fontSize: "13.5px",
    },
    ".cm-content": {
      fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
      padding: "10px 0",
      caretColor: "#ff5a5a",
    },
    ".cm-cursor": { borderLeftColor: "#ff5a5a", borderLeftWidth: "2px" },
    ".cm-gutters": {
      backgroundColor: "transparent",
      color: "#4a5366",
      border: "none",
      fontFamily: "var(--font-jetbrains), monospace",
    },
    ".cm-activeLine": { backgroundColor: "rgba(255,255,255,.03)" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#8a93a6" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
      backgroundColor: "rgba(214,58,58,.28) !important",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-matchingBracket": { backgroundColor: "rgba(227,176,75,.25)", color: "inherit" },
    // подсказки
    ".cm-tooltip": {
      backgroundColor: "#161b26",
      border: "1px solid #2a3344",
      borderRadius: "8px",
      overflow: "hidden",
      boxShadow: "0 12px 30px rgba(0,0,0,.5)",
    },
    ".cm-tooltip-autocomplete > ul": {
      fontFamily: "var(--font-jetbrains), monospace",
      fontSize: "12.5px",
      maxHeight: "220px",
    },
    ".cm-tooltip-autocomplete > ul > li": { padding: "4px 10px !important" },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
      backgroundColor: "rgba(75,124,255,.22)",
      color: "#e7eaf0",
    },
    ".cm-completionDetail": { color: "#8a93a6", fontStyle: "normal", marginLeft: "8px" },
    ".cm-completionInfo": {
      backgroundColor: "#161b26",
      border: "1px solid #2a3344",
      color: "#c5cbd8",
      padding: "6px 10px",
    },
    ".cm-completionMatchedText": { textDecoration: "none", color: "#ff7a7a", fontWeight: "600" },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: "#ff6b81", fontWeight: "600" },
  { tag: [t.string, t.special(t.string)], color: "#9ad97a" },
  { tag: [t.number, t.bool, t.null], color: "#e3b04b" },
  { tag: t.comment, color: "#5d6678", fontStyle: "italic" },
  { tag: [t.operator, t.punctuation], color: "#9aa4b8" },
  { tag: [t.typeName, t.standard(t.name)], color: "#7cc4ff" },
  { tag: t.function(t.variableName), color: "#c79bff" },
  { tag: [t.name, t.propertyName], color: "#e7eaf0" },
]);

export function SqlEditor({
  value,
  onChange,
  onRun,
  schema,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  schema: SchemaTable[];
}) {
  const extensions = useMemo(() => {
    const cmSchema = Object.fromEntries(
      schema.map((tbl) => [
        tbl.name,
        tbl.columns.map((c) => ({ label: c.name, type: "property", detail: c.type })),
      ]),
    );
    return [
      sql({ dialect: PostgreSQL, schema: cmSchema, upperCaseKeywords: true }),
      syntaxHighlighting(highlight),
      theme,
      EditorView.lineWrapping,
    ];
  }, [schema]);

  return (
    // Ctrl/Cmd+Enter ловим до CodeMirror, чтобы он не вставил пустую строку
    <div
      onKeyDownCapture={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          onRun();
        }
      }}
    >
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme="none"
      minHeight="120px"
      maxHeight="260px"
      basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: true }}
      aria-label="SQL-редактор"
    />
    </div>
  );
}
