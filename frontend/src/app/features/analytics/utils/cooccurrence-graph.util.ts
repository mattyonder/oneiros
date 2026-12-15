import { GraphNodeType, ICooccurrenceGraphDto, IGraphEdgeDto, IGraphNodeDto } from "../models/analytics-dto";

export interface INodeConnection {
  node: IGraphNodeDto;
  sharedEntriesCount: number;
}

const MIN_NODE_DIAMETER = 30;
const MAX_NODE_DIAMETER = 68;
const MIN_EDGE_WIDTH = 1.5;
const MAX_EDGE_WIDTH = 8;

const DEFAULT_SYMBOL_COLOR = "#6366F1";
const DEFAULT_EMOTION_COLOR = "#64748B";
const DEFAULT_TAG_COLOR = "#10B981";

export function calculateNodeDiameter(occurrenceCount: number, maxOccurrenceCount: number): number {
  if (maxOccurrenceCount <= 1 || occurrenceCount <= 1) return MIN_NODE_DIAMETER;

  const ratio = Math.min(1, Math.max(0, (occurrenceCount - 1) / (maxOccurrenceCount - 1)));

  return Math.round(MIN_NODE_DIAMETER + ratio * (MAX_NODE_DIAMETER - MIN_NODE_DIAMETER));
}

export function calculateEdgeWidth(sharedEntriesCount: number, maxSharedEntriesCount: number): number {
  if (maxSharedEntriesCount <= 1 || sharedEntriesCount <= 1) return MIN_EDGE_WIDTH;

  const ratio = Math.min(1, Math.max(0, (sharedEntriesCount - 1) / (maxSharedEntriesCount - 1)));

  return Number((MIN_EDGE_WIDTH + ratio * (MAX_EDGE_WIDTH - MIN_EDGE_WIDTH)).toFixed(2));
}

export function resolveNodeColor(node: IGraphNodeDto): string {
  if (node.nodeType === "EMOTION") return node.colorHex || DEFAULT_EMOTION_COLOR;
  if (node.nodeType === "TAG") return DEFAULT_TAG_COLOR;

  return DEFAULT_SYMBOL_COLOR;
}

export function filterGraphByNodeTypes(
  graph: ICooccurrenceGraphDto,
  activeTypes: readonly GraphNodeType[]
): ICooccurrenceGraphDto {
  const allowed = new Set(activeTypes);
  const nodes = graph.nodes.filter((node) => allowed.has(node.nodeType));
  const nodeIds = new Set(nodes.map((node) => node.referenceId));
  const edges = graph.edges.filter((edge) => nodeIds.has(edge.sourceNodeId) && nodeIds.has(edge.targetNodeId));

  return { nodes, edges };
}

export function findNodeConnections(
  nodeId: string,
  nodes: readonly IGraphNodeDto[],
  edges: readonly IGraphEdgeDto[]
): INodeConnection[] {
  const nodeMap = new Map(nodes.map((node) => [node.referenceId, node]));
  const connections: INodeConnection[] = [];

  for (const edge of edges) {
    if (edge.sourceNodeId !== nodeId && edge.targetNodeId !== nodeId) continue;

    const neighborId = edge.sourceNodeId === nodeId ? edge.targetNodeId : edge.sourceNodeId;
    const neighbor = nodeMap.get(neighborId);
    if (!neighbor) continue;

    connections.push({
      node: neighbor,
      sharedEntriesCount: edge.sharedEntriesCount,
    });
  }

  return connections.sort(
    (a, b) => b.sharedEntriesCount - a.sharedEntriesCount || a.node.label.localeCompare(b.node.label)
  );
}
