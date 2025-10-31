import React, { useState, useCallback } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  convertJsonToReactFlowElements,
  getLayoutedElements,
  resetNodeIdCounter,
} from './components/utils';

const nodeWidth = 170;
const nodeHeight = 36;

function App() {
  const [jsonInput, setJsonInput] = useState('');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [parseError, setParseError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState('');

  const { fitView, setCenter, getNodes } = useReactFlow();

  const handleVisualize = useCallback(() => {
    resetNodeIdCounter();
    setParseError('');
    setSearchResult('');

    try {
      if (!jsonInput.trim()) {
        setParseError('Please enter some JSON data.');
        setNodes([]);
        setEdges([]);
        return;
      }

      const parsedData = JSON.parse(jsonInput);
      const { nodes: newNodes, edges: newEdges } =
        convertJsonToReactFlowElements(parsedData);
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
        newNodes,
        newEdges,
        'TB'
      );

      setNodes(
        layoutedNodes.map((node) => ({
          ...node,
          originalStyle: node.originalStyle || node.style,
        }))
      );
      setEdges(
        layoutedEdges.map((edge) => ({
          ...edge,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
            color: '#333',
          },
          style: { strokeWidth: 2, stroke: '#333' },
        }))
      );

      requestAnimationFrame(() => fitView());
    } catch (error) {
      setParseError('Invalid JSON format. Please check your input.');
      setNodes([]);
      setEdges([]);
    }
  }, [jsonInput, setNodes, setEdges, fitView]);

  const handleSearch = useCallback(() => {
    setSearchResult('');
    if (!searchQuery.trim()) {
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          style: node.originalStyle || node.style,
        }))
      );
      return;
    }

    const currentNodes = getNodes();
    let matchedNode = null;

    const updatedNodes = currentNodes.map((node) => {
      if (!node.originalStyle) {
        node.originalStyle = node.style;
      }
      if (node.data.jsonPath === searchQuery.trim()) {
        matchedNode = node;
        setSearchResult('Match found!');
        return {
          ...node,
          style: {
            ...node.originalStyle,
            border: '2px solid yellow',
            boxShadow: '0 0 10px 2px yellow',
          },
        };
      } else {
        return {
          ...node,
          style: node.originalStyle,
        };
      }
    });

    setNodes(updatedNodes);

    if (matchedNode) {
      const x = matchedNode.position.x + nodeWidth / 2;
      const y = matchedNode.position.y + nodeHeight / 2;
      setCenter(x, y, { zoom: 1.5, duration: 800 });
    } else {
      setSearchResult('No match found.');
    }
  }, [searchQuery, setNodes, setCenter, getNodes]);

  const sampleJson = `{
    "user": {"id": 1, "name": "John Doe", "address": {"city": "New York","country": "USA"}},
    "items": [{"name": "item1","price": 100},{"name": "item2","price": 200,"details": ["electronic","new"]}],
    "isActive": true
  }`;

  return (
    <div className="flex flex-col h-screen p-5 font-sans bg-gray-100">
      <h1 className="text-3xl font-bold text-center mb-6 text-black-700">
        JSON Tree Visualizer
      </h1>

      <div className="mb-5 bg-white p-6 rounded-xl shadow-md">
        <textarea
          className="w-full min-h-[150px] p-3 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Paste or type JSON data here..."
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
        />
        <div className="flex flex-wrap gap-3 mt-4">
          <button
            onClick={handleVisualize}
            className="bg-blue-700 text-white px-5 py-2 rounded-md hover:bg-blue-700 transition"
          >
            Generate Tree
          </button>
          <button
            onClick={() => {
              setJsonInput(sampleJson);
              handleVisualize();
            }}
            className="bg-green-600 text-white px-5 py-2 rounded-md hover:bg-green-700 transition"
          >
            Load Sample JSON
          </button>
          <button
            onClick={() => {
              setJsonInput('');
              setNodes([]);
              setEdges([]);
              setParseError('');
              setSearchQuery('');
              setSearchResult('');
            }}
            className="bg-red-600 text-white px-5 py-2 rounded-md hover:bg-red-700 transition"
          >
            Clear
          </button>
        </div>

        {parseError && <p className="text-red-600 mt-3 font-semibold">{parseError}</p>}

        <div className="flex items-center gap-3 mt-5">
          <input
            type="text"
            className="flex-grow p-3 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            placeholder="Search by JSON path (e.g., $.user.address.city)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
          />
          <button
            onClick={handleSearch}
            className="bg-blue-700 text-white px-5 py-2 rounded-md hover:bg-blue-800 transition"
          >
            Search
          </button>
        </div>

        {searchResult && (
          <p
            className={`mt-3 font-semibold ${
              searchResult.includes('No match') ? 'text-orange-500' : 'text-green-600'
            }`}
          >
            {searchResult}
          </p>
        )}
      </div>

      <div className="flex-grow border border-gray-300 rounded-xl bg-white">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <MiniMap
            nodeStrokeWidth={3}
            nodeColor={(n) => (n.style?.backgroundColor ? n.style.backgroundColor : '#eee')}
          />
          <Controls />
          <Background variant="dots" gap={12} size={1} />
        </ReactFlow>
      </div>
    </div>
  );
}

function FlowWrapper() {
  return (
    <ReactFlowProvider>
      <App />
    </ReactFlowProvider>
  );
}

export default FlowWrapper;
