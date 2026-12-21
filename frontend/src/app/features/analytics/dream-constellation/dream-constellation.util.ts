import { IConstellationEdgeDto, IConstellationNodeDto } from "../models/analytics-dto";

export const CONSTELLATION_VIEWBOX_WIDTH = 720;
export const CONSTELLATION_VIEWBOX_HEIGHT = 520;
export const CONSTELLATION_CENTER_X = 360;
export const CONSTELLATION_CENTER_Y = 260;
export const INNER_ORBIT_RADIUS = 136;
export const OUTER_ORBIT_RADIUS = 216;

export interface IPositionedConstellationNode {
  node: IConstellationNodeDto;
  x: number;
  y: number;
  radius: number;
  shortLabel: string;
}

export interface IPositionedConstellationEdge {
  edge: IConstellationEdgeDto;
  edgeId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth: number;
  opacity: number;
}

export interface IOrbitalLayoutResult {
  nodes: IPositionedConstellationNode[];
  edges: IPositionedConstellationEdge[];
}

export function truncateConstellationLabel(label: string, maxLength = 18): string {
  const trimmed = label.trim();
  if (trimmed.length <= maxLength) return trimmed;

  return `${trimmed.slice(0, maxLength - 1).trim()}…`;
}

export function computeOrbitalLayout(
  nodes: readonly IConstellationNodeDto[],
  edges: readonly IConstellationEdgeDto[]
): IOrbitalLayoutResult {
  if (nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const centerNode = nodes.find((node) => node.degree === 0) ?? nodes[0];
  const degreeOneNodes = nodes.filter((node) => node.key !== centerNode.key && node.degree === 1);
  const degreeTwoNodes = nodes.filter((node) => node.key !== centerNode.key && node.degree >= 2);

  const positioned: IPositionedConstellationNode[] = [];
  const positionByKey = new Map<string, IPositionedConstellationNode>();

  const centerItem: IPositionedConstellationNode = {
    node: centerNode,
    x: CONSTELLATION_CENTER_X,
    y: CONSTELLATION_CENTER_Y,
    radius: 30,
    shortLabel: truncateConstellationLabel(centerNode.label, 20),
  };
  positioned.push(centerItem);
  positionByKey.set(centerNode.key, centerItem);

  const degreeOneAngles = new Map<string, number>();
  const d1Count = degreeOneNodes.length;
  degreeOneNodes.forEach((node, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(1, d1Count);
    const radialOffset = d1Count > 8 ? (index % 2 === 0 ? -10 : 12) : 0;
    const orbitRadius = INNER_ORBIT_RADIUS + radialOffset;
    const item: IPositionedConstellationNode = {
      node,
      x: Math.round(CONSTELLATION_CENTER_X + orbitRadius * Math.cos(angle)),
      y: Math.round(CONSTELLATION_CENTER_Y + orbitRadius * Math.sin(angle)),
      radius: 20,
      shortLabel: truncateConstellationLabel(node.label, 16),
    };
    positioned.push(item);
    positionByKey.set(node.key, item);
    degreeOneAngles.set(node.key, angle);
  });

  const sortedDegreeTwo = [...degreeTwoNodes].sort((a, b) => {
    const angleA = findPreferredParentAngle(a.key, edges, degreeOneAngles);
    const angleB = findPreferredParentAngle(b.key, edges, degreeOneAngles);
    return angleA - angleB || a.label.localeCompare(b.label);
  });

  const d2Count = sortedDegreeTwo.length;
  sortedDegreeTwo.forEach((node, index) => {
    const baseAngle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(1, d2Count) + Math.PI / Math.max(6, d2Count);
    const radialOffset = d2Count > 10 ? (index % 2 === 0 ? -8 : 10) : 0;
    const orbitRadius = OUTER_ORBIT_RADIUS + radialOffset;
    const item: IPositionedConstellationNode = {
      node,
      x: Math.round(CONSTELLATION_CENTER_X + orbitRadius * Math.cos(baseAngle)),
      y: Math.round(CONSTELLATION_CENTER_Y + orbitRadius * Math.sin(baseAngle)),
      radius: 16,
      shortLabel: truncateConstellationLabel(node.label, 15),
    };
    positioned.push(item);
    positionByKey.set(node.key, item);
  });

  const maxWeight = Math.max(1, ...edges.map((edge) => edge.weight));
  const positionedEdges: IPositionedConstellationEdge[] = [];

  for (const edge of edges) {
    const source = positionByKey.get(edge.sourceKey);
    const target = positionByKey.get(edge.targetKey);
    if (!source || !target) continue;

    const weightRatio = maxWeight <= 1 ? 0.5 : (edge.weight - 1) / (maxWeight - 1);
    const strokeWidth = Number((1.4 + weightRatio * 3.2).toFixed(2));
    const opacity =
      edge.degree === 1
        ? Number((0.45 + weightRatio * 0.45).toFixed(2))
        : Number((0.25 + weightRatio * 0.35).toFixed(2));

    positionedEdges.push({
      edge,
      edgeId: `${edge.sourceKey}__${edge.targetKey}`,
      x1: source.x,
      y1: source.y,
      x2: target.x,
      y2: target.y,
      strokeWidth,
      opacity,
    });
  }

  return {
    nodes: positioned,
    edges: positionedEdges,
  };
}

function findPreferredParentAngle(
  nodeKey: string,
  edges: readonly IConstellationEdgeDto[],
  degreeOneAngles: Map<string, number>
): number {
  let bestWeight = -1;
  let bestAngle = 0;

  for (const edge of edges) {
    let neighborKey: string | null = null;
    if (edge.sourceKey === nodeKey) neighborKey = edge.targetKey;
    if (edge.targetKey === nodeKey) neighborKey = edge.sourceKey;
    if (!neighborKey) continue;

    const angle = degreeOneAngles.get(neighborKey);
    if (angle !== undefined && edge.weight > bestWeight) {
      bestWeight = edge.weight;
      bestAngle = angle;
    }
  }

  return bestAngle;
}
