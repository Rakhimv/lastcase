"use client";

import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Key, LinkSimple, Table } from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";

type TableNode = Node<{ table: SchemaTable }, "table">;

function TableCard({ data }: NodeProps<TableNode>) {
  const t = data.table;
  return (
    <div className="min-w-[210px] overflow-hidden rounded-md border border-[#d9c29a] bg-[#fff8e6] text-[#2b2017] shadow-[0_6px_16px_rgba(80,50,20,.18)]">
      <div className="flex items-center gap-2 border-b border-[#e6d2aa] bg-[#f6e3b8] px-3 py-2 font-mono text-[13px] font-bold">
        <Table size={14} /> {t.name}
      </div>
      <ul className="py-1 font-mono text-[11.5px]">
        {t.columns.map((c) => (
          <li key={c.name} className="relative flex items-center gap-1.5 px-3 py-[3px]">
            <Handle type="target" id={`${c.name}-t`} position={Position.Left} className="!h-1.5 !w-1.5 !border-0 !bg-[#7a3b16]" />
            <span>
              {c.name} <span className="text-[#9a6a4a]">({c.type.toUpperCase()})</span>
            </span>
            {c.name === "id" && <Key size={11} weight="fill" className="text-[#c98a12]" />}
            {c.references && <LinkSimple size={11} weight="bold" className="text-[#c0392b]" />}
            <Handle type="source" id={`${c.name}-s`} position={Position.Right} className="!h-1.5 !w-1.5 !border-0 !bg-[#7a3b16]" />
          </li>
        ))}
      </ul>
    </div>
  );
}

const nodeTypes = { table: TableCard };

/** Раскладка: таблицы, на которые ссылаются, — левее; ссылающиеся — правее */
function layout(schema: SchemaTable[]) {
  const byName = new Map(schema.map((t) => [t.name, t]));
  const level = new Map<string, number>();
  const depth = (name: string, seen = new Set<string>()): number => {
    if (level.has(name)) return level.get(name)!;
    if (seen.has(name)) return 0;
    seen.add(name);
    const refs = (byName.get(name)?.columns ?? [])
      .map((c) => c.references?.split(".")[0])
      .filter((r): r is string => !!r && r !== name && byName.has(r));
    const d = refs.length ? 1 + Math.max(...refs.map((r) => depth(r, seen))) : 0;
    level.set(name, d);
    return d;
  };
  schema.forEach((t) => depth(t.name));

  // уровни слева направо, каждый уровень — один столбец, отцентрированный по вертикали
  const byLevel = new Map<number, SchemaTable[]>();
  schema.forEach((t) => {
    const l = level.get(t.name) ?? 0;
    byLevel.set(l, [...(byLevel.get(l) ?? []), t]);
  });
  const heightOf = (t: SchemaTable) => 44 + t.columns.length * 22;
  const GAP = 36;
  const colHeight = (ts: SchemaTable[]) => ts.reduce((h, t) => h + heightOf(t) + GAP, -GAP);
  const maxH = Math.max(...[...byLevel.values()].map(colHeight));
  const out = new Map<string, { x: number; y: number }>();
  [...byLevel.keys()]
    .sort((a, b) => a - b)
    .forEach((l, i) => {
      const ts = byLevel.get(l)!;
      let y = (maxH - colHeight(ts)) / 2;
      for (const t of ts) {
        out.set(t.name, { x: i * 360, y });
        y += heightOf(t) + GAP;
      }
    });
  return schema.map((t) => ({ name: t.name, ...out.get(t.name)! }));
}

/** pageScroll — колесо листает страницу, а не меняет масштаб схемы */
export function SchemaGraph({ schema, pageScroll = false }: { schema: SchemaTable[]; pageScroll?: boolean }) {
  const { nodes, edges } = useMemo(() => {
    const pos = layout(schema);
    const nodes: TableNode[] = schema.map((t, i) => ({
      id: t.name,
      type: "table",
      position: { x: pos[i].x, y: pos[i].y },
      data: { table: t },
    }));
    const edges: Edge[] = schema.flatMap((t) =>
      t.columns
        .filter((c) => c.references)
        .map((c) => {
          const [target, targetCol] = c.references!.split(".");
          return {
            id: `${t.name}.${c.name}`,
            source: target,
            sourceHandle: `${targetCol}-s`,
            target: t.name,
            targetHandle: `${c.name}-t`,
            style: { stroke: "#7a3b16", strokeWidth: 1.6 },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#7a3b16", width: 16, height: 16 },
          } satisfies Edge;
        }),
    );
    return { nodes, edges };
  }, [schema]);

  return (
    <ReactFlow
      defaultNodes={nodes}
      defaultEdges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      minZoom={0.3}
      zoomOnScroll={!pageScroll}
      preventScrolling={!pageScroll}
      style={{ background: "#fffaf0" }}
    >
      <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="#d9c7a6" bgColor="#fffaf0" />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}
