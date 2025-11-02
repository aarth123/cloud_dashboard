// Global variables
let network = null;
let nodes = null;
let edges = null;
let lastUpdateTime = new Date();
let allNodes = [];
let allEdges = [];
let selectedNodeId = null;

// Node and edge styles with enhanced visual hierarchy
const nodeStyles = {
    region: { 
        shape: 'circle', 
        color: { 
            background: '#1a237e', 
            border: '#00d4ff',
            highlight: { background: '#283593', border: '#00e5ff' },
            hover: { background: '#283593', border: '#00e5ff' }
        }, 
        size: 50,
        font: { size: 14, face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif' },
        borderWidth: 3,
        borderWidthSelected: 5,
        shadow: true
    },
    vpc: { 
        shape: 'box', 
        color: { 
            background: '#0d47a1', 
            border: '#4a90e2',
            highlight: { background: '#1565c0', border: '#64b5f6' }
        },
        size: 40,
        font: { size: 12 },
        borderWidth: 2,
        borderWidthSelected: 4,
        shadow: true
    },
    subnet: { 
        shape: 'box', 
        color: { 
            background: '#1565c0', 
            border: '#357abd',
            highlight: { background: '#1976d2', border: '#64b5f6' }
        },
        size: 35,
        font: { size: 11 },
        borderWidth: 2,
        borderWidthSelected: 3,
        shadow: true
    },
    compute: { 
        shape: 'circle', 
        color: { 
            background: '#00c853', 
            border: '#00e676',
            highlight: { background: '#00e676', border: '#69f0ae' }
        },
        size: 30,
        font: { size: 10 },
        borderWidth: 1,
        borderWidthSelected: 3,
        shadow: true
    },
    storage: { 
        shape: 'square', 
        color: { 
            background: '#ff8f00', 
            border: '#ffa000',
            highlight: { background: '#ffa000', border: '#ffc107' }
        },
        size: 28,
        font: { size: 10 },
        borderWidth: 1,
        borderWidthSelected: 3,
        shadow: true
    },
    database: { 
        shape: 'diamond', 
        color: { 
            background: '#c62828', 
            border: '#ef5350',
            highlight: { background: '#d32f2f', border: '#ef9a9a' }
        },
        size: 35,
        font: { size: 10 },
        borderWidth: 1,
        borderWidthSelected: 3,
        shadow: true
    },
    loadbalancer: { 
        shape: 'triangle', 
        color: { 
            background: '#6a1b9a', 
            border: '#9c27b0',
            highlight: { background: '#7b1fa2', border: '#ba68c8' }
        },
        size: 30,
        font: { size: 10 },
        borderWidth: 1,
        borderWidthSelected: 3,
        shadow: true
    },
    gateway: { 
        shape: 'circle', 
        color: { 
            background: '#00838f', 
            border: '#00bcd4',
            highlight: { background: '#0097a7', border: '#4dd0e1' }
        },
        size: 25,
        font: { size: 9 },
        borderWidth: 1,
        borderWidthSelected: 3,
        shadow: true
    }
};

// Edge styles with improved visibility and interaction
const edgeStyles = {
    default: { 
        color: { color: '#666666', highlight: '#4a90e2', hover: '#4a90e2' }, 
        width: 1.5, 
        arrows: { to: { enabled: true, scaleFactor: 0.6 } },
        smooth: { type: 'continuous', roundness: 0.5 },
        selectionWidth: 2,
        hoverWidth: 2,
        font: { size: 10, strokeWidth: 0, align: 'top' },
        labelHighlightBold: false
    },
    vpn: { 
        color: { color: '#4a90e2', highlight: '#1e88e5', hover: '#1e88e5' }, 
        width: 1.5, 
        dashes: [5, 5], 
        arrows: { to: { enabled: true, scaleFactor: 0.6 } },
        smooth: { type: 'continuous', roundness: 0.5 },
        selectionWidth: 2,
        hoverWidth: 2
    },
    monitoring: { 
        color: { color: '#a0a0b0', highlight: '#757575', hover: '#757575' }, 
        width: 1, 
        dashes: [2, 2], 
        arrows: { to: { enabled: false } },
        smooth: { type: 'continuous', roundness: 0.3 },
        selectionWidth: 1.5,
        hoverWidth: 1.5
    }
};

// Status colors
const statusColors = {
    healthy: '#00ff88',
    warning: '#ffaa00',
    critical: '#ff3344',
    unknown: '#a0a0b0'
};

// Initialize the dashboard when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeNetworkGraph();
    updateLastUpdatedTime();
    
    // Set up auto-refresh if enabled
    const autoRefreshCheckbox = document.getElementById('auto-refresh');
    let refreshInterval = null;
    
    autoRefreshCheckbox.addEventListener('change', function() {
        if (this.checked) {
            refreshInterval = setInterval(updateDashboard, 30000); // Refresh every 30 seconds
        } else if (refreshInterval) {
            clearInterval(refreshInterval);
            refreshInterval = null;
        }
    });
    
    // Initial refresh if auto-refresh is enabled
    if (autoRefreshCheckbox.checked) {
        refreshInterval = setInterval(updateDashboard, 30000);
    }
    
    // Initialize with some sample data
    setTimeout(loadSampleData, 1000);
});

// Initialize the network graph with vis-network
function initializeNetworkGraph() {
    const container = document.getElementById('network-graph');
    
    // Create a network
    const data = {
        nodes: new vis.DataSet([]),
        edges: new vis.DataSet([])
    };
    
    nodes = data.nodes;
    edges = data.edges;
    
    // Physics configuration for better layout
    const physics = {
        barnesHut: {
            gravitationalConstant: -2000,
            centralGravity: 0.3,
            springLength: 200,
            springConstant: 0.04,
            damping: 0.09,
            avoidOverlap: 0.5
        },
        minVelocity: 0.75,
        solver: 'barnesHut',
        stabilization: {
            enabled: true,
            iterations: 1000,
            updateInterval: 25,
            onlyDynamicEdges: false,
            fit: true
        },
        timestep: 0.5,
        adaptiveTimestep: true
    };
    
    // Configure interaction
    const interaction = {
        dragNodes: true,
        dragView: true,
        hideEdgesOnDrag: false,
        hideNodesOnDrag: false,
        hover: true,
        hoverConnectedEdges: true,
        keyboard: {
            enabled: true,
            speed: { x: 10, y: 10, zoom: 0.02 },
            bindToWindow: true
        },
        multiselect: true,
        navigationButtons: true,
        selectable: true,
        selectConnectedEdges: true,
        tooltipDelay: 300,
        zoomView: true
    };
    
    // Configure layout
    const layout = {
        hierarchical: {
            enabled: false,
            levelSeparation: 150,
            nodeSpacing: 100,
            treeSpacing: 200,
            blockShifting: true,
            edgeMinimization: true,
            parentCentralization: true,
            direction: 'UD',
            sortMethod: 'directed'
        }
    };
    
    // Configure edges
    const edgesConfig = {
        arrows: {
            to: { enabled: true, scaleFactor: 0.6 }
        },
        arrowStrikethrough: true,
        color: {
            color: '#666666',
            highlight: '#4a90e2',
            hover: '#4a90e2',
            inherit: 'from',
            opacity: 0.8
        },
        font: {
            color: '#ffffff',
            size: 10,
            face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
            background: 'rgba(0,0,0,0.7)',
            strokeWidth: 0,
            align: 'top',
            multi: 'html',
            vadjust: 0,
            bold: {
                color: '#ffffff',
                size: 12,
                vadjust: 0,
                mod: 'bold'
            }
        },
        hidden: false,
        hoverWidth: 1.5,
        labelHighlightBold: true,
        selectionWidth: 2,
        selfReferenceSize: 20,
        selfReference: {
            angle: 0.5
        },
        shadow: {
            enabled: true,
            color: 'rgba(0,0,0,0.5)',
            size: 10,
            x: 5,
            y: 5
        },
        smooth: {
            enabled: true,
            type: 'continuous',
            roundness: 0.5
        },
        width: 1.5,
        widthConstraint: {
            maximum: 3
        }
    };
    
    // Configure nodes
    const nodesConfig = {
        borderWidth: 2,
        borderWidthSelected: 4,
        chosen: {
            node: function(values, id, selected, hovering) {
                values.shadow = true;
                values.shadowColor = 'rgba(0,0,0,0.6)';
                values.shadowSize = 15;
                values.shadowX = 5;
                values.shadowY = 5;
            }
        },
        color: {
            border: '#00d4ff',
            background: '#1a1a2e',
            highlight: {
                    border: '#00d4ff',
                    background: '#2a2a3e'
                },
                hover: {
                    border: '#00d4ff',
                    background: '#2a2a3e'
                }
            },
            margin: 10,
            fixed: {
                x: false,
                y: false
            },
            scaling: {
                min: 10,
                max: 30,
                label: {
                    enabled: true,
                    min: 8,
                    max: 20,
                    maxVisible: 20,
                    drawThreshold: 5
                }
            }
        },
        edges: {
            width: 1.5,
            color: {
                color: 'rgba(100, 100, 100, 0.7)',
                highlight: 'rgba(0, 212, 255, 0.8)',
                hover: 'rgba(0, 212, 255, 0.8)',
                inherit: 'from',
                opacity: 0.7
            },
            smooth: {
                enabled: true,
                type: 'continuous',
                roundness: 0.5
            },
            arrows: {
                to: {
                    enabled: true,
                    scaleFactor: 0.8,
                    type: 'arrow'
                },
                middle: { enabled: false },
                from: { enabled: false }
            },
            selectionWidth: 2,
            hoverWidth: 2,
            dashes: false,
            shadow: {
                enabled: true,
                color: 'rgba(0,0,0,0.5)',
                size: 10,
                x: 5,
                y: 5
            },
            font: {
                color: '#a0a0b0',
                size: 10,
                face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                strokeWidth: 2,
                strokeColor: '#000000',
                align: 'top',
                multi: 'md',
                vadjust: -5
            },
            labelHighlightBold: true,
            selectionMulti: true,
            selfReferenceSize: 20,
            selfReference: {
                angle: Math.PI / 4
            },
            widthConstraint: {
                maximum: 150
            },
            hidden: false,
            physics: true,
            scaling: {
                min: 1,
                max: 15,
                label: {
                    enabled: true,
                    min: 8,
                    max: 30,
                    maxVisible: 30,
                    drawThreshold: 5
                }
            }
        },
        physics: {
            enabled: true,
            barnesHut: {
                gravitationalConstant: -3000,
                centralGravity: 0.5,
                springLength: 200,
                springConstant: 0.05,
                damping: 0.2,
                avoidOverlap: 0.2
            },
            forceAtlas2Based: {
                gravitationalConstant: -50,
                centralGravity: 0.01,
                springConstant: 0.08,
                springLength: 100,
                damping: 0.4,
                avoidOverlap: 0.1
            },
            repulsion: {
                centralGravity: 0.2,
                springLength: 200,
                springConstant: 0.05,
                nodeDistance: 100,
                damping: 0.09
            },
            hierarchical: {
                enabled: false,
                levelSeparation: 150,
                nodeSpacing: 100,
                treeSpacing: 200,
                blockShifting: true,
                edgeMinimization: true,
                parentCentralization: true,
                direction: 'UD',
                sortMethod: 'hubsize',
                shakeTowards: 'roots'
            },
            maxVelocity: 50,
            minVelocity: 0.1,
            solver: 'barnesHut',
            stabilization: {
                enabled: true,
                iterations: 1000,
                updateInterval: 25,
                onlyDynamicEdges: false,
                fit: true
            },
            timestep: 0.5,
            adaptiveTimestep: true
        },
        interaction: {
            dragNodes: true,
            dragView: true,
            hideEdgesOnDrag: false,
            hideNodesOnDrag: false,
            hover: true,
            hoverConnectedEdges: true,
            keyboard: {
                enabled: true,
                speed: { x: 10, y: 10, zoom: 0.02 },
                bindToWindow: true
            },
            multiselect: false,
            navigationButtons: true,
            selectable: true,
            selectConnectedEdges: true,
            tooltipDelay: 300,
            zoomView: true,
            zoomSpeed: 1,
            zoomSensitivity: 1
        },
        layout: {
            improvedLayout: true,
            hierarchical: {
                enabled: false,
                levelSeparation: 150,
                nodeSpacing: 100,
                treeSpacing: 200,
                blockShifting: true,
                edgeMinimization: true,
                parentCentralization: true,
                direction: 'UD',
                sortMethod: 'hubsize',
                shakeTowards: 'roots'
            }
        },
        groups: {
            region: nodeStyles.region,
            vpc: nodeStyles.vpc,
            subnet: nodeStyles.subnet,
            compute: nodeStyles.compute,
            storage: nodeStyles.storage,
            database: nodeStyles.database,
            loadbalancer: nodeStyles.loadbalancer,
            gateway: nodeStyles.gateway
        },
        configure: {
            enabled: false,
            filter: 'nodes,edges',
            container: undefined,
            showButton: true
        },
        nodes: {
            borderWidth: 2,
            borderWidthSelected: 4,
            chosen: true,
            fixed: {
                x: false,
                y: false
            },
            font: {
                color: '#ffffff',
                size: 12,
                face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                background: 'rgba(0,0,0,0.5)',
                strokeWidth: 2,
                strokeColor: '#000000',
                align: 'center',
                multi: 'md',
                vadjust: 0,
                bold: {
                    color: '#ffffff',
                    size: 12,
                    face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                    vadjust: 0,
                    mod: 'bold'
                },
                ital: {
                },
                selectionWidth: 2,
                hoverWidth: 2,
                dashes: false,
                shadow: {
                    enabled: true,
                    color: 'rgba(0,0,0,0.5)',
                    size: 10,
                    x: 5,
                    y: 5
                },
                font: {
                    color: '#a0a0b0',
                    size: 10,
                    face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                    strokeWidth: 2,
                    strokeColor: '#000000',
                    align: 'top',
                    multi: 'md',
                    vadjust: -5
                },
                labelHighlightBold: true,
                selectionMulti: true,
                selfReferenceSize: 20,
                selfReference: {
                    angle: Math.PI / 4
                },
                widthConstraint: {
                    maximum: 150
                },
                hidden: false,
                physics: true,
                scaling: {
                    min: 1,
                    max: 15,
                    label: {
                        enabled: true,
                        min: 8,
                        max: 30,
                        maxVisible: 30,
                        drawThreshold: 5
                    size: 12,
                    face: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                    vadjust: 0,
                    mod: 'bold italic'
                },
                mono: {
                    color: '#ffffff',
                    size: 15,
                    face: 'courier new',
                    vadjust: 2,
                    mod: ''
                }
            },
            hidden: false,
            icon: {
                face: 'FontAwesome',
                code: undefined,
                weight: undefined,
                size: 50,
                color: '#2B7CE9'
            },
            labelHighlightBold: true,
            level: undefined,
            mass: 1,
            margin: {
                top: 5,
                right: 5,
                bottom: 5,
                left: 5
            },
            physics: true,
            scaling: {
                min: 10,
                max: 30,
                label: {
                    enabled: true,
                    min: 8,
                    max: 30,
                    maxVisible: 30,
                    drawThreshold: 5
                },
                customScalingFunction: function (min, max, total, value) {
                    if (max === min) {
                        return 0.5;
                    } else {
                        const scale = 1 / (max - min);
                        return Math.max(0, (value - min) * scale);
                    }
                }
            },
            shadow: {
                enabled: true,
                color: 'rgba(0,0,0,0.5)',
                size: 10,
                x: 5,
                y: 5
            },
            shape: 'ellipse',
            shapeProperties: {
                borderDashes: false,
                borderRadius: 6,
                interpolation: true,
                useImageSize: false,
                useBorderWithImage: false
            },
            size: 25,
            title: undefined,
            value: undefined,
            x: undefined,
            y: undefined
        },
        physics: {
            enabled: true,
            barnesHut: {
                gravitationalConstant: -3000,
                centralGravity: 0.5,
                springLength: 200,
                springConstant: 0.05,
                damping: 0.2,
                avoidOverlap: 0.2
            },
            forceAtlas2Based: {
                gravitationalConstant: -50,
                centralGravity: 0.01,
                springConstant: 0.08,
                springLength: 100,
                damping: 0.4,
                avoidOverlap: 0.1
            },
            repulsion: {
                centralGravity: 0.2,
                springLength: 200,
                springConstant: 0.05,
                nodeDistance: 100,
                damping: 0.09
            },
            hierarchical: {
                enabled: false,
                levelSeparation: 150,
                nodeSpacing: 100,
                treeSpacing: 200,
                blockShifting: true,
                edgeMinimization: true,
                parentCentralization: true,
                direction: 'UD',
                sortMethod: 'hubsize',
                shakeTowards: 'roots'
            },
            maxVelocity: 50,
            minVelocity: 0.1,
            solver: 'barnesHut',
            stabilization: {
                enabled: true,
                iterations: 1000,
                updateInterval: 25,
                onlyDynamicEdges: false,
                fit: true
            },
            timestep: 0.5,
            adaptiveTimestep: true
        },
        interaction: {
            dragNodes: true,
            dragView: true,
            hideEdgesOnDrag: false,
            hideNodesOnDrag: false,
            hover: true,
            hoverConnectedEdges: true,
            keyboard: {
                enabled: true,
                speed: { x: 10, y: 10, zoom: 0.02 },
                bindToWindow: true
            },
            multiselect: false,
            navigationButtons: true,
            selectable: true,
            selectConnectedEdges: true,
            tooltipDelay: 300,
            zoomView: true,
            zoomSpeed: 1,
            zoomSensitivity: 1
        },
        layout: {
            improvedLayout: true,
            hierarchical: {
                enabled: false,
                levelSeparation: 150,
                nodeSpacing: 100,
                treeSpacing: 200,
                blockShifting: true,
                edgeMinimization: true,
                parentCentralization: true,
                direction: 'UD',
                sortMethod: 'hubsize',
                shakeTowards: 'roots'
            }
        },
        groups: {
            region: nodeStyles.region,
            vpc: nodeStyles.vpc,
            subnet: nodeStyles.subnet,
            compute: nodeStyles.compute,
            storage: nodeStyles.storage,
            database: nodeStyles.database,
            loadbalancer: nodeStyles.loadbalancer,
            gateway: nodeStyles.gateway
        },
        configure: {
            enabled: false,
            filter: 'nodes,edges',
            container: undefined,
            showButton: true
        },
        manipulation: {
            enabled: false,
            initiallyActive: false,
            addNode: true,
            addEdge: true,
            editEdge: true,
            deleteNode: true,
            deleteEdge: true,
            controlNodeStyle: {}
        },
        autoResize: true,
        clickToUse: false,
        height: '100%',
        width: '100%',
        locale: 'en',
        locales: {},
        localesToLoad: [],
        clickToUse: false
    };
    
    // Initialize the network
    network = new vis.Network(container, data, options);
    
    // Add event listeners for network interactions
    network.on('selectNode', function(params) {
        selectedNodeId = params.nodes[0];
        const node = nodes.get(selectedNodeId);
        showResourceDetails(node);
        
        // Highlight connected nodes and edges
        const connectedEdges = network.getConnectedEdges(selectedNodeId);
        const connectedNodes = [];
        
        connectedEdges.forEach(edgeId => {
            const edge = edges.get(edgeId);
            if (edge.from === selectedNodeId) {
                connectedNodes.push(edge.to);
            } else {
                connectedNodes.push(edge.from);
            }
        });
        
        // Update node styles
        nodes.forEach(node => {
            const isConnected = connectedNodes.includes(node.id);
            const isSelected = node.id === selectedNodeId;
            
            let color = node.color;
            if (isSelected) {
                color = { ...color, border: '#00ff88', background: color.background };
            } else if (isConnected) {
                color = { ...color, border: '#00d4ff', background: color.background };
            }
            
            nodes.update({
                id: node.id,
                color: color,
                borderWidth: isSelected ? 4 : (isConnected ? 3 : 2),
                shadow: isSelected || isConnected
            });
        });
        
        // Update edge styles
        edges.forEach(edge => {
            const isConnected = connectedEdges.includes(edge.id);
            const isSelected = edge.from === selectedNodeId || edge.to === selectedNodeId;
            
            edges.update({
                id: edge.id,
                color: isConnected ? {
                    color: isSelected ? '#00ff88' : '#00d4ff',
                    highlight: '#00ff88',
                    hover: '#00d4ff',
                    opacity: isSelected ? 1.0 : 0.8
                } : edge.color,
                width: isSelected ? 3 : (isConnected ? 2 : 1.5),
                dashes: isConnected ? false : edge.dashes
            });
        });
    });
    
    network.on('deselectNode', function() {
        // Reset all node styles
        nodes.forEach(node => {
            nodes.update({
                id: node.id,
                color: node.color,
                borderWidth: 2,
                shadow: false
            });
        });
        
        // Reset all edge styles
        edges.forEach(edge => {
            edges.update({
                id: edge.id,
                color: {
                    color: edge.color.color || '#666666',
                    highlight: edge.color.highlight || '#00d4ff',
                    hover: edge.color.hover || '#00d4ff',
                    opacity: 0.7
                },
                width: 1.5,
                dashes: edge.dashes || false
            });
        });
        
        selectedNodeId = null;
        showResourceDetails(null);
    });
    
    // Add hover effects
    network.on('hoverNode', function(params) {
        if (selectedNodeId !== null) return; // Skip if a node is already selected
        
        const nodeId = params.node;
        const node = nodes.get(nodeId);
        
        // Highlight connected nodes
        const connectedEdges = network.getConnectedEdges(nodeId);
        const connectedNodes = [];
        
        connectedEdges.forEach(edgeId => {
            const edge = edges.get(edgeId);
            if (edge.from === nodeId) {
                connectedNodes.push(edge.to);
            } else {
                connectedNodes.push(edge.from);
            }
        });
        
        // Update node styles
        nodes.forEach(n => {
            const isConnected = connectedNodes.includes(n.id);
            const isHovered = n.id === nodeId;
            
            nodes.update({
                id: n.id,
                color: {
                    ...n.color,
                    border: isHovered ? '#00ff88' : (isConnected ? '#00d4ff' : n.color.border)
                },
                borderWidth: isHovered ? 3 : (isConnected ? 2 : n.borderWidth || 2),
                shadow: isHovered || isConnected
            });
        });
        
        // Update edge styles
        edges.forEach(edge => {
            const isConnected = connectedEdges.includes(edge.id);
            
            edges.update({
                id: edge.id,
                color: isConnected ? {
                    color: '#00d4ff',
                    highlight: '#00ff88',
                    hover: '#00d4ff',
                    opacity: 1.0
                } : edge.color,
                width: isConnected ? 2 : edge.width,
                dashes: isConnected ? false : edge.dashes
            });
        });
    });
    
    network.on('blurNode', function() {
        if (selectedNodeId !== null) return; // Skip if a node is already selected
        
        // Reset all node styles
        nodes.forEach(node => {
            nodes.update({
                id: node.id,
                color: node.color,
                borderWidth: 2,
                shadow: false
            });
        });
        
        // Reset all edge styles
        edges.forEach(edge => {
            edges.update({
                id: edge.id,
                color: {
                    color: edge.color.color || '#666666',
                    highlight: edge.color.highlight || '#00d4ff',
                    hover: edge.color.hover || '#00d4ff',
                    opacity: 0.7
                },
                width: 1.5,
                dashes: edge.dashes || false
            });
        });
    });
    
    // Add double click to zoom to node
    network.on('doubleClick', function(params) {
        if (params.nodes.length > 0) {
            const nodeId = params.nodes[0];
            const nodePosition = network.getPosition(nodeId);
            network.moveTo({
                position: nodePosition,
                scale: 1.5,
                animation: {
                    duration: 1000,
                    easingFunction: 'easeInOutCubic'
                }
            });
        }
    });
    
    // Add right-click context menu
    network.on('oncontext', function(params) {
        params.event.preventDefault();
        
        if (params.nodes.length > 0) {
            const nodeId = params.nodes[0];
            const node = nodes.get(nodeId);
            
            // Create context menu
            const contextMenu = document.createElement('div');
            contextMenu.className = 'context-menu';
            contextMenu.style.position = 'absolute';
            contextMenu.style.left = params.event.clientX + 'px';
            contextMenu.style.top = params.event.clientY + 'px';
            contextMenu.style.background = '#2a2a3e';
            contextMenu.style.border = '1px solid #444';
            contextMenu.style.borderRadius = '4px';
            contextMenu.style.padding = '5px 0';
            contextMenu.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
            contextMenu.style.zIndex = '1000';
            
            // Add menu items
            const menuItems = [
                { label: 'View Details', icon: 'info-circle', action: () => showResourceDetails(node) },
                { label: 'Inspect Metrics', icon: 'chart-line', action: () => inspectMetrics(node) },
                { label: 'View in Console', icon: 'external-link-alt', action: () => openInConsole(node) },
                { label: 'Tag Resource', icon: 'tag', action: () => tagResource(node) }
            ];
            
            menuItems.forEach(item => {
                const menuItem = document.createElement('div');
                menuItem.className = 'context-menu-item';
                menuItem.style.padding = '8px 20px';
                menuItem.style.cursor = 'pointer';
                menuItem.style.display = 'flex';
                menuItem.style.alignItems = 'center';
                menuItem.style.gap = '8px';
                menuItem.style.color = '#ffffff';
                menuItem.style.fontSize = '14px';
                menuItem.innerHTML = `<i class="fas fa-${item.icon}"></i> ${item.label}`;
                
                menuItem.addEventListener('mouseover', () => {
                    menuItem.style.background = '#3a3a5e';
                });
                
                menuItem.addEventListener('mouseout', () => {
                    menuItem.style.background = 'transparent';
                });
                
                menuItem.addEventListener('click', (e) => {
                    e.stopPropagation();
                    item.action();
                    document.body.removeChild(contextMenu);
                });
                
                contextMenu.appendChild(menuItem);
            });
            
            // Add to document
            document.body.appendChild(contextMenu);
            
            // Close menu when clicking outside
            const closeMenu = function(e) {
                if (!contextMenu.contains(e.target)) {
                    document.body.removeChild(contextMenu);
                    document.removeEventListener('click', closeMenu);
                }
            };
            
            setTimeout(() => {
                document.addEventListener('click', closeMenu);
            }, 100);
        }
    });
    
    // Handle drag end
    network.on('dragEnd', function(params) {
        // In a real app, you might want to save the new positions
        console.log('Node positions updated');
    });
    
    // Handle zoom events
    network.on('zoom', function(params) {
        // Adjust label sizes based on zoom level
        const scale = params.scale;
        const baseSize = 12;
        const minSize = 8;
        const maxSize = 16;
        
        // Calculate new font size based on zoom level
        let newSize = Math.max(minSize, Math.min(maxSize, baseSize / scale));
        
        // Update node font sizes
        nodes.forEach(node => {
            if (node.font) {
                nodes.update({
                    id: node.id,
                    font: { ...node.font, size: newSize }
                });
            }
        });
    });
}

// Generate a random status for resources
function getRandomStatus() {
    const statuses = ['healthy', 'healthy', 'healthy', 'warning', 'critical'];
    return statuses[Math.floor(Math.random() * statuses.length)];
}

// Generate random metrics for resources
function getRandomMetrics(type) {
    const baseMetrics = {
        cpu: Math.floor(Math.random() * 100),
        memory: Math.floor(Math.random() * 100),
        traffic: (Math.random() * 10).toFixed(2)
    };
    
    // Adjust metrics based on resource type
    switch(type) {
        case 'compute':
            baseMetrics.cpu = Math.max(10, Math.min(90, baseMetrics.cpu + 10));
            baseMetrics.memory = Math.max(20, baseMetrics.memory);
            break;
        case 'database':
            baseMetrics.cpu = Math.max(5, Math.min(70, baseMetrics.cpu));
            baseMetrics.memory = Math.max(30, baseMetrics.memory);
            break;
        case 'storage':
            baseMetrics.cpu = Math.max(1, Math.min(30, baseMetrics.cpu));
            baseMetrics.memory = Math.max(10, baseMetrics.memory);
            break;
    }
    
    return baseMetrics;
}

// Generate a cloud region with resources
function generateRegion(regionId, name, provider) {
    const regionNodes = [];
    const regionEdges = [];
    let nodeId = regionId * 100 + 1;
    
    // Add region node
    const regionNode = {
        id: regionId,
        label: name,
        title: `${name} | ${provider} Region`,
        type: 'region',
        provider: provider,
        status: 'healthy',
        ...nodeStyles.region,
        metrics: {
            instances: Math.floor(Math.random() * 20) + 5,
            vpcs: Math.floor(Math.random() * 3) + 1,
            traffic: (Math.random() * 100).toFixed(2)
        },
        font: { size: 14, color: '#ffffff' },
        borderWidth: 2,
        borderWidthSelected: 4,
        shadow: true
    };
    regionNodes.push(regionNode);
    
    // Create VPCs
    const vpcCount = Math.floor(Math.random() * 2) + 2; // 2-3 VPCs per region
    for (let v = 1; v <= vpcCount; v++) {
        const vpcId = nodeId++;
        const vpcNode = {
            id: vpcId,
            label: `VPC-${v}`,
            title: `VPC-${v} | ${name} | ${provider}`,
            type: 'vpc',
            provider: provider,
            region: name,
            status: 'healthy',
            ...nodeStyles.vpc,
            metrics: getRandomMetrics('network'),
            font: { size: 12, color: '#ffffff' },
            borderWidth: 2,
            borderWidthSelected: 4,
            shadow: true
        };
        regionNodes.push(vpcNode);
        regionEdges.push({
            from: regionId,
            to: vpcId,
            label: 'contains',
            ...edgeStyles.default
        });
        
        // Create subnets in each VPC
        const subnetCount = 2; // 2 subnets per VPC
        for (let s = 1; s <= subnetCount; s++) {
            const subnetId = nodeId++;
            const subnetNode = {
                id: subnetId,
                label: `Subnet-${s}`,
                title: `Subnet-${s} | VPC-${v} | ${name}-${String.fromCharCode(96 + s)}`,
                type: 'subnet',
                provider: provider,
                region: name,
                vpc: `VPC-${v}`,
                status: 'healthy',
                ...nodeStyles.subnet,
                metrics: getRandomMetrics('network'),
                font: { size: 11, color: '#ffffff' },
                borderWidth: 2,
                borderWidthSelected: 4,
                shadow: true
            };
            regionNodes.push(subnetNode);
            regionEdges.push({
                from: vpcId,
                to: subnetId,
                label: 'contains',
                ...edgeStyles.default
            });
            
            // Add resources to subnets
            const resourceCount = Math.floor(Math.random() * 3) + 2; // 2-4 resources per subnet
            for (let r = 0; r < resourceCount; r++) {
                const resourceId = nodeId++;
                let resourceNode;
                let resourceType;
                
                // Distribute resource types
                const resourceTypeRand = Math.random();
                if (resourceTypeRand < 0.4) {
                    // Compute instances (40% chance)
                    resourceType = 'compute';
                    const instanceTypes = ['t3.medium', 't3.large', 'm5.large', 'c5.xlarge'];
                    const instanceType = instanceTypes[Math.floor(Math.random() * instanceTypes.length)];
                    resourceNode = {
                        id: resourceId,
                        label: `EC2-${resourceId}`,
                        title: `EC2 Instance\nType: ${instanceType}\nStatus: Running`,
                        type: 'compute',
                        provider: provider,
                        region: name,
                        vpc: `VPC-${v}`,
                        subnet: `Subnet-${s}`,
                        instanceType: instanceType,
                        status: getRandomStatus(),
                        ...nodeStyles.compute,
                        metrics: getRandomMetrics('compute'),
                        font: { size: 10, color: '#ffffff' },
                        borderWidth: 2,
                        borderWidthSelected: 4,
                        shadow: true
                    };
                } else if (resourceTypeRand < 0.7) {
                    // Storage (30% chance)
                    resourceType = 'storage';
                    const storageTypes = ['S3', 'EBS', 'EFS'];
                    const storageType = storageTypes[Math.floor(Math.random() * storageTypes.length)];
                    resourceNode = {
                        id: resourceId,
                        label: `${storageType}-${resourceId}`,
                        title: `${storageType} Storage\nRegion: ${name}\nStatus: Active`,
                        type: 'storage',
                        provider: provider,
                        region: name,
                        vpc: `VPC-${v}`,
                        subnet: `Subnet-${s}`,
                        storageType: storageType,
                        status: getRandomStatus(),
                        ...nodeStyles.storage,
                        metrics: getRandomMetrics('storage'),
                        font: { size: 10, color: '#ffffff' },
                        borderWidth: 2,
                        borderWidthSelected: 4,
                        shadow: true
                    };
                } else if (resourceTypeRand < 0.9) {
                    // Database (20% chance)
                    resourceType = 'database';
                    const dbTypes = ['RDS', 'DynamoDB', 'Aurora'];
                    const dbType = dbTypes[Math.floor(Math.random() * dbTypes.length)];
                    resourceNode = {
                        id: resourceId,
                        label: `${dbType}-${resourceId}`,
                        title: `${dbType} Database\nRegion: ${name}\nStatus: Available`,
                        type: 'database',
                        provider: provider,
                        region: name,
                        vpc: `VPC-${v}`,
                        subnet: `Subnet-${s}`,
                        dbType: dbType,
                        status: getRandomStatus(),
                        ...nodeStyles.database,
                        metrics: getRandomMetrics('database'),
                        font: { size: 10, color: '#ffffff' },
                        borderWidth: 2,
                        borderWidthSelected: 4,
                        shadow: true
                    };
                } else {
                    // Load Balancer (10% chance)
                    resourceType = 'loadbalancer';
                    const lbTypes = ['ALB', 'NLB', 'ELB'];
                    const lbType = lbTypes[Math.floor(Math.random() * lbTypes.length)];
                    resourceNode = {
                        id: resourceId,
                        label: `${lbType}-${resourceId}`,
                        title: `${lbType} Load Balancer\nRegion: ${name}\nStatus: Active`,
                        type: 'loadbalancer',
                        provider: provider,
                        region: name,
                        vpc: `VPC-${v}`,
                        status: getRandomStatus(),
                        ...nodeStyles.loadbalancer,
                        metrics: getRandomMetrics('network'),
                        font: { size: 10, color: '#ffffff' },
                        borderWidth: 2,
                        borderWidthSelected: 4,
                        shadow: true
                    };
                }
                
                regionNodes.push(resourceNode);
                regionEdges.push({
                    from: subnetId,
                    to: resourceId,
                    label: 'hosts',
                    ...edgeStyles.default
                });
                
                // Add some connections between resources
                if (Math.random() > 0.7 && regionNodes.length > 5) {
                    const targetIndex = Math.max(5, Math.floor(Math.random() * (regionNodes.length - 5)) + 5);
                    const targetNode = regionNodes[targetIndex];
                    
                    // Don't connect to self or to regions/VPCs/subnets
                    if (targetNode.id !== resourceId && 
                        targetNode.type !== 'region' && 
                        targetNode.type !== 'vpc' && 
                        targetNode.type !== 'subnet') {
                        
                        const edgeType = Math.random() > 0.5 ? 'default' : 'vpn';
                        regionEdges.push({
                            from: resourceId,
                            to: targetNode.id,
                            label: 'connects to',
                            ...edgeStyles[edgeType]
                        });
                    }
                }
            }
        }
    }
    
    // Add internet gateway
    const igwId = nodeId++;
    const igwNode = {
        id: igwId,
        label: 'IGW',
        title: `Internet Gateway | ${name} | ${provider}`,
        type: 'gateway',
        provider: provider,
        region: name,
        status: 'healthy',
        ...nodeStyles.gateway,
        metrics: getRandomMetrics('network'),
        font: { size: 10, color: '#ffffff' },
        borderWidth: 2,
        borderWidthSelected: 4,
        shadow: true
    };
    regionNodes.push(igwNode);
    regionEdges.push({
        from: regionId,
        to: igwId,
        label: 'connects to',
        ...edgeStyles.vpn
    });
    
    return { nodes: regionNodes, edges: regionEdges, lastId: nodeId };
}

// Load sample data for the network graph
function loadSampleData() {
    // Clear existing data
    allNodes = [];
    allEdges = [];
    
    // Define regions
    const regions = [
        { id: 1, name: 'us-east-1', provider: 'AWS' },
        { id: 2, name: 'eu-west-1', provider: 'AWS' },
        { id: 3, name: 'asia-south1', provider: 'GCP' }
    ];
    
    // Generate data for each region
    let lastId = 1;
    regions.forEach(region => {
        const regionData = generateRegion(region.id, region.name, region.provider);
        allNodes = [...allNodes, ...regionData.nodes];
        allEdges = [...allEdges, ...regionData.edges];
        lastId = Math.max(lastId, regionData.lastId);
    });
    
    // Add cross-region connections
    addCrossRegionConnections(allNodes, allEdges, lastId);
    
    // Add nodes and edges to the network
    nodes = new vis.DataSet(allNodes);
    edges = new vis.DataSet(allEdges);
    
    // Update the network with new data
    if (network) {
        network.setData({ nodes: nodes, edges: edges });
        
        // Fit the network to show all nodes
        setTimeout(() => {
            network.fit({
                animation: {
                    duration: 1000,
                    easingFunction: 'easeInOutCubic'
                }
            });
            
            // Apply initial clustering by region
            clusterByRegion();
            
        }, 100);
    }
    
    // Update metrics
    updateMetrics();
}

// Add connections between regions
function addCrossRegionConnections(nodes, edges, startId) {
    // Find all regions
    const regions = nodes.filter(node => node.type === 'region');
    let edgeId = startId;
    
    // Connect each region to 1-2 other regions
    regions.forEach((region, index) => {
        const numConnections = Math.min(2, regions.length - 1);
        const connectedIndices = new Set();
        
        for (let i = 0; i < numConnections; i++) {
            let targetIndex;
            do {
                targetIndex = Math.floor(Math.random() * regions.length);
            } while (targetIndex === index || connectedIndices.has(targetIndex));
            
            connectedIndices.add(targetIndex);
            
            // Add a connection between regions
            edges.push({
                id: edgeId++,
                from: region.id,
                to: regions[targetIndex].id,
                label: 'peered',
                ...edgeStyles.vpn,
                width: 2
            });
        }
        
        // Add monitoring connections
        const monitoringNode = {
            id: edgeId++,
            label: 'Monitor',
            title: 'CloudWatch Monitoring',
            type: 'monitoring',
            provider: 'AWS',
            shape: 'square',
            color: '#a0a0b0',
            size: 15,
            font: { size: 8, color: '#ffffff' },
            borderWidth: 1,
            borderWidthSelected: 2,
            shadow: true
        };
        
        nodes.push(monitoringNode);
        edges.push({
            id: edgeId++,
            from: monitoringNode.id,
            to: region.id,
            label: 'monitors',
            ...edgeStyles.monitoring
        });
    });
}

// Cluster nodes by region
function clusterByRegion() {
    if (!network) return;
    
    // Get all region nodes
    const regionNodes = nodes.get({
        filter: node => node.type === 'region'
    });
    
    // Create clusters for each region
    regionNodes.forEach(region => {
        network.clusterOutliers(region.id, {
            joinCondition: function(nodeOptions) {
                return nodeOptions.region === region.label;
            },
            clusterNodeProperties: {
                borderWidth: 3,
                shape: 'circle',
                font: { size: 16 },
                label: region.label,
                title: `${region.label} Cluster`,
                color: {
                    border: region.color,
                    background: region.color + '33', // Add transparency
                    highlight: {
                        border: region.color,
                        background: region.color + '66' // Less transparency on highlight
                    }
                }
            }
        });
    });
}
}

// Update the dashboard with fresh data
function updateDashboard() {
    // In a real application, this would fetch data from an API
    console.log('Updating dashboard data...');
    
    // Simulate data update
    updateMetrics();
    updateLastUpdatedTime();
    
    // Add a log entry
    addLogEntry('Dashboard data refreshed', 'info');
}

// Update the last updated time display
function updateLastUpdatedTime() {
    lastUpdateTime = new Date();
    const timeString = lastUpdateTime.toLocaleTimeString();
    document.getElementById('last-updated').textContent = timeString;
}

// Show resource details in the bottom panel
function showResourceDetails(node) {
    const detailsPanel = document.querySelector('#resource-details');
    
    if (!node) {
        detailsPanel.innerHTML = `
            <div class="no-selection">
                <i class="fas fa-mouse-pointer"></i>
                <p>Select a resource to view details</p>
                <small>Click on any node in the graph to inspect it</small>
            </div>
        `;
        return;
    }
    
    // Format the title with line breaks
    const title = (node.title || '').replace(/\n/g, '<br>');
    
    // Get status color
    const statusColor = statusColors[node.status] || statusColors.unknown;
    
    // Format metrics if available
    let metricsHtml = '';
    if (node.metrics) {
        metricsHtml = `
            <div class="metrics-container">
                <h4>Metrics</h4>
                <div class="metrics-grid">
                    ${node.metrics.cpu !== undefined ? `
                        <div class="metric-item">
                            <div class="metric-label">CPU</div>
                            <div class="metric-value">${node.metrics.cpu}%</div>
                            <div class="metric-progress">
                                <div class="progress-bar" style="width: ${node.metrics.cpu}%; background: ${getMetricColor(node.metrics.cpu, 70, 90)};"></div>
                            </div>
                        </div>
                    ` : ''}
                    ${node.metrics.memory !== undefined ? `
                        <div class="metric-item">
                            <div class="metric-label">Memory</div>
                            <div class="metric-value">${node.metrics.memory}%</div>
                            <div class="metric-progress">
                                <div class="progress-bar" style="width: ${node.metrics.memory}%; background: ${getMetricColor(node.metrics.memory, 70, 90)};"></div>
                            </div>
                        </div>
                    ` : ''}
                    ${node.metrics.traffic !== undefined ? `
                        <div class="metric-item">
                            <div class="metric-label">Traffic</div>
                            <div class="metric-value">${node.metrics.traffic} GB</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }
    
    // Format tags if available
    let tagsHtml = '';
    const tags = [];
    if (node.provider) tags.push({ label: node.provider, color: '#4a90e2' });
    if (node.region) tags.push({ label: node.region, color: '#357abd' });
    if (node.type) tags.push({ label: node.type, color: '#5e5e8f' });
    
    if (tags.length > 0) {
        tagsHtml = `
            <div class="tags-container">
                ${tags.map(tag => `
                    <span class="tag" style="background: ${tag.color}20; border-left: 3px solid ${tag.color};">
                        ${tag.label}
                    </span>
                `).join('')}
            </div>
        `;
    }
    
    // Format actions based on resource type
    let actionsHtml = '';
    if (node.type === 'compute') {
        actionsHtml = `
            <div class="detail-actions">
                <button class="btn btn-sm" onclick="executeAction('ssh', ${node.id})">
                    <i class="fas fa-terminal"></i> Connect
                </button>
                <button class="btn btn-sm" onclick="executeAction('metrics', ${node.id})">
                    <i class="fas fa-chart-line"></i> Metrics
                </button>
                <button class="btn btn-sm" onclick="executeAction('logs', ${node.id})">
                    <i class="fas fa-scroll"></i> Logs
                </button>
            </div>
        `;
    } else if (node.type === 'database') {
        actionsHtml = `
            <div class="detail-actions">
                <button class="btn btn-sm" onclick="executeAction('query', ${node.id})">
                    <i class="fas fa-database"></i> Query
                </button>
                <button class="btn btn-sm" onclick="executeAction('backup', ${node.id})">
                    <i class="fas fa-save"></i> Backup
                </button>
            </div>
        `;
    } else {
        actionsHtml = `
            <div class="detail-actions">
                <button class="btn btn-sm" onclick="executeAction('inspect', ${node.id})">
                    <i class="fas fa-search"></i> Inspect
                </button>
                <button class="btn btn-sm" onclick="executeAction('monitor', ${node.id})">
                    <i class="fas fa-chart-pie"></i> Monitor
                </button>
            </div>
        `;
    }
    
    // Build the details HTML
    const details = `
        <div class="resource-detail">
            <div class="resource-header">
                <div class="resource-icon" style="background: ${node.color.background};">
                    <i class="fas fa-${getIconForType(node.type)}"></i>
                </div>
                <div class="resource-title">
                    <h3>${node.label}</h3>
                    <div class="resource-status" style="color: ${statusColor};">
                        <i class="fas fa-circle"></i> ${node.status || 'Unknown'}
                    </div>
                </div>
            </div>
            
            ${tagsHtml}
            
            <div class="detail-section">
                <h4>Details</h4>
                <div class="detail-grid">
                    ${node.type ? `
                        <div class="detail-row">
                            <span class="detail-label">Type:</span>
                            <span class="detail-value">${node.type}</span>
                        </div>
                    ` : ''}
                    ${node.provider ? `
                        <div class="detail-row">
                            <span class="detail-label">Provider:</span>
                            <span class="detail-value">${node.provider}</span>
                        </div>
                    ` : ''}
                    ${node.region ? `
                        <div class="detail-row">
                            <span class="detail-label">Region:</span>
                            <span class="detail-value">${node.region}</span>
                        </div>
                    ` : ''}
                    ${node.vpc ? `
                        <div class="detail-row">
                            <span class="detail-label">VPC:</span>
                            <span class="detail-value">${node.vpc}</span>
                        </div>
                    ` : ''}
                    ${node.subnet ? `
                        <div class="detail-row">
                            <span class="detail-label">Subnet:</span>
                            <span class="detail-value">${node.subnet}</span>
                        </div>
                    ` : ''}
                    ${node.instanceType ? `
                        <div class="detail-row">
                            <span class="detail-label">Instance Type:</span>
                            <span class="detail-value">${node.instanceType}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            ${metricsHtml}
            
            <div class="detail-section">
                <h4>Description</h4>
                <p>${title || 'No description available'}</p>
            </div>
            
            ${actionsHtml}
        </div>
    `;
    
    detailsPanel.innerHTML = details;
    
    // Add a log entry
    addLogEntry(`Selected resource: ${node.label} (${node.group})`, 'info');
}

// Add a log entry to the activity log
function addLogEntry(message, type = 'info') {
    const logContainer = document.querySelector('#activity-log');
    const timeString = new Date().toLocaleTimeString();
    
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-check-circle';
    else if (type === 'warning') iconClass = 'fa-exclamation-triangle';
    else if (type === 'error') iconClass = 'fa-times-circle';
    
    logEntry.innerHTML = `
        <span class="log-time">${timeString}</span>
        <span class="log-message">${message}</span>
        <span class="log-status ${type}"><i class="fas ${iconClass}"></i></span>
    `;
    
    // Insert at the top of the log
    if (logContainer.firstChild) {
        logContainer.insertBefore(logEntry, logContainer.firstChild);
    } else {
        logContainer.appendChild(logEntry);
    }
    
    // Limit the number of log entries
    while (logContainer.children.length > 50) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

// Update the metrics cards with sample data
function updateMetrics() {
    const metrics = {
        'Total Resources': { value: Math.floor(Math.random() * 50) + 100, trend: (Math.random() * 5 - 2).toFixed(1) },
        'Active Regions': { value: Math.floor(Math.random() * 5) + 1, trend: (Math.random() * 3).toFixed(1) },
        'CPU Utilization': { value: Math.floor(Math.random() * 30) + 20, trend: (Math.random() * 5 - 2).toFixed(1) },
        'Memory Usage': { value: Math.floor(Math.random() * 40) + 30, trend: (Math.random() * 4 - 1).toFixed(1) },
        'Network Traffic': { value: (Math.random() * 5 + 1).toFixed(1), trend: (Math.random() * 10 + 2).toFixed(1) },
        'Storage Usage': { value: (Math.random() * 3 + 2).toFixed(1), trend: (Math.random() * 3 + 1).toFixed(1) }
    };
    
    // Update each metric card
    const metricCards = document.querySelectorAll('.metric-card');
    metricCards.forEach(card => {
        const title = card.querySelector('.metric-title').textContent;
        if (metrics[title]) {
            const metric = metrics[title];
            const valueElement = card.querySelector('.metric-value');
            const trendElement = card.querySelector('.metric-trend');
            
            // Update value
            valueElement.textContent = title.includes('GB') || title.includes('TB') ? 
                `${metric.value} ${title.split(' ').pop()}` : 
                `${metric.value}${title === 'CPU Utilization' || title === 'Memory Usage' ? '%' : ''}`;
            
            // Update trend
            const isUp = parseFloat(metric.trend) >= 0;
            trendElement.className = `metric-trend ${isUp ? 'up' : 'down'}`;
            trendElement.innerHTML = `<i class="fas fa-arrow-${isUp ? 'up' : 'down'}"></i> ${Math.abs(metric.trend)}%`;
        }
    });
}

// Helper function to get icon for resource type
function getIconForType(type) {
    const icons = {
        'compute': 'server',
        'storage': 'hdd',
        'database': 'database',
        'network': 'network-wired',
        'loadbalancer': 'balance-scale',
        'gateway': 'door-open',
        'region': 'globe-americas',
        'vpc': 'cloud',
        'subnet': 'sitemap',
        'monitoring': 'chart-line'
    };
    return icons[type] || 'cube';
}

// Helper function to get color based on metric value
function getMetricColor(value, warningThreshold = 70, criticalThreshold = 90) {
    if (value >= criticalThreshold) return '#ff3344';
    if (value >= warningThreshold) return '#ffaa00';
    return '#00ff88';
}

// Handle action button clicks
function executeAction(action, nodeId) {
    const node = nodes.get(nodeId);
    if (!node) return;
    
    let message = '';
    
    switch (action) {
        case 'ssh':
            message = `Initiating SSH connection to ${node.label}...`;
            // In a real app, this would open an SSH session
            break;
        case 'metrics':
            message = `Opening metrics dashboard for ${node.label}...`;
            // In a real app, this would open a metrics dashboard
            break;
        case 'logs':
            message = `Fetching logs for ${node.label}...`;
            // In a real app, this would fetch and display logs
            break;
        case 'query':
            message = `Opening query interface for ${node.label}...`;
            // In a real app, this would open a database query interface
            break;
        case 'backup':
            message = `Initiating backup for ${node.label}...`;
            // In a real app, this would start a backup
            break;
        case 'inspect':
            message = `Inspecting ${node.label}...`;
            // In a real app, this would show detailed inspection
            break;
        case 'monitor':
            message = `Opening monitoring for ${node.label}...`;
            // In a real app, this would open monitoring tools
            break;
        default:
            message = `Action '${action}' not implemented for ${node.label}`;
    }
    
    addLogEntry(message, 'info');
    
    // Show a notification
    showNotification(message, 'info');
}

// Show a notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">×</button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }
    }, 5000);
}

// Filter functions
function filterByProvider() {
    const provider = document.getElementById('cloud-provider').value.toLowerCase();
    
    // If 'all' is selected, show all nodes
    if (provider === 'all') {
        nodes.forEach(node => {
            nodes.update({ id: node.id, hidden: false });
        });
        addLogEntry('Showing all providers', 'info');
        return;
    }
    
    // Otherwise, filter nodes by provider
    nodes.forEach(node => {
        const nodeProvider = (node.provider || '').toLowerCase();
        nodes.update({ 
            id: node.id, 
            hidden: nodeProvider !== provider && node.type !== 'region' // Always show regions
        });
    });
    
    addLogEntry(`Filtered by provider: ${provider}`, 'info');
    
    // If a node is selected, make sure it's still visible
    if (selectedNodeId) {
        const selectedNode = nodes.get(selectedNodeId);
        if (selectedNode && selectedNode.hidden) {
            network.unselectAll();
            selectedNodeId = null;
            showResourceDetails(null);
        }
    }
}

function filterByResourceType() {
    const resourceType = document.getElementById('resource-type').value.toLowerCase();
    
    // If 'all' is selected, show all nodes
    if (resourceType === 'all') {
        nodes.forEach(node => {
            nodes.update({ id: node.id, hidden: false });
        });
        addLogEntry('Showing all resource types', 'info');
        return;
    }
    
    // Map filter values to node types
    const typeMap = {
        'compute': ['compute'],
        'storage': ['storage'],
        'network': ['vpc', 'subnet', 'loadbalancer', 'gateway'],
        'database': ['database']
    };
    
    const typesToShow = typeMap[resourceType] || [];
    
    // Filter nodes by type
    nodes.forEach(node => {
        const nodeType = node.type || '';
        const shouldShow = typesToShow.includes(nodeType) || 
                         node.type === 'region' || // Always show regions
                         (resourceType === 'network' && node.type === 'gateway'); // Include gateways in network
        
        nodes.update({ 
            id: node.id, 
            hidden: !shouldShow
        });
    });
    
    addLogEntry(`Filtered by resource type: ${resourceType}`, 'info');
    
    // If a node is selected, make sure it's still visible
    if (selectedNodeId) {
        const selectedNode = nodes.get(selectedNodeId);
        if (selectedNode && selectedNode.hidden) {
            network.unselectAll();
            selectedNodeId = null;
            showResourceDetails(null);
        }
    }
}

function toggleLabels() {
    const showLabels = document.getElementById('toggle-labels').checked;
    
    // Update edge labels visibility
    edges.forEach(edge => {
        edges.update({
            id: edge.id,
            label: showLabels ? edge.label : undefined,
            font: {
                ...edge.font,
                size: showLabels ? 10 : 0.1 // Set to very small instead of undefined to avoid issues
            }
        });
    });
    
    addLogEntry(`Edge labels ${showLabels ? 'shown' : 'hidden'}`, 'info');
}

function toggleConnections() {
    const showConnections = document.getElementById('toggle-connections').checked;
    
    // Update edge visibility
    edges.forEach(edge => {
        edges.update({
            id: edge.id,
            hidden: !showConnections
        });
    });
    
    addLogEntry(`Connections ${showConnections ? 'shown' : 'hidden'}`, 'info');
}

function searchResources() {
    const searchTerm = document.getElementById('resource-search').value.trim().toLowerCase();
    
    if (!searchTerm) {
        // If search is cleared, reset all nodes to visible
        nodes.forEach(node => {
            nodes.update({ id: node.id, hidden: false });
        });
        return;
    }
    
    // Search through nodes
    const matchingNodeIds = [];
    
    nodes.forEach(node => {
        const matches = (
            (node.label && node.label.toLowerCase().includes(searchTerm)) ||
            (node.title && node.title.toLowerCase().includes(searchTerm)) ||
            (node.type && node.type.toLowerCase().includes(searchTerm)) ||
            (node.provider && node.provider.toLowerCase().includes(searchTerm)) ||
            (node.region && node.region.toLowerCase().includes(searchTerm))
        );
        
        // Update node visibility
        nodes.update({
            id: node.id,
            hidden: !matches,
            color: {
                ...node.color,
                border: matches ? '#ffaa00' : node.color.border
            }
        });
        
        if (matches) {
            matchingNodeIds.push(node.id);
        }
    });
    
    // Highlight connections to matching nodes
    edges.forEach(edge => {
        const isConnectedToMatch = matchingNodeIds.includes(edge.from) || matchingNodeIds.includes(edge.to);
        
        edges.update({
            id: edge.id,
            color: {
                ...edge.color,
                color: isConnectedToMatch ? '#ffaa00' : edge.color.color,
                opacity: isConnectedToMatch ? 1.0 : 0.7
            },
            width: isConnectedToMatch ? 3 : edge.width
        });
    });
    
    if (matchingNodeIds.length > 0) {
        // If we have matches, zoom to fit them
        network.fit({
            nodes: matchingNodeIds,
            animation: {
                duration: 1000,
                easingFunction: 'easeInOutCubic'
            }
        });
        
        addLogEntry(`Found ${matchingNodeIds.length} resources matching "${searchTerm}"`, 'info');
    } else {
        addLogEntry(`No resources found matching "${searchTerm}"`, 'warning');
    }
}

// Tab functionality
function openTab(tabName) {
    // Hide all tab content
    const tabPanes = document.getElementsByClassName('tab-pane');
    for (let i = 0; i < tabPanes.length; i++) {
        tabPanes[i].classList.remove('active');
    }
    
    // Remove active class from all tab buttons
    const tabButtons = document.getElementsByClassName('tab-button');
    for (let i = 0; i < tabButtons.length; i++) {
        tabButtons[i].classList.remove('active');
    }
    
    // Show the selected tab content and mark the button as active
    document.getElementById(tabName).classList.add('active');
    event.currentTarget.classList.add('active');
}
