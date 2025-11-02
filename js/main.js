let graph = new Graph();
let svg = null;

async function initializeGraph() {
    try {
        const response = await fetch('graph.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();

        // Add nodes
        data.nodes.forEach(node => {
            graph.addNode(node.id, node.name, node.x, node.y, node.aliases);
        });

        // Add edges
        data.edges.forEach(edge => {
            graph.addEdge(edge.source, edge.target, edge.distance);
        });

        drawNodes();
        if (graph.showAllEdges) {
            drawAllEdges();
        }
    } catch (error) {
        console.error('Error loading graph data:', error);
    }
}

function drawNodes() {
    svg = document.getElementById('map-overlay');
    const image = document.getElementById('campus-map');
    
    // Set SVG dimensions to match the image
    svg.setAttribute('viewBox', `0 0 ${image.naturalWidth} ${image.naturalHeight}`);

    // Add nodes to the map
    graph.nodes.forEach((node) => {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', node.x);
        circle.setAttribute('cy', node.y);
        circle.setAttribute('r', '6');
        circle.setAttribute('fill', '#666');
        circle.setAttribute('data-node-id', node.id);
        svg.appendChild(circle);
    });

    populateDropdowns();
}

function drawAllEdges() {
    graph.nodes.forEach((sourceNode) => {
        sourceNode.neighbors.forEach((distance, targetId) => {
            const targetNode = graph.getNodeInfo(targetId);
            drawEdge(sourceNode.x, sourceNode.y, targetNode.x, targetNode.y, '#ccc', 1);
        });
    });
}

function drawEdge(x1, y1, x2, y2, color, width) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', color);
    line.setAttribute('stroke-width', width);
    svg.appendChild(line);
}

function populateDropdowns() {
    const startSelect = document.getElementById('start-select');
    const endSelect = document.getElementById('end-select');

    // Clear existing options except the first one
    startSelect.innerHTML = '<option value="">Select Start Location</option>';
    endSelect.innerHTML = '<option value="">Select End Location</option>';

    // Convert nodes to array and sort by name
    const sortedNodes = Array.from(graph.nodes.values()).sort((a, b) => 
        a.name.localeCompare(b.name)
    );

    // Add options for each node
    sortedNodes.forEach((node) => {
        const startOption = createOption(node.id, node.name);
        const endOption = createOption(node.id, node.name);

        startSelect.appendChild(startOption);
        endSelect.appendChild(endOption);
    });
}

function createOption(value, text) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    return option;
}

function clearPath() {
    // Remove all lines
    const lines = svg.getElementsByTagName('line');
    while (lines.length > 0) {
        lines[0].remove();
    }

    // Reset node colors
    const circles = svg.getElementsByTagName('circle');
    for (let circle of circles) {
        circle.setAttribute('fill', '#666');
    }

    // Remove node labels
    const texts = svg.getElementsByTagName('text');
    while (texts.length > 0) {
        texts[0].remove();
    }

    // Hide path info
    document.getElementById('path-info').classList.add('hidden');

    if (graph.showAllEdges) {
        drawAllEdges();
    }
}

function drawPath(result) {
    clearPath();

    const { path, distance } = result;
    if (!path) return;

    // Draw edges
    for (let i = 0; i < path.length - 1; i++) {
        const currentNode = graph.getNodeInfo(path[i]);
        const nextNode = graph.getNodeInfo(path[i + 1]);
        drawEdge(currentNode.x, currentNode.y, nextNode.x, nextNode.y, '#4CAF50', 3);
    }

    // Color and label nodes
    path.forEach((nodeId, index) => {
        const node = graph.getNodeInfo(nodeId);
        const circle = svg.querySelector(`circle[data-node-id="${nodeId}"]`);
        
        // Set node color
        if (index === 0) {
            circle.setAttribute('fill', '#4CAF50'); // Start node - green
        } else if (index === path.length - 1) {
            circle.setAttribute('fill', '#f44336'); // End node - red
        } else {
            circle.setAttribute('fill', '#FFA500'); // Intermediate nodes - orange
        }

        // Add node label
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', node.x);
        text.setAttribute('y', node.y - 15); // Position above the node
        text.setAttribute('class', 'node-label');
        text.textContent = node.name;
        svg.appendChild(text);
    });

    // Update path info
    const pathInfo = document.getElementById('path-info');
    const distanceElement = document.getElementById('distance');
    const pathSequenceElement = document.getElementById('path-sequence');

    distanceElement.textContent = `Total Distance: ${distance} meters`;
    pathSequenceElement.textContent = `Path: ${path.map(id => graph.getNodeInfo(id).name).join(' → ')}`;
    pathInfo.classList.remove('hidden');
}

function findPath() {
    const startId = document.getElementById('start-select').value;
    const endId = document.getElementById('end-select').value;

    if (!startId || !endId) {
        alert('Please select both start and end locations');
        return;
    }

    if (startId === endId) {
        alert('Start and end locations cannot be the same');
        return;
    }

    const result = graph.getPath(startId, endId);
    if (!result) {
        alert('No path found between selected locations');
        return;
    }

    drawPath(result);
}

// Initialize everything when the page loads
window.addEventListener('load', () => {
    initializeGraph();
    
    document.getElementById('find-path').addEventListener('click', findPath);
    document.getElementById('clear-path').addEventListener('click', clearPath);
});