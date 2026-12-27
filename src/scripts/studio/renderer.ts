import { SIDE, type Formation } from "./formations";
import * as shaders from "./shaders";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
export type Vector = [number, number, number];

/** Everything one frame shows. Lengths are CSS pixels from the top left corner of the window. */
export interface Frame {
  lamp: Vector;
  light: Vector;
  /** How far the page is scrolled, because the plaster moves with it. */
  scroll: number;
  /** Where the person stands. Without it nobody is there. */
  person?: Box;
  /** Distance of the person from the wall. */
  away: number;
  letters: [Box, Box] | undefined;
  /** The two pictures the points are between, the way from one to the other, and where both stand. */
  from: number;
  to: number;
  step: number;
  boxes: [Box, Box];
  turns: [[number, number], [number, number]];
  flow: number;
  /** How pale the points are on their way, 0 to 1. */
  faint: number;
}

export interface Renderer {
  resize(width: number, height: number, density: number): void;
  /** The painted letters, drawn on a canvas as large as they are on the screen. */
  letters(left: HTMLCanvasElement, right: HTMLCanvasElement): void;
  formation(index: number, formation: Formation): void;
  paint(frame: Frame): void;
}

interface Program {
  program: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

const PHOTO = 0, RELIEF = 1, POINTS = 2, LEFT = 3, RIGHT = 4;

/** Resolves to null where the graphics card cannot do it well, so the page keeps its still picture. */
export async function openRenderer(canvas: HTMLCanvasElement, photo: HTMLImageElement, relief: HTMLImageElement, formations: number, onLost: () => void): Promise<Renderer | null> {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
  if (!context || context.getParameter(context.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 3) return null;
  const gl = context;
  canvas.addEventListener("webglcontextlost", onLost, { once: true });

  // ---- programs: all start to compile together, and the page stays responsive meanwhile
  const started = [shaders.wall, shaders.person, shaders.points].map((source) => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, source.vertex], [gl.FRAGMENT_SHADER, source.fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n${text}`);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  });
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (parallel) {
    while (!gl.isContextLost() && !started.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 16));
  }
  if (gl.isContextLost()) return null;
  for (const program of started) {
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) continue;
    if (import.meta.env.DEV) for (const shader of gl.getAttachedShaders(program) ?? []) console.error(gl.getShaderInfoLog(shader) || gl.getProgramInfoLog(program));
    return null;
  }
  const [wall, person, points] = started.map((program): Program => {
    const at: Program["at"] = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i)!;
      at[name] = gl.getUniformLocation(program, name);
    }
    gl.useProgram(program);
    for (const [name, unit] of [["uPhoto", PHOTO], ["uRelief", RELIEF], ["uPoints", POINTS], ["uLeft", LEFT], ["uRight", RIGHT]] as const) if (at[name]) gl.uniform1i(at[name], unit);
    return { program, at };
  });

  // ---- pictures
  const texture = (unit: number, target: number, smallest: number, largest: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, gl.createTexture());
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, smallest);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, largest);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  texture(PHOTO, gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  texture(RELIEF, gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, relief);
  texture(POINTS, gl.TEXTURE_2D_ARRAY, gl.NEAREST, gl.NEAREST);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, SIDE, SIDE, formations * 2);
  for (const unit of [LEFT, RIGHT]) {
    texture(unit, gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
  }

  gl.bindVertexArray(gl.createVertexArray());
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let width = 1, height = 1, density = 1;

  const box4 = (at: WebGLUniformLocation | null, b: Box) => gl.uniform4f(at, b.left, b.top, b.width, b.height);

  return {
    resize(w, h, d) {
      width = w;
      height = h;
      density = d;
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    letters(left, right) {
      for (const [unit, picture] of [[LEFT, left], [RIGHT, right]] as const) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, picture);
      }
    },
    formation(index, { place, extra }) {
      gl.activeTexture(gl.TEXTURE0 + POINTS);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, index * 2, SIDE, SIDE, 1, gl.RGBA, gl.FLOAT, place);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, index * 2 + 1, SIDE, SIDE, 1, gl.RGBA, gl.FLOAT, extra);
    },
    paint(f) {
      const { lamp, light, person: stand, step } = f;
      const coming = f.to === 0, leaving = f.from === 0;
      // the lamp as the person sees it
      const at = stand ?? f.boxes[leaving ? 0 : 1];
      const spot: Vector = [(lamp[0] - at.left) / at.height, (lamp[1] - at.top) / at.height, lamp[2] / at.height];
      const shown = !stand ? 0 : coming ? Math.max(0, (step - 0.55) / 0.45) : leaving ? Math.max(0, 1 - step / 0.6) : 0;

      gl.disable(gl.BLEND);
      gl.useProgram(wall.program);
      gl.uniform3fv(wall.at.uLamp, lamp);
      gl.uniform3fv(wall.at.uLight, light);
      gl.uniform1f(wall.at.uDensity, density);
      gl.uniform1f(wall.at.uHeight, canvas.height);
      gl.uniform1f(wall.at.uScroll, f.scroll);
      gl.uniform1f(wall.at.uAway, f.away);
      gl.uniform1f(wall.at.uBody, shown);
      const nowhere = { left: -9, top: -9, width: 1, height: 1 };
      box4(wall.at.uPerson, stand ?? nowhere);
      box4(wall.at.uBoxLeft, f.letters?.[0] ?? nowhere);
      box4(wall.at.uBoxRight, f.letters?.[1] ?? nowhere);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      const moving = step > 0 && !(coming && step >= 1);
      const drawPoints = (shadow: boolean) => {
        gl.uniform1i(points.at.uShadow, shadow ? 1 : 0);
        gl.drawArrays(gl.POINTS, 0, SIDE * SIDE);
      };
      const some = moving || !leaving;
      if (some) {
        gl.useProgram(points.program);
        gl.uniform3fv(points.at.uSpot, spot);
        gl.uniform3fv(points.at.uLight, light);
        gl.uniform3fv(points.at.uLamp, lamp);
        gl.uniform1i(points.at.uFrom, f.from);
        gl.uniform1i(points.at.uTo, f.to);
        gl.uniform1f(points.at.uStep, step);
        gl.uniform1f(points.at.uDensity, density);
        gl.uniform1f(points.at.uFlow, f.flow);
        gl.uniform1f(points.at.uAway, f.away);
        gl.uniform1f(points.at.uFaint, f.faint);
        gl.uniform2f(points.at.uView, width, height);
        gl.uniform3f(points.at.uBoxFrom, f.boxes[0].left, f.boxes[0].top, f.boxes[0].width);
        gl.uniform3f(points.at.uBoxTo, f.boxes[1].left, f.boxes[1].top, f.boxes[1].width);
        gl.uniform4f(points.at.uTurn, ...f.turns[0], ...f.turns[1]);
        drawPoints(true);
      }
      if (stand && (leaving ? step < 0.6 : coming && step > shaders.FLIGHT)) {
        gl.useProgram(person.program);
        box4(person.at.uPerson, stand);
        gl.uniform2f(person.at.uView, width, height);
        gl.uniform3fv(person.at.uSpot, spot);
        gl.uniform3fv(person.at.uLight, light);
        gl.uniform1f(person.at.uStep, step);
        gl.uniform1i(person.at.uComing, coming ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (some) {
        gl.useProgram(points.program);
        drawPoints(false);
      }
    },
  };
}
