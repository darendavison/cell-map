import { useCallback, useMemo, useState } from 'react'
import { Background, Controls, Handle, MarkerType, MiniMap, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import domainData from './data/domain.json'
import layoutData from './data/layout.json'
import './App.css'

type EdgeType = 'part_of' | 'activates' | 'inhibits' | 'occurs_in' | 'instance_of' | 'sets'
type Setting = { label: string; value: string; tag: 'FACT' | 'ESTIMATE' | 'UNKNOWN' }
type DomainNode = {
  id: string
  kind: string
  label: string
  parentId?: string
  summary?: string
  eyebrow?: string
  oxygen?: { level: string; effect: string }
  settings?: Setting[]
  note?: string
  parts?: string[]
}
type DomainEdge = { id: string; source: string; target: string; type: EdgeType; label?: string }
type CardData = { item: DomainNode; hasChildren: boolean; onOpen: (id: string) => void }
const domain = domainData as { rootId: string; nodes: DomainNode[]; edges: DomainEdge[] }
const layout = layoutData as Record<string, { x: number; y: number; width: number; height: number }>
const nodeById = new Map(domain.nodes.map((node) => [node.id, node]))
const edgeColors: Record<EdgeType, string> = {
  part_of: '#8c9eab', activates: '#2aa88c', inhibits: '#d87865',
  occurs_in: '#6c8bd8', instance_of: '#ad84d7', sets: '#d39b47',
}

function CellCard({ data }: NodeProps<Node<CardData>>) {
  const { item, hasChildren, onOpen } = data
  return <article className={`cell-card cell-card--${item.kind}`}>
    <Handle type="target" position={Position.Left} id="left" className="card-handle" />
    <Handle type="target" position={Position.Top} id="top" className="card-handle" />
    <div className="card-topline"><span className="card-kind">{item.eyebrow ?? item.kind.replaceAll('_', ' ')}</span>{hasChildren && <span>↗</span>}</div>
    <h2>{item.label}</h2>
    {item.summary && <p className="card-summary">{item.summary}</p>}
    {item.oxygen && <div className="oxygen-block"><span className="oxygen-label">Oxygen dial</span><strong>{item.oxygen.level}</strong><span>{item.oxygen.effect}</span></div>}
    {item.settings && <div className="settings-block">
      <div className="settings-heading">Settings</div>
      <table className="settings-table"><tbody>{item.settings.map((setting, index) =>
        <tr key={`${setting.label}-${index}`}>
          <th scope="row">{setting.label}</th>
          <td>{setting.value}</td>
          <td><span className={`setting-tag setting-tag--${setting.tag.toLowerCase()}`}>{setting.tag}</span></td>
        </tr>
      )}</tbody></table>
    </div>}
    {item.parts && <div className="parts-table"><div className="parts-heading">Parts</div>{item.parts.map((id) => {
      const part = nodeById.get(id)
      if (!part) throw new Error(`Missing mechanism part ${id}`)
      return <div className="part-row" key={id}><strong>{part.label}</strong><span>{part.summary}</span></div>
    })}</div>}
    {item.note && <p className="card-note">{item.note}</p>}
    {hasChildren && <button className="open-button nodrag" onClick={() => onOpen(item.id)} type="button">Open sub-board <span aria-hidden="true">→</span></button>}
    <Handle type="source" position={Position.Right} id="right" className="card-handle" />
    <Handle type="source" position={Position.Bottom} id="bottom" className="card-handle" />
  </article>
}
const nodeTypes = { card: CellCard }

function makeBoard(boardId: string, onOpen: (id: string) => void) {
  const children = domain.nodes.filter((node) => node.parentId === boardId)
  const visible = boardId === domain.rootId ? [nodeById.get(domain.rootId)!, ...children] : children
  const ids = new Set(visible.map((node) => node.id))
  const nodes: Node<CardData>[] = visible.map((item) => {
    const geometry = layout[item.id]
    if (!geometry) throw new Error(`Missing layout for ${item.id}`)
    return {
      id: item.id, type: 'card',
      position: { x: geometry.x, y: geometry.y },
      style: { width: geometry.width, minHeight: geometry.height },
      data: { item, hasChildren: domain.nodes.some((node) => node.parentId === item.id), onOpen },
      draggable: false,
    }
  })
  const edges: Edge[] = domain.edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)).map((edge) => ({
    id: edge.id, source: edge.source, target: edge.target, type: 'smoothstep',
    sourceHandle: edge.type === 'sets' ? 'bottom' : 'right',
    targetHandle: edge.type === 'sets' ? 'top' : 'left',
    label: edge.label ?? edge.type.replaceAll('_', ' '),
    labelStyle: { fill: '#334451', fontSize: 12, fontWeight: 600 },
    labelBgStyle: { fill: '#ffffff', fillOpacity: 0.94 }, labelBgPadding: [8, 4],
    style: { stroke: edgeColors[edge.type], strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: edgeColors[edge.type] },
  }))
  return { nodes, edges }
}

function Board({ boardId, onOpen }: { boardId: string; onOpen: (id: string) => void }) {
  const { nodes, edges } = useMemo(() => makeBoard(boardId, onOpen), [boardId, onOpen])
  return <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.18, maxZoom: 1 }} minZoom={0.2} maxZoom={2} nodesDraggable={false} nodesConnectable={false} onNodeClick={(_, node) => { if (domain.nodes.some((item) => item.parentId === node.id)) onOpen(node.id) }}>
    <Background color="#dce6e4" gap={24} size={1} /><Controls showInteractive={false} /><MiniMap pannable zoomable nodeColor="#a8d4c6" />
  </ReactFlow>
}

function App() {
  const [boardId, setBoardId] = useState(domain.rootId)
  const onOpen = useCallback((id: string) => setBoardId(id), [])
  const path: DomainNode[] = []
  let cursor = nodeById.get(boardId)
  while (cursor) { path.unshift(cursor); cursor = cursor.parentId ? nodeById.get(cursor.parentId) : undefined }
  const current = nodeById.get(boardId)!
  const childCount = domain.nodes.filter((node) => node.parentId === boardId).length
  return <div className="app-shell">
    <header className="app-header"><div className="brand-mark">CM<span>.</span></div><div className="brand-copy"><strong>Cell Map</strong><span>One system, many scales</span></div><div className="header-badge">VIEW ONLY <span>·</span> V1</div></header>
    <main>
      <aside className="board-sidebar">
        <div className="sidebar-kicker">EXPLORE / {String(path.length).padStart(2, '0')}</div>
        <h1>{current.label}</h1><p>{current.summary}</p><div className="sidebar-rule" />
        <div className="sidebar-label">PATH</div>
        <nav aria-label="Board breadcrumb" className="breadcrumb-list">{path.map((item, index) => <button key={item.id} type="button" aria-current={item.id === boardId ? 'page' : undefined} onClick={() => setBoardId(item.id)}><span className="crumb-index">{String(index + 1).padStart(2, '0')}</span><span>{item.label}</span></button>)}</nav>
        <div className="sidebar-bottom"><div className="sidebar-stat"><strong>{String(childCount).padStart(2, '0')}</strong><span>items on this sub-board</span></div><p>Scroll to zoom · Drag to pan<br />Select a card to explore deeper</p></div>
      </aside>
      <section className="board-area" aria-label={`${current.label} board`}>
        <div className="board-toolbar"><div><span className="live-dot" /> CURRENT BOARD <strong>{current.label}</strong></div>{boardId !== domain.rootId && <button type="button" onClick={() => setBoardId(current.parentId ?? domain.rootId)}>← Back</button>}</div>
        <div className="flow-frame"><Board key={boardId} boardId={boardId} onOpen={onOpen} /></div>
        <div className="board-footer"><span>DOMAIN → LAYOUT → VIEW</span><span>Pan / zoom to inspect</span></div>
      </section>
    </main>
  </div>
}
export default App
