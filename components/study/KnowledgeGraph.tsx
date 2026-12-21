"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { tracks } from "@/lib/catalog";
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  buildKnowledgeGraph,
  computeLayeredLayout,
  getAllDependentIds,
  getAllPrerequisiteIds,
  getTopicRecommendations,
  topicDependencies,
  type KnowledgeNode,
  type TopicProgressStatus,
  type TrackName,
} from "@/lib/knowledge-graph";
import { useProgress } from "@/lib/progress";
import styles from "./KnowledgeGraph.module.css";

const STATUS_LABEL: Record<TopicProgressStatus, string> = {
  completed: "Completed",
  "in-progress": "In progress",
  "needs-improvement": "Needs improvement",
  "not-started": "Not started",
};

function statusBadgeClass(status: TopicProgressStatus) {
  if (status === "completed") return styles.badgeCompleted;
  if (status === "in-progress") return styles.badgeInProgress;
  if (status === "needs-improvement") return styles.badgeNeedsImprovement;
  return styles.badgeNotStarted;
}

function statusNodeClass(status: TopicProgressStatus) {
  if (status === "completed") return styles.nodeCompleted;
  if (status === "in-progress") return styles.nodeInProgress;
  if (status === "needs-improvement") return styles.nodeNeedsImprovement;
  return "";
}

function statusFillClass(status: TopicProgressStatus) {
  if (status === "completed") return styles.progressFillCompleted;
  if (status === "in-progress") return styles.progressFillInProgress;
  if (status === "needs-improvement") return styles.progressFillNeedsImprovement;
  return styles.progressFillNotStarted;
}

export default function KnowledgeGraph() {
  const { answers, ready, warning, retryLoad } = useProgress();
  const [activeTrack, setActiveTrack] = useState<TrackName>("DSA");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"graph" | "list">("graph");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  function toSvgPoint(clientX: number, clientY: number) {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return { x: clientX, y: clientY };
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const transformed = point.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  }

  const allGraph = useMemo(
    () => buildKnowledgeGraph(answers, topicDependencies),
    [answers],
  );

  const trackGraph = useMemo(
    () => buildKnowledgeGraph(answers, topicDependencies, activeTrack),
    [answers, activeTrack],
  );

  const layout = useMemo(
    () => computeLayeredLayout(trackGraph.nodes, trackGraph.edges),
    [trackGraph.nodes, trackGraph.edges],
  );

  const nodeMap = useMemo(
    () => new Map(trackGraph.nodes.map(n => [n.id, n])),
    [trackGraph.nodes],
  );

  const effectiveSelectedId = useMemo(() => {
    if (selectedId && nodeMap.has(selectedId)) return selectedId;
    return trackGraph.nodes[0]?.id ?? null;
  }, [selectedId, nodeMap, trackGraph.nodes]);

  const selectedNode = effectiveSelectedId ? nodeMap.get(effectiveSelectedId) ?? null : null;

  const relatedIds = useMemo(() => {
    if (!effectiveSelectedId) {
      return { prereqs: new Set<string>(), dependents: new Set<string>() };
    }
    return {
      prereqs: new Set(getAllPrerequisiteIds(effectiveSelectedId, topicDependencies)),
      dependents: new Set(getAllDependentIds(effectiveSelectedId, topicDependencies)),
    };
  }, [effectiveSelectedId]);

  const recommendations = useMemo(
    () => (ready ? getTopicRecommendations(effectiveSelectedId, trackGraph.nodes, 4) : []),
    [ready, effectiveSelectedId, trackGraph.nodes],
  );

  const searchMatches = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return allGraph.nodes
      .filter(
        n =>
          n.topic.toLowerCase().includes(trimmed) ||
          n.description.toLowerCase().includes(trimmed),
      )
      .slice(0, 8);
  }, [allGraph.nodes, query]);

  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function handleTrackSwitch(track: TrackName) {
    setActiveTrack(track);
    setSelectedId(null);
    resetView();
  }

  function handleSelectSearch(node: KnowledgeNode) {
    if (node.track !== activeTrack) {
      setActiveTrack(node.track);
      resetView();
    }
    setSelectedId(node.id);
    setQuery("");
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as Element).closest?.("[data-node='true']")) return;
    const point = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { x: point.x, y: point.y, startX: pan.x, startY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    const point = toSvgPoint(e.clientX, e.clientY);
    setPan({
      x: dragRef.current.startX + (point.x - dragRef.current.x),
      y: dragRef.current.startY + (point.y - dragRef.current.y),
    });
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  const posMap = useMemo(
    () => new Map(layout.nodes.map(n => [n.id, n])),
    [layout.nodes],
  );

  const incompletePrereqs = selectedNode
    ? selectedNode.prerequisiteIds
        .map(id => nodeMap.get(id))
        .filter((n): n is KnowledgeNode => n !== undefined && n.status !== "completed")
    : [];

  return (
    <div className={styles.shell}>
      {warning && (
        <p role="status">
          {warning}{" "}
          <button type="button" className="secondary" onClick={retryLoad}>
            Retry
          </button>
        </p>
      )}

      <div className={styles.controls}>
        <div className={styles.tabs} role="tablist" aria-label="Learning tracks">
          {tracks.map(track => (
            <button
              key={track}
              type="button"
              role="tab"
              aria-selected={activeTrack === track}
              className={`${styles.tab} ${activeTrack === track ? styles.tabActive : ""}`}
              onClick={() => handleTrackSwitch(track)}
            >
              {track}
            </button>
          ))}
        </div>

        <div className={styles.searchWrap}>
          <input
            type="search"
            aria-label="Search topics"
            className={styles.searchInput}
            placeholder="Search topics across tracks..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query.trim() && (
            <ul className={styles.searchResults} aria-label="Topic search results">
              {searchMatches.length ? (
                searchMatches.map(node => (
                  <li key={node.id}>
                    <button
                      type="button"
                      className={styles.searchItem}
                      onClick={() => handleSelectSearch(node)}
                    >
                      <span>{node.topic}</span>
                      <span className={styles.searchMeta}>
                        {node.track === activeTrack ? node.track : `Switch to ${node.track}`}
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className={styles.searchItem}>No matching topics found.</li>
              )}
            </ul>
          )}
        </div>
      </div>

      <div className={styles.viewBar}>
        <div className={styles.legend} aria-label="Progress status legend">
          <span className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.dotCompleted}`} aria-hidden="true" />
            Completed
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.dotInProgress}`} aria-hidden="true" />
            In progress
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.dotNeedsImprovement}`} aria-hidden="true" />
            Needs improvement
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.dotNotStarted}`} aria-hidden="true" />
            Not started
          </span>
        </div>

        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setViewMode(v => (v === "graph" ? "list" : "graph"))}
          >
            {viewMode === "graph" ? "List view" : "Graph view"}
          </button>
          {viewMode === "graph" && (
            <>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Zoom out"
                onClick={() => setZoom(z => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              >
                −
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Zoom in"
                onClick={() => setZoom(z => Math.min(2, Number((z + 0.15).toFixed(2))))}
              >
                +
              </button>
              <button type="button" className={styles.iconBtn} onClick={resetView}>
                Reset view
              </button>
            </>
          )}
        </div>
      </div>

      {!ready ? (
        <p role="status">Loading topic progress…</p>
      ) : trackGraph.nodes.length === 0 ? (
        <div className={styles.empty}>
          No dependency data is available for {activeTrack} yet.
        </div>
      ) : (
        <div className={styles.workspace}>
          {viewMode === "graph" ? (
            <div
              className={styles.canvasWrap}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <svg
                ref={svgRef}
                className={styles.svg}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                role="img"
                aria-label={`${activeTrack} knowledge dependency graph`}
              >
                <defs>
                  <marker
                    id="arrow-default"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#4f6069" />
                  </marker>
                  <marker
                    id="arrow-prereq"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#ffd87f" />
                  </marker>
                  <marker
                    id="arrow-dependent"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#7dd3fc" />
                  </marker>
                </defs>

                <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
                  {layout.edges.map(edge => {
                    const from = posMap.get(edge.from);
                    const to = posMap.get(edge.to);
                    if (!from || !to) return null;
                    const x1 = from.x + NODE_WIDTH;
                    const y1 = from.y + NODE_HEIGHT / 2;
                    const x2 = to.x;
                    const y2 = to.y + NODE_HEIGHT / 2;
                    const cx = (x1 + x2) / 2;

                    const isPrereqEdge =
                      effectiveSelectedId !== null &&
                      (edge.to === effectiveSelectedId ||
                        (relatedIds.prereqs.has(edge.from) && relatedIds.prereqs.has(edge.to)));
                    const isDependentEdge =
                      effectiveSelectedId !== null &&
                      (edge.from === effectiveSelectedId ||
                        (relatedIds.dependents.has(edge.from) && relatedIds.dependents.has(edge.to)));

                    const edgeClass = isPrereqEdge
                      ? `${styles.edge} ${styles.edgePrereq}`
                      : isDependentEdge
                        ? `${styles.edge} ${styles.edgeDependent}`
                        : effectiveSelectedId
                          ? `${styles.edge} ${styles.edgeDim}`
                          : styles.edge;

                    const marker = isPrereqEdge
                      ? "url(#arrow-prereq)"
                      : isDependentEdge
                        ? "url(#arrow-dependent)"
                        : "url(#arrow-default)";

                    return (
                      <path
                        key={`${edge.from}->${edge.to}`}
                        d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                        className={edgeClass}
                        markerEnd={marker}
                      />
                    );
                  })}

                  {layout.nodes.map(node => {
                    const isSelected = node.id === effectiveSelectedId;
                    const isPrereq = relatedIds.prereqs.has(node.id);
                    const isDependent = relatedIds.dependents.has(node.id);
                    const dimmed =
                      effectiveSelectedId !== null && !isSelected && !isPrereq && !isDependent;

                    const boxClasses = [
                      styles.nodeBox,
                      statusNodeClass(node.status),
                      isSelected ? styles.nodeSelected : "",
                      !isSelected && isPrereq ? styles.nodePrereq : "",
                      !isSelected && isDependent ? styles.nodeDependent : "",
                      dimmed ? styles.nodeDim : "",
                    ]
                      .filter(Boolean)
                      .join(" ");

                    const pct = node.total > 0 ? Math.round((node.solved / node.total) * 100) : 0;
                    const barWidth = NODE_WIDTH - 24;
                    const fillWidth = Math.round((barWidth * pct) / 100);

                    return (
                      <g
                        key={node.id}
                        data-node="true"
                        className={styles.nodeGroup}
                        transform={`translate(${node.x} ${node.y})`}
                        role="button"
                        tabIndex={0}
                        aria-label={`${node.topic}: ${STATUS_LABEL[node.status]}, ${node.solved} of ${node.total} solved`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(node.id)}
                        onKeyDown={e => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(node.id);
                          }
                        }}
                      >
                        <rect className={boxClasses} width={NODE_WIDTH} height={NODE_HEIGHT} />
                        <text className={styles.nodeTitle} x={12} y={24}>
                          {node.topic.length > 22 ? node.topic.slice(0, 21) + "…" : node.topic}
                        </text>
                        <text className={styles.nodeMeta} x={12} y={42}>
                          {STATUS_LABEL[node.status]} · {node.solved}/{node.total}
                        </text>
                        <rect
                          className={styles.progressTrack}
                          x={12}
                          y={54}
                          width={barWidth}
                          height={6}
                          rx={3}
                        />
                        {fillWidth > 0 && (
                          <rect
                            className={statusFillClass(node.status)}
                            x={12}
                            y={54}
                            width={fillWidth}
                            height={6}
                            rx={3}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          ) : (
            <ul className={styles.treeList} aria-label={`${activeTrack} topics list`}>
              {layout.nodes.map(node => {
                const isSelected = node.id === effectiveSelectedId;
                return (
                  <li
                    key={node.id}
                    className={`${styles.treeItem} ${isSelected ? styles.treeItemSelected : ""}`}
                  >
                    <div>
                      <strong>{node.topic}</strong>
                      <div className={styles.searchMeta}>
                        {STATUS_LABEL[node.status]} · {node.solved}/{node.total} solved
                        {node.prerequisiteIds.length > 0 &&
                          ` · Requires: ${node.prerequisiteIds
                            .map(id => nodeMap.get(id)?.topic ?? id)
                            .join(", ")}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.chipBtn}
                      onClick={() => setSelectedId(node.id)}
                    >
                      Inspect
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {selectedNode && (
            <aside className={styles.panel} aria-label="Selected topic details">
              <div>
                <span className={`${styles.badge} ${statusBadgeClass(selectedNode.status)}`}>
                  {STATUS_LABEL[selectedNode.status]}
                </span>
                <h2>{selectedNode.topic}</h2>
              </div>

              <p className={styles.panelDesc}>{selectedNode.description}</p>

              <div>
                <div className={styles.statRow}>
                  <span>Solved exercises</span>
                  <strong>
                    {selectedNode.solved} / {selectedNode.total} ({selectedNode.coverage}%)
                  </strong>
                </div>
                <progress
                  className={styles.progressBar}
                  value={selectedNode.solved}
                  max={selectedNode.total}
                  aria-label={`${selectedNode.topic} progress`}
                />
                {selectedNode.quizAccuracy !== null && (
                  <div className={styles.statRow}>
                    <span>Latest quiz accuracy</span>
                    <strong>
                      {selectedNode.quizAccuracy}% ({selectedNode.quizAttempts} attempts)
                    </strong>
                  </div>
                )}
              </div>

              <div className={styles.subSection}>
                <h3>Prerequisites ({selectedNode.prerequisiteIds.length})</h3>
                {selectedNode.prerequisiteIds.length ? (
                  <ul className={styles.chipList}>
                    {selectedNode.prerequisiteIds.map(id => {
                      const prereq = nodeMap.get(id);
                      if (!prereq) return null;
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            className={styles.chipBtn}
                            onClick={() => setSelectedId(id)}
                          >
                            {prereq.topic} ({prereq.status === "completed" ? "Done" : "Pending"})
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={styles.panelDesc}>Foundational topic — no prerequisites.</p>
                )}
              </div>

              {incompletePrereqs.length > 0 && (
                <div className={styles.subSection}>
                  <h3>Incomplete prerequisites</h3>
                  <p className={styles.panelDesc}>
                    Complete{" "}
                    <strong>{incompletePrereqs.map(n => n.topic).join(", ")}</strong> before
                    moving deeper into {selectedNode.topic}.
                  </p>
                </div>
              )}

              <div className={styles.subSection}>
                <h3>Unlocks ({selectedNode.dependentIds.length})</h3>
                {selectedNode.dependentIds.length ? (
                  <ul className={styles.chipList}>
                    {selectedNode.dependentIds.map(id => {
                      const dep = nodeMap.get(id);
                      if (!dep) return null;
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            className={styles.chipBtn}
                            onClick={() => setSelectedId(id)}
                          >
                            {dep.topic}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={styles.panelDesc}>Advanced topic with no downstream dependents.</p>
                )}
              </div>

              <Link className={styles.actionLink} href={selectedNode.practiceHref}>
                Practice {selectedNode.topic}
              </Link>
            </aside>
          )}
        </div>
      )}

      {ready && recommendations.length > 0 && (
        <section className="feedback" aria-labelledby="kg-recommendations-title">
          <h2 id="kg-recommendations-title">Recommended next topics</h2>
          <p>
            Prioritizes incomplete prerequisites for your selected topic, foundational topics that
            need improvement, and ready topics that unlock the most concepts.
          </p>
          <ul className={styles.recList}>
            {recommendations.map(rec => (
              <li key={rec.topicId} className={styles.recCard}>
                <strong>{rec.topic}</strong>
                <p>{rec.reason}</p>
                <div className={styles.recActions}>
                  <button
                    type="button"
                    className={styles.chipBtn}
                    onClick={() => setSelectedId(rec.topicId)}
                  >
                    Highlight in graph
                  </button>
                  <Link href={rec.practiceHref}>Start practice</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
