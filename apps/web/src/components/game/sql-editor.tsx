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
    "&": { backgroundColor: "transparent", color: "#e6e6e6", height: "100%" },
    ".cm-scroller": {
      fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
      lineHeight: "1.65",
      // без лигатур: новичок должен видеть >= а не ≥
      fontVariantLigatures: "none",
    },
    ".cm-content": { padding: "12px 0", caretColor: "#ff5a52" },
    ".cm-cursor": { borderLeftColor: "#ff5a52", borderLeftWidth: "2px" },
    ".cm-gutters": { backgroundColor: "transparent", color: "#5c6370", border: "none", paddingLeft: "10px" },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 14px 0 4px" },
    ".cm-activeLine": { backgroundColor: "rgba(255,255,255,.035)" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#abb2bf" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
      backgroundColor: "rgba(224,49,43,.3) !important",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-matchingBracket": { backgroundColor: "rgba(240,180,41,.25)", color: "inherit" },
    ".cm-tooltip": {
      backgroundColor: "#24272d",
      border: "1px solid #3a3f48",
      borderRadius: "8px",
      overflow: "hidden",
      boxShadow: "0 14px 32px rgba(0,0,0,.55)",
    },
    ".cm-tooltip-autocomplete > ul": {
      fontFamily: "var(--font-jetbrains), monospace",
      fontSize: "12.5px",
      maxHeight: "240px",
    },
    ".cm-tooltip-autocomplete > ul > li": { padding: "4px 12px !important", color: "#d7dae0" },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "#e0312b", color: "white" },
    ".cm-completionDetail": { color: "#8b929e", fontStyle: "normal", marginLeft: "10px" },
    ".cm-completionMatchedText": { textDecoration: "none", fontWeight: "700" },
    ".cm-completionIcon": { opacity: "0.7" },
  },
  { dark: true },
);

// палитра как на макете: лиловые ключевые слова, голубые идентификаторы, зелёные строки
const highlight = HighlightStyle.define([
  { tag: t.keyword, color: "#c792ea" },
  { tag: [t.string, t.special(t.string)], color: "#c3e88d" },
  { tag: [t.number, t.bool, t.null], color: "#f78c6c" },
  { tag: t.comment, color: "#676e7b", fontStyle: "italic" },
  { tag: [t.operator, t.punctuation], color: "#89ddff" },
  { tag: [t.typeName, t.standard(t.name)], color: "#ffcb6b" },
  { tag: [t.name, t.propertyName, t.special(t.name)], color: "#82aaff" },
]);

export function SqlEditor({
  value,
  onChange,
  onRun,
  schema,
  fontSize,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  schema: SchemaTable[];
  fontSize: number;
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
      className="h-full"
      style={{ fontSize }}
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
        height="100%"
        className="h-full"
        basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: true }}
        aria-label="SQL-редактор"
      />
    </div>
  );
}
