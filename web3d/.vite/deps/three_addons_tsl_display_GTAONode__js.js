import "./chunk-X64NBFKY.js";
import {
  DataTexture,
  Fn,
  If,
  Loop,
  Node,
  NodeMaterial,
  NodeUpdateType,
  PI,
  QuadMesh,
  RedFormat,
  RenderTarget,
  RendererUtils,
  RepeatWrapping,
  Vector2,
  Vector3,
  abs,
  acos,
  clamp,
  context,
  cos,
  cross,
  dot,
  float,
  getNormalFromDepth,
  getScreenPositionFromClip,
  getViewPosition,
  int,
  interleavedGradientNoise,
  isBackgroundDepth,
  mat3,
  max,
  min,
  mix,
  nodeObject,
  normalize,
  passTexture,
  pow,
  projectionDepth,
  rand,
  reference,
  screenCoordinate,
  sin,
  texture,
  textureSize,
  uniform,
  uv$1,
  vec2,
  vec3,
  vec4
} from "./chunk-PQ4VHFVM.js";

// node_modules/three/examples/jsm/tsl/display/GTAONode.js
var _quadMesh = new QuadMesh();
var _size = new Vector2();
var _temporalRotations = [60, 300, 180, 240, 120, 0];
var _spatialOffsets = [0, 0.5, 0.25, 0.75];
var _rendererState;
var GTAONode = class extends Node {
  static get type() {
    return "GTAONode";
  }
  /**
   * Constructs a new GTAO node.
   *
   * @param {Node<float>} depthNode - A node that represents the scene's depth.
   * @param {?Node<vec3>} normalNode - A node that represents the scene's normals.
   * @param {Camera} camera - The camera the scene is rendered with.
   */
  constructor(depthNode, normalNode, camera) {
    super("float");
    this.depthNode = depthNode;
    this.normalNode = normalNode;
    this.resolutionScale = 1;
    this.updateBeforeType = NodeUpdateType.FRAME;
    this._aoRenderTarget = new RenderTarget(1, 1, { depthBuffer: false, format: RedFormat });
    this._aoRenderTarget.texture.name = "GTAONode.AO";
    this.radius = uniform(0.25);
    this.thickness = uniform(1);
    this.distanceExponent = uniform(1);
    this.distanceFallOff = uniform(1);
    this.scale = uniform(1);
    this.samples = uniform(16);
    this.useTemporalFiltering = false;
    this._resolution = uniform(new Vector2());
    this._noiseTexture = generateMagicSquareNoise();
    this._noiseNode = texture(this._noiseTexture);
    this._cameraProjectionMatrix = uniform(camera.projectionMatrix);
    this._cameraProjectionMatrixInverse = uniform(camera.projectionMatrixInverse);
    this._cameraNear = reference("near", "float", camera);
    this._cameraFar = reference("far", "float", camera);
    this._camera = camera;
    this._temporalDirection = uniform(0);
    this._temporalOffset = uniform(0);
    this._resolutionScale = uniform(0);
    this._ao = null;
    this._currentSamples = -1;
    this._sharedContext = null;
    this._material = new NodeMaterial();
    this._material.name = "GTAO";
    this._textureNode = passTexture(this, this._aoRenderTarget.texture);
  }
  /**
   * Returns the result of the effect as a texture node.
   *
   * @return {PassTextureNode} A texture node that represents the result of the effect.
   */
  getTextureNode() {
    return this._textureNode;
  }
  /**
   * Sets the size of the effect.
   *
   * @param {number} width - The width of the effect.
   * @param {number} height - The height of the effect.
   */
  setSize(width, height) {
    width = Math.round(this.resolutionScale * width);
    height = Math.round(this.resolutionScale * height);
    this._resolutionScale.value = this.resolutionScale;
    this._resolution.value.set(width, height);
    this._aoRenderTarget.setSize(width, height);
  }
  /**
   * This method is used to render the effect once per frame.
   *
   * @param {NodeFrame} frame - The current node frame.
   */
  updateBefore(frame) {
    const { renderer } = frame;
    _rendererState = RendererUtils.resetRendererState(renderer, _rendererState);
    if (this.useTemporalFiltering === true) {
      const frameId = frame.frameId;
      this._temporalDirection.value = _temporalRotations[frameId % 6] / 360;
      this._temporalOffset.value = _spatialOffsets[frameId % 4];
    } else {
      this._temporalDirection.value = 0;
      this._temporalOffset.value = 1;
    }
    if (this.samples.value !== this._currentSamples) {
      this._currentSamples = this.samples.value;
      this._material.contextNode = context(this._sharedContext);
      this._material.fragmentNode = this._ao();
      this._material.needsUpdate = true;
    }
    const size = renderer.getDrawingBufferSize(_size);
    this.setSize(size.width, size.height);
    _quadMesh.material = this._material;
    _quadMesh.name = "AO";
    renderer.setClearColor(16777215, 1);
    renderer.setRenderTarget(this._aoRenderTarget);
    _quadMesh.render(renderer);
    RendererUtils.restoreRendererState(renderer, _rendererState);
  }
  /**
   * This method is used to setup the effect's TSL code.
   *
   * @param {NodeBuilder} builder - The current node builder.
   * @return {PassTextureNode}
   */
  setup(builder) {
    const uvNode = uv$1();
    const sampleDepth = (uv) => projectionDepth(this.depthNode.sample(uv).r, this._cameraNear, this._cameraFar);
    const sampleCenterDepth = (uv) => {
      const g = this.depthNode.gather().sample(uv);
      const depth = builder.renderer.reversedDepthBuffer === true ? max(max(g.x, g.y), max(g.z, g.w)) : min(min(g.x, g.y), min(g.z, g.w));
      return projectionDepth(depth, this._cameraNear, this._cameraFar);
    };
    const sampleNoise = (uv) => this._noiseNode.sample(uv);
    const sampleNormal = (uv) => this.normalNode !== null ? this.normalNode.sample(uv).rgb.normalize() : getNormalFromDepth(uv, this.depthNode.value, this._cameraProjectionMatrixInverse);
    const isValidSample = Fn(([uv, centerTexel, size]) => {
      const texel = uv.mul(size).floor().toConst();
      return uv.x.greaterThan(0).and(uv.x.lessThan(1)).and(uv.y.greaterThan(0)).and(uv.y.lessThan(1)).and(texel.x.notEqual(centerTexel.x).or(texel.y.notEqual(centerTexel.y)));
    }, { uv: "vec2", centerTexel: "vec2", size: "vec2", return: "bool" });
    this._ao = Fn(() => {
      const depth = this._resolutionScale.lessThan(1).select(sampleCenterDepth(uvNode), sampleDepth(uvNode)).toConst();
      isBackgroundDepth(depth).discard();
      const depthSize = vec2(textureSize(this.depthNode, 0)).toConst();
      const centerTexel = uvNode.mul(depthSize).floor().toConst();
      const viewPosition = getViewPosition(uvNode, depth, this._cameraProjectionMatrixInverse).toConst();
      const viewNormal = sampleNormal(uvNode).toConst();
      const radius = this.radius;
      const invRadius = radius.reciprocal().toConst();
      const viewDir = this._camera.isPerspectiveCamera === true ? normalize(viewPosition.xyz.negate()).toConst() : vec3(0, 0, 1).toConst();
      const clipPosition = this._cameraProjectionMatrix.mul(vec4(viewPosition, 1)).toConst();
      const noiseResolution = textureSize(this._noiseNode, 0);
      let noiseUv = vec2(uvNode.x, uvNode.y.oneMinus());
      noiseUv = noiseUv.mul(this._resolution.div(noiseResolution));
      const noiseTexel = sampleNoise(noiseUv);
      const randomVec = noiseTexel.xyz.mul(2).sub(1);
      const tangent = vec3(randomVec.xy, 0).normalize();
      const bitangent = vec3(tangent.y.mul(-1), tangent.x, 0);
      const kernelMatrix = mat3(tangent, bitangent, vec3(0, 0, 1));
      const SAMPLES = this.samples.value;
      const DIRECTIONS = SAMPLES < 30 ? 3 : 5;
      const STEPS = Math.ceil(SAMPLES / DIRECTIONS);
      const invSteps = 1 / STEPS;
      const ao2 = float(0).toVar();
      const noiseJitterIdx = this._temporalDirection.mul(0.02);
      const stepJitter = interleavedGradientNoise(screenCoordinate.add(this._temporalOffset)).add(rand(uvNode.add(noiseJitterIdx).mul(2).sub(1)));
      Loop({ start: int(0), end: int(DIRECTIONS), type: "int", condition: "<" }, ({ i }) => {
        const angle = float(i).div(DIRECTIONS).mul(PI).add(this._temporalDirection).toConst();
        const sampleDir = kernelMatrix.mul(vec3(cos(angle), sin(angle), 0)).toConst();
        const clipDirRadius = this._cameraProjectionMatrix.mul(vec4(sampleDir, 0)).mul(radius).toConst();
        const sliceBitangent = normalize(cross(sampleDir, viewDir)).toConst();
        const sliceTangent = cross(sliceBitangent, viewDir).toConst();
        const projNRaw = viewNormal.sub(sliceBitangent.mul(dot(viewNormal, sliceBitangent))).toConst();
        const projNLen = projNRaw.length().toConst();
        const projN = projNRaw.div(max(projNLen, float(1e-4))).toConst();
        const nSin = dot(projN, sliceTangent).toConst();
        const nCos = clamp(dot(projN, viewDir), 0, 1).toConst();
        const signNSin = nSin.greaterThanEqual(0).select(float(1), float(-1));
        const angleN = signNSin.mul(acos(nCos)).toConst();
        const tangentToNormalInSlice = cross(projN, sliceBitangent).toConst();
        const cosHorizon = dot(viewDir, tangentToNormalInSlice).toConst();
        const cosHorizons = vec2(cosHorizon, cosHorizon.negate()).toVar();
        Loop({ end: int(STEPS), type: "int", name: "j", condition: "<" }, ({ j }) => {
          const t = float(j).add(1).add(stepJitter).mul(invSteps).toConst();
          const sampleDist = t.mul(t);
          const clipOffset = clipDirRadius.mul(sampleDist).toConst();
          const sampleScreenPositionX = getScreenPositionFromClip(clipPosition.add(clipOffset)).toConst();
          const sampleDepthX = sampleDepth(sampleScreenPositionX).toConst();
          const sampleSceneViewPositionX = getViewPosition(sampleScreenPositionX, sampleDepthX, this._cameraProjectionMatrixInverse).toConst();
          const viewDeltaX = sampleSceneViewPositionX.sub(viewPosition).toConst();
          const lenX = viewDeltaX.length().toConst();
          const sHX = dot(viewDir, viewDeltaX).div(max(lenX, float(1e-4)));
          const distFacX = min(lenX.mul(invRadius), 1);
          const distFacSqX = distFacX.mul(distFacX);
          If(isValidSample(sampleScreenPositionX, centerTexel, depthSize).and(abs(viewDeltaX.z).lessThan(this.thickness)), () => {
            cosHorizons.x.assign(mix(max(cosHorizons.x, sHX), cosHorizons.x, distFacSqX));
          });
          const sampleScreenPositionY = getScreenPositionFromClip(clipPosition.sub(clipOffset)).toConst();
          const sampleDepthY = sampleDepth(sampleScreenPositionY).toConst();
          const sampleSceneViewPositionY = getViewPosition(sampleScreenPositionY, sampleDepthY, this._cameraProjectionMatrixInverse).toConst();
          const viewDeltaY = sampleSceneViewPositionY.sub(viewPosition).toConst();
          const lenY = viewDeltaY.length().toConst();
          const sHY = dot(viewDir, viewDeltaY).div(max(lenY, float(1e-4)));
          const distFacY = min(lenY.mul(invRadius), 1);
          const distFacSqY = distFacY.mul(distFacY);
          If(isValidSample(sampleScreenPositionY, centerTexel, depthSize).and(abs(viewDeltaY.z).lessThan(this.thickness)), () => {
            cosHorizons.y.assign(mix(max(cosHorizons.y, sHY), cosHorizons.y, distFacSqY));
          });
        });
        const hPos = acos(cosHorizons.y).toConst();
        const hNeg = acos(cosHorizons.x).negate().toConst();
        const termPos = cos(hPos.mul(2).sub(angleN)).negate().add(nCos).add(hPos.mul(2).mul(nSin));
        const termNeg = cos(hNeg.mul(2).sub(angleN)).negate().add(nCos).add(hNeg.mul(2).mul(nSin));
        const a = termPos.add(termNeg).mul(0.25);
        ao2.addAssign(projNLen.mul(a));
      });
      ao2.assign(clamp(ao2.div(DIRECTIONS), 0, 1));
      ao2.assign(pow(ao2, this.scale));
      return ao2;
    });
    this._sharedContext = builder.getSharedContext();
    this._currentSamples = this.samples.value;
    this._material.contextNode = context(builder.getSharedContext());
    this._material.fragmentNode = this._ao();
    this._material.needsUpdate = true;
    return this._textureNode;
  }
  /**
   * Frees internal resources. This method should be called
   * when the effect is no longer required.
   */
  dispose() {
    super.dispose();
    this._aoRenderTarget.dispose();
    this._noiseTexture.dispose();
    this._material.dispose();
  }
};
var GTAONode_default = GTAONode;
function generateMagicSquareNoise(size = 5) {
  const noiseSize = Math.floor(size) % 2 === 0 ? Math.floor(size) + 1 : Math.floor(size);
  const magicSquare = generateMagicSquare(noiseSize);
  const noiseSquareSize = magicSquare.length;
  const data = new Uint8Array(noiseSquareSize * 4);
  for (let inx = 0; inx < noiseSquareSize; ++inx) {
    const iAng = magicSquare[inx];
    const angle = 2 * Math.PI * iAng / noiseSquareSize;
    const randomVec = new Vector3(
      Math.cos(angle),
      Math.sin(angle),
      0
    ).normalize();
    data[inx * 4] = (randomVec.x * 0.5 + 0.5) * 255;
    data[inx * 4 + 1] = (randomVec.y * 0.5 + 0.5) * 255;
    data[inx * 4 + 2] = 127;
    data[inx * 4 + 3] = 255;
  }
  const noiseTexture = new DataTexture(data, noiseSize, noiseSize);
  noiseTexture.wrapS = RepeatWrapping;
  noiseTexture.wrapT = RepeatWrapping;
  noiseTexture.needsUpdate = true;
  return noiseTexture;
}
function generateMagicSquare(size) {
  const noiseSize = Math.floor(size) % 2 === 0 ? Math.floor(size) + 1 : Math.floor(size);
  const noiseSquareSize = noiseSize * noiseSize;
  const magicSquare = Array(noiseSquareSize).fill(0);
  let i = Math.floor(noiseSize / 2);
  let j = noiseSize - 1;
  for (let num = 1; num <= noiseSquareSize; ) {
    if (i === -1 && j === noiseSize) {
      j = noiseSize - 2;
      i = 0;
    } else {
      if (j === noiseSize) {
        j = 0;
      }
      if (i < 0) {
        i = noiseSize - 1;
      }
    }
    if (magicSquare[i * noiseSize + j] !== 0) {
      j -= 2;
      i++;
      continue;
    } else {
      magicSquare[i * noiseSize + j] = num++;
    }
    j++;
    i--;
  }
  return magicSquare;
}
var ao = (depthNode, normalNode, camera) => new GTAONode(nodeObject(depthNode), nodeObject(normalNode), camera);
export {
  ao,
  GTAONode_default as default
};
//# sourceMappingURL=three_addons_tsl_display_GTAONode__js.js.map
