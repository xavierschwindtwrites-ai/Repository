/**
 * Sovereign Architect Visualization Module
 *
 * Capital River - A WebGL/Metal-based financial flow visualization
 *
 * @packageDocumentation
 */

export {
  CapitalRiverEngine,
  RegretHeatmap,
  type FlowNode,
  type FlowEdge,
  type Vector3D,
  type NodeType,
  type HealthStatus,
  type CapitalRiverConfig,
  type ProjectionData,
} from './capital_river';

// Re-export common types for convenience
export type { Scene, Camera, Renderer } from 'three';

/**
 * Create a new Capital River visualization
 *
 * @example
 * ```typescript
 * import { createCapitalRiver } from '@sovereign-architect/viz';
 *
 * const container = document.getElementById('viz-container')!;
 * const river = createCapitalRiver({
 *   container,
 *   width: window.innerWidth,
 *   height: window.innerHeight,
 *   enableAR: false,
 *   theme: 'dark',
 *   animationFPS: 60,
 * });
 *
 * // Add nodes
 * river.addNode({
 *   id: 'net-worth',
 *   type: 'personal_net_worth',
 *   label: 'Net Worth',
 *   value: 500000,
 *   position: { x: 0, y: 0, z: 0 },
 *   health: 'surplus',
 * });
 *
 * // Start animation
 * river.start();
 * ```
 */
export function createCapitalRiver(config: import('./capital_river').CapitalRiverConfig) {
  const { CapitalRiverEngine } = require('./capital_river');
  return new CapitalRiverEngine(config);
}

/**
 * Create a regret heatmap visualization
 *
 * @example
 * ```typescript
 * import { createRegretHeatmap } from '@sovereign-architect/viz';
 *
 * const container = document.getElementById('heatmap-container')!;
 * const heatmap = createRegretHeatmap(container, 800, 100);
 *
 * heatmap.render([
 *   { year: 2026, regretScore: 0.1, reason: 'Low risk' },
 *   { year: 2027, regretScore: 0.3, reason: 'Market volatility' },
 *   // ...
 * ]);
 * ```
 */
export function createRegretHeatmap(
  container: HTMLElement,
  width: number,
  height: number
) {
  const { RegretHeatmap } = require('./capital_river');
  return new RegretHeatmap(container, width, height);
}

/**
 * Health status color mapping
 */
export const HEALTH_COLORS = {
  surplus: '#00ff88',
  neutral: '#8888ff',
  leak: '#ffaa00',
  critical: '#ff4444',
} as const;

/**
 * Node type color mapping
 */
export const NODE_COLORS = {
  business_ebitda: '#4488ff',
  personal_net_worth: '#44ff88',
  tax_sink: '#ff8844',
  investment: '#8844ff',
  expense: '#ff4466',
  income: '#44ffaa',
  savings: '#66aaff',
  debt: '#ff6644',
} as const;

/**
 * Version information
 */
export const VERSION = '0.1.0';
