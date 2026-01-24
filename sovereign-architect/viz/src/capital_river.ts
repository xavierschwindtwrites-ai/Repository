/**
 * Capital River Visualization Engine
 *
 * A custom WebGL/Metal-based visualization for financial flow.
 *
 * Design Language: Liquid Glassmorphism
 * - Depth-aware translucent layers
 * - High-fidelity animations (60fps+)
 *
 * Components:
 * - Nodes: Business EBITDA, Personal Net Worth, Tax Sinks
 * - Edges: Dynamic flows (thickness = volume, color = health)
 */

import * as THREE from 'three';

// ============================================================================
// Types
// ============================================================================

export interface FlowNode {
  id: string;
  type: NodeType;
  label: string;
  value: number;
  position: Vector3D;
  health: HealthStatus;
  metadata?: Record<string, unknown>;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  volume: number;
  health: HealthStatus;
  animated: boolean;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export type NodeType =
  | 'business_ebitda'
  | 'personal_net_worth'
  | 'tax_sink'
  | 'investment'
  | 'expense'
  | 'income'
  | 'savings'
  | 'debt';

export type HealthStatus = 'surplus' | 'neutral' | 'leak' | 'critical';

export interface CapitalRiverConfig {
  container: HTMLElement;
  width: number;
  height: number;
  enableAR: boolean;
  theme: 'light' | 'dark';
  animationFPS: number;
}

export interface ProjectionData {
  year: number;
  netWorth: number;
  liquidity: number;
  cashFlow: number;
}

// ============================================================================
// Color Palette
// ============================================================================

const COLORS = {
  surplus: 0x00ff88,      // Green - healthy flow
  neutral: 0x8888ff,      // Blue - neutral
  leak: 0xffaa00,         // Amber - financial leak
  critical: 0xff4444,     // Red - critical issue

  // Glassmorphism
  glass: 0xffffff,
  glassOpacity: 0.1,
  glassBlur: 10,

  // Node types
  business: 0x4488ff,
  personal: 0x44ff88,
  tax: 0xff8844,
  investment: 0x8844ff,
};

// ============================================================================
// Capital River Engine
// ============================================================================

export class CapitalRiverEngine {
  private config: CapitalRiverConfig;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private nodes: Map<string, THREE.Mesh> = new Map();
  private edges: Map<string, THREE.Line> = new Map();
  private animationId: number | null = null;
  private clock: THREE.Clock;

  constructor(config: CapitalRiverConfig) {
    this.config = config;
    this.clock = new THREE.Clock();

    // Initialize Three.js scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0f);

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      75,
      config.width / config.height,
      0.1,
      1000
    );
    this.camera.position.z = 50;

    // Renderer with transparency for glassmorphism
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    this.renderer.setSize(config.width, config.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    config.container.appendChild(this.renderer.domElement);

    // Lighting for depth
    this.setupLighting();

    // Post-processing for glass effect
    this.setupPostProcessing();
  }

  private setupLighting(): void {
    // Ambient light for base illumination
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambient);

    // Directional light for depth
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(10, 10, 10);
    this.scene.add(directional);

    // Point lights for node highlights
    const pointLight1 = new THREE.PointLight(COLORS.surplus, 1, 100);
    pointLight1.position.set(-20, 20, 20);
    this.scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(COLORS.leak, 1, 100);
    pointLight2.position.set(20, -20, 20);
    this.scene.add(pointLight2);
  }

  private setupPostProcessing(): void {
    // In production: Add bloom, blur, and other post-processing effects
    // for the liquid glassmorphism aesthetic
  }

  /**
   * Add a node to the visualization
   */
  addNode(node: FlowNode): void {
    const geometry = this.createNodeGeometry(node.type);
    const material = this.createGlassMaterial(node.health);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(node.position.x, node.position.y, node.position.z);
    mesh.userData = { node };

    // Add glow effect
    const glowMesh = this.createGlowMesh(geometry, node.health);
    mesh.add(glowMesh);

    this.scene.add(mesh);
    this.nodes.set(node.id, mesh);
  }

  /**
   * Add an edge (flow) between nodes
   */
  addEdge(edge: FlowEdge): void {
    const sourceNode = this.nodes.get(edge.source);
    const targetNode = this.nodes.get(edge.target);

    if (!sourceNode || !targetNode) {
      console.warn(`Cannot create edge: missing node(s)`);
      return;
    }

    const points = this.calculateFlowPath(
      sourceNode.position,
      targetNode.position
    );

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: this.getHealthColor(edge.health),
      linewidth: Math.max(1, edge.volume / 1000), // Scale with volume
      transparent: true,
      opacity: 0.8,
    });

    const line = new THREE.Line(geometry, material);
    line.userData = { edge };

    this.scene.add(line);
    this.edges.set(edge.id, line);
  }

  /**
   * Update node value and health
   */
  updateNode(nodeId: string, value: number, health: HealthStatus): void {
    const mesh = this.nodes.get(nodeId);
    if (!mesh) return;

    // Update material color based on health
    const material = mesh.material as THREE.MeshPhysicalMaterial;
    material.color.setHex(this.getHealthColor(health));

    // Scale node based on value
    const scale = Math.max(0.5, Math.min(3, value / 100000));
    mesh.scale.setScalar(scale);

    // Update userData
    mesh.userData.node.value = value;
    mesh.userData.node.health = health;
  }

  /**
   * Animate a flow pulse along an edge
   */
  animateFlow(edgeId: string): void {
    const line = this.edges.get(edgeId);
    if (!line) return;

    // Create particle system for flow animation
    // In production: Use shader-based particle animation
  }

  /**
   * Start the render loop
   */
  start(): void {
    const animate = () => {
      this.animationId = requestAnimationFrame(animate);

      const delta = this.clock.getDelta();

      // Rotate nodes slightly for visual interest
      this.nodes.forEach((mesh) => {
        mesh.rotation.y += delta * 0.1;
      });

      // Animate edge flows
      this.edges.forEach((line) => {
        if (line.userData.edge.animated) {
          // Pulse effect
          const material = line.material as THREE.LineBasicMaterial;
          material.opacity = 0.5 + Math.sin(Date.now() * 0.003) * 0.3;
        }
      });

      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  /**
   * Stop the render loop
   */
  stop(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * Render a 10-year projection walkthrough
   */
  renderProjection(data: ProjectionData[]): void {
    // Create a timeline visualization
    const timelineGroup = new THREE.Group();

    data.forEach((point, index) => {
      const x = (index - data.length / 2) * 8;
      const y = (point.netWorth / 100000) * 5;

      // Create sphere for each year
      const geometry = new THREE.SphereGeometry(0.5, 16, 16);
      const material = new THREE.MeshPhysicalMaterial({
        color: point.cashFlow > 0 ? COLORS.surplus : COLORS.leak,
        metalness: 0.1,
        roughness: 0.2,
        transparent: true,
        opacity: 0.8,
      });

      const sphere = new THREE.Mesh(geometry, material);
      sphere.position.set(x, y, 0);
      sphere.userData = { year: point.year, data: point };

      timelineGroup.add(sphere);

      // Connect points with lines
      if (index > 0) {
        const prevX = ((index - 1) - data.length / 2) * 8;
        const prevY = (data[index - 1].netWorth / 100000) * 5;

        const lineGeometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(prevX, prevY, 0),
          new THREE.Vector3(x, y, 0),
        ]);
        const lineMaterial = new THREE.LineBasicMaterial({
          color: 0x4488ff,
          transparent: true,
          opacity: 0.6,
        });

        const line = new THREE.Line(lineGeometry, lineMaterial);
        timelineGroup.add(line);
      }
    });

    this.scene.add(timelineGroup);
  }

  /**
   * Export scene for AR (USDZ format)
   */
  async exportForAR(): Promise<Blob> {
    // In production: Use three.js USDZExporter
    // const exporter = new USDZExporter();
    // return await exporter.parse(this.scene);
    throw new Error('AR export not implemented in MVP');
  }

  /**
   * Resize handler
   */
  resize(width: number, height: number): void {
    this.config.width = width;
    this.config.height = height;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  /**
   * Cleanup
   */
  dispose(): void {
    this.stop();

    this.nodes.forEach((mesh) => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });

    this.edges.forEach((line) => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    });

    this.renderer.dispose();
    this.config.container.removeChild(this.renderer.domElement);
  }

  // =========================================================================
  // Private Helpers
  // =========================================================================

  private createNodeGeometry(type: NodeType): THREE.BufferGeometry {
    switch (type) {
      case 'business_ebitda':
        return new THREE.OctahedronGeometry(3, 0);
      case 'personal_net_worth':
        return new THREE.IcosahedronGeometry(3, 0);
      case 'tax_sink':
        return new THREE.TetrahedronGeometry(3, 0);
      case 'investment':
        return new THREE.DodecahedronGeometry(2.5, 0);
      default:
        return new THREE.SphereGeometry(2, 32, 32);
    }
  }

  private createGlassMaterial(health: HealthStatus): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color: this.getHealthColor(health),
      metalness: 0.1,
      roughness: 0.1,
      transparent: true,
      opacity: 0.6,
      transmission: 0.5,
      thickness: 0.5,
      envMapIntensity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
  }

  private createGlowMesh(
    geometry: THREE.BufferGeometry,
    health: HealthStatus
  ): THREE.Mesh {
    const glowGeometry = geometry.clone();
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: this.getHealthColor(health),
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide,
    });

    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    glowMesh.scale.setScalar(1.2);

    return glowMesh;
  }

  private getHealthColor(health: HealthStatus): number {
    switch (health) {
      case 'surplus':
        return COLORS.surplus;
      case 'neutral':
        return COLORS.neutral;
      case 'leak':
        return COLORS.leak;
      case 'critical':
        return COLORS.critical;
    }
  }

  private calculateFlowPath(
    start: THREE.Vector3,
    end: THREE.Vector3
  ): THREE.Vector3[] {
    // Create a curved path between nodes
    const midPoint = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5);

    // Add some curve
    midPoint.y += Math.abs(end.x - start.x) * 0.3;

    const curve = new THREE.QuadraticBezierCurve3(start, midPoint, end);
    return curve.getPoints(50);
  }
}

// ============================================================================
// Regret Heatmap Visualization
// ============================================================================

export class RegretHeatmap {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(container: HTMLElement, width: number, height: number) {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d')!;
    container.appendChild(this.canvas);
  }

  render(years: { year: number; regretScore: number; reason: string }[]): void {
    const { width, height } = this.canvas;
    const cellWidth = width / years.length;

    // Clear canvas
    this.ctx.fillStyle = '#0a0a0f';
    this.ctx.fillRect(0, 0, width, height);

    years.forEach((yearData, index) => {
      const x = index * cellWidth;

      // Calculate color based on regret score
      const hue = 120 - (yearData.regretScore * 120); // Green to red
      const saturation = 70 + (yearData.regretScore * 30);
      const lightness = 40 + (yearData.regretScore * 20);

      this.ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
      this.ctx.fillRect(x, 0, cellWidth - 2, height - 30);

      // Year label
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '12px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        yearData.year.toString(),
        x + cellWidth / 2,
        height - 10
      );
    });
  }

  dispose(): void {
    this.container.removeChild(this.canvas);
  }
}
