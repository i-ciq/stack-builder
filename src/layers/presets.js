import { createSolidBlockLayer, createNodesLayer, createWaveLayer, createPinsLayer, createFrameLayer, createFlatLayer, createHubLayer, createContainersLayer, createTerrainLayer, createHubSpokeLayer } from './factory.js';

export const PRESETS = [
  {
    name: 'Slab',
    description: 'Single flat layer',
    layer: () => createSolidBlockLayer({ height: 2, slices: 1, sections: 1, sectionsY: 1 }),
  },
  {
    name: 'Stacked',
    description: 'Three horizontal tiers',
    layer: () => createSolidBlockLayer({ height: 3, slices: 3, sections: 1, sectionsY: 1 }),
  },
  {
    name: 'Grid',
    description: 'Four equal cells',
    layer: () => createSolidBlockLayer({ height: 2, slices: 1, sections: 2, sectionsY: 2 }),
  },
  {
    name: 'Nodes',
    description: 'Uniform node grid',
    layer: () => createNodesLayer({
      count: 9,
      combo: '9 nodes · 1 cluster',
      fillColor: '#4A4A4A',
      nodeFillColor: '#4A4A4A',
      height: 2,
      modifiers: {
        grouping:        { enabled: false, numGroups: 1 },
        connectionLines: { enabled: false, target: 'nodes', style: 'solid', thickness: 1 },
      },
    }),
  },
  {
    name: 'Wave',
    description: 'Terrain of varying-height bars',
    layer: () => createWaveLayer({ cols: 6, rows: 6, freq: 1.5 }),
  },
  {
    name: 'Pins',
    description: 'Grid of vertical pins on a slab',
    layer: () => createPinsLayer(),
  },
  {
    name: 'Clusters',
    description: 'Nodes in containers',
    layer: () => createNodesLayer({
      count: 9,
      combo: '9 nodes · 3 clusters',
      height: 2,
      fillColor: '#2B2B2B',
      modifiers: {
        grouping:        { enabled: true,  numGroups: 3 },
        connectionLines: { enabled: false, target: 'nodes', style: 'solid', thickness: 1 },
      },
    }),
  },
  {
    name: 'Frame',
    description: 'Wireframe cage for control planes',
    layer: () => createFrameLayer(),
  },
  {
    name: 'Flat',
    description: 'Flat surface with pattern overlay',
    layer: () => createFlatLayer(),
  },
  {
    name: 'Hub',
    description: 'Node grid with elevated central hub cube',
    layer: () => createHubLayer(),
  },
  {
    name: 'Containers',
    description: 'Independent wireframe boxes on the footprint',
    layer: () => createContainersLayer(),
  },
  {
    name: 'Terrain',
    description: 'Mountain range heightmap on a slab',
    layer: () => createTerrainLayer(),
  },
  {
    name: 'Fuzzball',
    description: 'Hub-and-spoke workflow orchestration',
    layer: () => createHubSpokeLayer(),
  },
];
