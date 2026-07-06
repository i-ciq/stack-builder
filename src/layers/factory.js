export function createSolidBlockLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'solid-block',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    height: 2,
    slices: 1,
    sections: 1,
    sectionsY: 1,
    gap: 0,
    sliceGap: 0.15,
    sectionGapX: 0.10,
    sectionGapY: 0.10,
    modifiers: {
      grouping:        { enabled: false, numGroups: 3 },
      connectionLines: { enabled: false, target: 'nodes', style: 'solid', thickness: 1 },
    },
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createWaveLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'wave',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    height: 3,
    cols: 6,
    rows: 6,
    freq: 1.5,
    gap: 0,
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createPinsLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'pins',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    height: 1,
    slabHeight: 1,
    gridSize: 16,
    pinHeight: 4,
    pinHeadSize: 3,
    direction: 'up',
    lengthMode: 'even',
    seed: 1,
    gap: 0,
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createFrameLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'frame',
    visible: true,
    color: '#ffffff',
    strokeWidth: 1,
    strokeVisible: true,
    height: 8,
    gap: 0,
    lineStyle: 'dashed',
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createFlatLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'flat',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    height: 0,
    gap: 0,
    pattern: 'grid',
    patternCols: 6,
    patternRows: 6,
    lineStyle: 'solid',
    dotSize: 0.15,
    showFill: true,
    fillOpacity: 1,
    showEdge: false,
    intersectionDots: false,
    intersectionDotSize: 0.08,
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createContainersLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'containers',
    visible: true,
    color: '#ffffff',
    strokeWidth: 1.5,
    strokeVisible: true,
    height: 3.5,
    gap: 0,
    count: 3,
    axis: 'x',
    lineStyle: 'dashed',
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createHubLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'hub',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    hubFillColor: '#2B2B2B',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    nodeFillVisible: true,
    height: 3,
    gap: 0,
    cols: 3,
    rows: 3,
    nodeSize: 0.65,
    slabHeight: 0.4,
    hubPos: 'center',
    showHub: true,
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createTerrainLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'terrain',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    height: 5,
    gap: 0,
    cols: 14,
    rows: 14,
    amplitude: 0.70,
    style: 'smooth',
    freq: 1.0,
    seed: 1,
    slabHeight: 0.30,
    gridColor: '#ffffff',
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createHubSpokeLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'hubspoke',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    strokeWidth: 1.2,
    fillVisible: true,
    strokeVisible: true,
    nodeFillVisible: true,
    height: 0.5,
    gap: 0,
    spokeCount: 6,
    cubeSize: 0.7,
    spokeRadius: 9,
    showDots: true,
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}

export function createNodesLayer(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: 'New Layer',
    type: 'nodes',
    visible: true,
    color: '#ffffff',
    fillColor: '#2B2B2B',
    nodeFillColor: '#4A4A4A',
    strokeWidth: 1,
    fillVisible: true,
    strokeVisible: true,
    nodeFillVisible: true,
    count: 9,
    nodeSize: 0.75,
    combo: '9 nodes · 3 clusters',
    height: 2,
    gap: 0,
    modifiers: {
      grouping:        { enabled: true, numGroups: 3 },
      connectionLines: { enabled: false, target: 'nodes', style: 'solid', thickness: 1 },
    },
    connections: {
      enabled: false,
      style: 'stem+drop',
      lineStyle: 'solid',
      source: 'auto',
      showIntersectionDot: true,
      showLandingDot: true,
    },
    ...overrides,
  };
}
