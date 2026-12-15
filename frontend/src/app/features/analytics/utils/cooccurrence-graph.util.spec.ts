import { ICooccurrenceGraphDto } from "../models/analytics-dto";
import {
  calculateEdgeWidth,
  calculateNodeDiameter,
  filterGraphByNodeTypes,
  findNodeConnections,
  resolveNodeColor,
} from "./cooccurrence-graph.util";

function criarGrafo(): ICooccurrenceGraphDto {
  return {
    nodes: [
      {
        referenceId: "sym-1",
        label: "Oceano",
        nodeType: "SYMBOL",
        occurrenceCount: 5,
        colorHex: null,
        categoryName: "Natureza",
      },
      {
        referenceId: "emo-1",
        label: "Serenidade",
        nodeType: "EMOTION",
        occurrenceCount: 3,
        colorHex: "#38BDF8",
        categoryName: null,
      },
      {
        referenceId: "tag-1",
        label: "Noturno",
        nodeType: "TAG",
        occurrenceCount: 1,
        colorHex: null,
        categoryName: null,
      },
    ],
    edges: [
      { sourceNodeId: "sym-1", targetNodeId: "emo-1", sharedEntriesCount: 3 },
      { sourceNodeId: "sym-1", targetNodeId: "tag-1", sharedEntriesCount: 1 },
    ],
  };
}

describe("cooccurrence-graph.util", () => {
  it("deve calcular o diâmetro dos nós proporcionalmente à frequência de ocorrência", () => {
    const menor = calculateNodeDiameter(1, 5);
    const medio = calculateNodeDiameter(3, 5);
    const maior = calculateNodeDiameter(5, 5);

    expect(menor).toBe(30);
    expect(maior).toBe(68);
    expect(medio).toBeGreaterThan(menor);
    expect(medio).toBeLessThan(maior);
  });

  it("deve calcular a espessura das arestas proporcionalmente às entradas compartilhadas", () => {
    const minima = calculateEdgeWidth(1, 4);
    const intermediaria = calculateEdgeWidth(2, 4);
    const maxima = calculateEdgeWidth(4, 4);

    expect(minima).toBe(1.5);
    expect(maxima).toBe(8);
    expect(intermediaria).toBeGreaterThan(minima);
    expect(intermediaria).toBeLessThan(maxima);
  });

  it("deve filtrar nós por tipo e manter apenas arestas com ambas as extremidades visíveis", () => {
    const filtrado = filterGraphByNodeTypes(criarGrafo(), ["SYMBOL", "EMOTION"]);

    expect(filtrado.nodes.map((node) => node.referenceId)).toEqual(["sym-1", "emo-1"]);
    expect(filtrado.edges).toEqual([{ sourceNodeId: "sym-1", targetNodeId: "emo-1", sharedEntriesCount: 3 }]);
  });

  it("deve retornar conexões diretas ordenadas por peso de coocorrência e resolver cores por tipo", () => {
    const grafo = criarGrafo();
    const conexoes = findNodeConnections("sym-1", grafo.nodes, grafo.edges);

    expect(conexoes.map((item) => item.node.referenceId)).toEqual(["emo-1", "tag-1"]);
    expect(conexoes[0].sharedEntriesCount).toBe(3);
    expect(resolveNodeColor(grafo.nodes[1])).toBe("#38BDF8");
    expect(resolveNodeColor(grafo.nodes[0])).toBe("#6366F1");
    expect(resolveNodeColor(grafo.nodes[2])).toBe("#10B981");
  });
});
