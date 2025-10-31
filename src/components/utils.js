import dagre from "dagre";

let nodeId = 0;
export const resetNodeIdCounter = () => (nodeId = 0);

const nodeWidth = 170;
const nodeHeight = 40;

const colors = {
  object: "#93c5fd",
  array: "#fde68a",
  primitive: "#86efac",
};

// Create node
const createNode = (label, type, parentPath, x = 0, y = 0) => {
  const id = `${++nodeId}`;
  const jsonPath = parentPath;
  const bgColor =
    type === "object"
      ? colors.object
      : type === "array"
      ? colors.array
      : colors.primitive;

  const style = {
    backgroundColor: bgColor,
    color: "#1f2937",
    borderRadius: "0.5rem",
    padding: "0.5rem",
    border: "none",
    fontSize: "13px",
    fontWeight: 500,
    textAlign: "center",
    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
    minWidth: `${nodeWidth}px`,
  };

  return {
    id,
    data: { label },
    position: { x, y },
    style,
  };
};

// React Flow Elements
export const convertJsonToReactFlowElements = (json, parentPath = "$") => {
  const nodes = [];
  const edges = [];

  const traverse = (obj, parentId = null, parentPath = "$") => {
    if (typeof obj === "object" && obj !== null) {
      Object.entries(obj).forEach(([key, value]) => {
        const nodeType = Array.isArray(value)
          ? "array"
          : typeof value === "object"
          ? "object"
          : "primitiveKey";

        const keyNode = createNode(key, nodeType, `${parentPath}.${key}`);
        nodes.push(keyNode);

        if (parentId) {
          edges.push({
            id: `e${parentId}-${keyNode.id}`,
            source: parentId,
            target: keyNode.id,
          });
        }

        if (typeof value === "object" && value !== null) {
          traverse(value, keyNode.id, `${parentPath}.${key}`);
        } else {
          const valueNode = createNode(
            String(value),
            "primitive",
            `${parentPath}.${key}`
          );
          nodes.push(valueNode);

          edges.push({
            id: `e${keyNode.id}-${valueNode.id}`,
            source: keyNode.id,
            target: valueNode.id,
          });
        }
      });
    }
  };

  traverse(json);
  return { nodes, edges };
};

export const getLayoutedElements = (nodes, edges, direction = "TB") => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  const isHorizontal = direction === "LR";
  dagreGraph.setGraph({ rankdir: direction });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    node.targetPosition = isHorizontal ? "left" : "top";
    node.sourcePosition = isHorizontal ? "right" : "bottom";
    node.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };
    return node;
  });

  return { nodes: layoutedNodes, edges };
};
