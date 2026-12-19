/**
 * Montagens de Paper Shaders (versão vanilla) usadas no site.
 * Cada função cria o shader dentro de um elemento e devolve o ShaderMount.
 */
import {
  ShaderMount,
  grainGradientFragmentShader,
  GrainGradientShapes,
  ditheringFragmentShader,
  DitheringShapes,
  DitheringTypes,
  meshGradientFragmentShader,
  halftoneDotsFragmentShader,
  HalftoneDotsTypes,
  getShaderColorFromString as col,
  getShaderNoiseTexture,
  defaultObjectSizing,
  defaultPatternSizing,
  ShaderFitOptions,
} from '@paper-design/shaders';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** a textura de ruído do Paper precisa estar carregada antes de montar */
let noiseReady: Promise<HTMLImageElement | undefined> | null = null;
function noise() {
  if (!noiseReady) {
    const img = getShaderNoiseTexture();
    noiseReady = !img || img.complete ? Promise.resolve(img) : img.decode().then(() => img, () => img);
  }
  return noiseReady;
}

/** monta o shader assim que der e guarda os uniforms pedidos antes disso */
export class LazyShader {
  mount: ShaderMount | null = null;
  private pending: Record<string, unknown> = {};
  constructor(make: () => Promise<ShaderMount>) {
    make().then((m) => {
      this.mount = m;
      if (Object.keys(this.pending).length) m.setUniforms(this.pending as never);
    });
  }
  setUniforms(u: Record<string, unknown>) {
    if (this.mount) this.mount.setUniforms(u as never);
    else Object.assign(this.pending, u);
  }
  setSpeed(v: number) {
    this.mount?.setSpeed(v);
  }
}

type Sizing = typeof defaultObjectSizing;
const sizing = (s: Sizing, over: Partial<Sizing> = {}) => {
  const z = { ...s, ...over };
  return {
    u_fit: ShaderFitOptions[z.fit],
    u_scale: z.scale,
    u_rotation: z.rotation,
    u_originX: z.originX,
    u_originY: z.originY,
    u_offsetX: z.offsetX,
    u_offsetY: z.offsetY,
    u_worldWidth: z.worldWidth,
    u_worldHeight: z.worldHeight,
  };
};

/** gradiente com grão (fundo do hero) */
export function grainGradient(
  el: HTMLElement,
  o: { back?: string; colors?: string[]; shape?: keyof typeof GrainGradientShapes; softness?: number; intensity?: number; noise?: number; speed?: number; scale?: number } = {},
) {
  const colors = (o.colors ?? ['#0E0E0F', '#232325', '#FF4A1C']).map(col);
  return new LazyShader(async () => {
    const tex = await noise();
    return new ShaderMount(
      el,
      grainGradientFragmentShader,
      {
        u_colorBack: col(o.back ?? '#0E0E0F'),
        u_colors: colors,
        u_colorsCount: colors.length,
        u_softness: o.softness ?? 0.7,
        u_intensity: o.intensity ?? 0.35,
        u_noise: o.noise ?? 0.4,
        u_shape: GrainGradientShapes[o.shape ?? 'blob'],
        ...(tex ? { u_noiseTexture: tex } : {}),
        ...sizing(defaultObjectSizing, { scale: o.scale ?? 1 }),
      },
      undefined,
      reduce ? 0 : (o.speed ?? 0.5),
    );
  });
}

/** pontilhado (dithering) em 2 cores */
export function dithering(
  el: HTMLElement,
  o: { back?: string; front?: string; shape?: keyof typeof DitheringShapes; type?: keyof typeof DitheringTypes; px?: number; speed?: number; scale?: number } = {},
) {
  return new ShaderMount(
    el,
    ditheringFragmentShader,
    {
      u_colorBack: col(o.back ?? '#0E0E0F'),
      u_colorFront: col(o.front ?? '#FF4A1C'),
      u_shape: DitheringShapes[o.shape ?? 'warp'],
      u_type: DitheringTypes[o.type ?? '4x4'],
      u_pxSize: o.px ?? 3,
      ...sizing(defaultPatternSizing, { scale: o.scale ?? 1 }),
    },
    undefined,
    reduce ? 0 : (o.speed ?? 0.4),
  );
}

/** gradiente de malha suave */
export function meshGradient(el: HTMLElement, o: { colors?: string[]; distortion?: number; swirl?: number; speed?: number } = {}) {
  const colors = (o.colors ?? ['#0E0E0F', '#FF4A1C', '#232325', '#0E0E0F']).map(col);
  return new ShaderMount(
    el,
    meshGradientFragmentShader,
    {
      u_colors: colors,
      u_colorsCount: colors.length,
      u_distortion: o.distortion ?? 0.8,
      u_swirl: o.swirl ?? 0.2,
      u_grainMixer: 0,
      u_grainOverlay: 0.15,
      ...sizing(defaultObjectSizing),
    },
    undefined,
    reduce ? 0 : (o.speed ?? 0.3),
  );
}

/** foto em meio-tom (furos de metal perfurado); `size` grande = furos grandes, pequeno = quase a foto */
export function halftone(
  el: HTMLElement,
  img: HTMLImageElement,
  o: { back?: string; front?: string; size?: number; radius?: number; contrast?: number; type?: keyof typeof HalftoneDotsTypes; original?: boolean } = {},
) {
  return new ShaderMount(
    el,
    halftoneDotsFragmentShader,
    {
      u_image: img,
      u_colorBack: col(o.back ?? '#0E0E0F'),
      u_colorFront: col(o.front ?? '#F2F0EB'),
      u_size: o.size ?? 0.5,
      u_grid: 1, // hexagonal, como a chapa da loja
      u_radius: o.radius ?? 1.25,
      u_contrast: o.contrast ?? 0.4,
      u_originalColors: o.original ?? true,
      u_inverted: false,
      u_grainMixer: 0,
      u_grainOverlay: 0,
      u_grainSize: 0.5,
      u_type: HalftoneDotsTypes[o.type ?? 'classic'],
      ...sizing(defaultObjectSizing, { fit: 'cover' }),
    },
    undefined,
    0,
  );
}

export { col as shaderColor };
