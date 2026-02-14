"use client";

import React, { useRef, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { MiroCortexNavbar } from "./mirocortex-navbar";
import { MobileNav } from "@/components/mobile-nav";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

// --- Shader & Canvas Components (Shared) ---
// (Kept identical to previous efficient implementation)

type Uniforms = {
    [key: string]: {
        value: number[] | number[][] | number;
        type: string;
    };
};

const ShaderMaterial = ({
    source,
    uniforms,
}: {
    source: string;
    uniforms: Uniforms;
}) => {
    const { size } = useThree();
    const ref = useRef<THREE.Mesh>(null);

    useFrame(({ clock }) => {
        if (!ref.current) return;
        const material: any = ref.current.material;
        material.uniforms.u_time.value = clock.getElapsedTime();
    });

    const getUniforms = () => {
        const preparedUniforms: any = {};
        for (const uniformName in uniforms) {
            const uniform: any = uniforms[uniformName];
            switch (uniform.type) {
                case "uniform1f": preparedUniforms[uniformName] = { value: uniform.value, type: "1f" }; break;
                case "uniform1i": preparedUniforms[uniformName] = { value: uniform.value, type: "1i" }; break;
                case "uniform3fv": preparedUniforms[uniformName] = { value: uniform.value.map((v: number[]) => new THREE.Vector3().fromArray(v)), type: "3fv" }; break;
                case "uniform1fv": preparedUniforms[uniformName] = { value: uniform.value, type: "1fv" }; break;
            }
        }
        preparedUniforms["u_time"] = { value: 0, type: "1f" };
        preparedUniforms["u_resolution"] = { value: new THREE.Vector2(size.width * 2, size.height * 2) };
        return preparedUniforms;
    };

    const material = useMemo(() => {
        return new THREE.ShaderMaterial({
            vertexShader: `
      precision mediump float;
      in vec2 coordinates;
      uniform vec2 u_resolution;
      out vec2 fragCoord;
      void main(){
        float x = position.x;
        float y = position.y;
        gl_Position = vec4(x, y, 0.0, 1.0);
        fragCoord = (position.xy + vec2(1.0)) * 0.5 * u_resolution;
        fragCoord.y = u_resolution.y - fragCoord.y;
      }
      `,
            fragmentShader: source,
            uniforms: getUniforms(),
            glslVersion: THREE.GLSL3,
            blending: THREE.CustomBlending,
            blendSrc: THREE.SrcAlphaFactor,
            blendDst: THREE.OneFactor,
            depthWrite: false, // PERFORMANCE: Disable depth write for background
            depthTest: false,
        });
    }, [size.width, size.height, source]);

    return (
        <mesh ref={ref as any}>
            <planeGeometry args={[2, 2]} />
            <primitive object={material} attach="material" />
        </mesh>
    );
};

// ... (CanvasRevealEffect component kept compact) ...
export const CanvasRevealEffect = ({
    animationSpeed = 10,
    opacities = [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1],
    colors = [[0, 255, 255]],
    dotSize = 3,
    showGradient = true,
    containerClassName,
}: {
    animationSpeed?: number;
    opacities?: number[];
    colors?: number[][];
    dotSize?: number;
    showGradient?: boolean;
    containerClassName?: string;
}) => {
    const uniforms = useMemo(() => {
        let colorsArray = [colors[0], colors[0], colors[0], colors[0], colors[0], colors[0]];
        if (colors.length === 2) colorsArray = [colors[0], colors[0], colors[0], colors[1], colors[1], colors[1]];

        return {
            u_colors: { value: colorsArray.map(c => [c[0] / 255, c[1] / 255, c[2] / 255]), type: "uniform3fv" },
            u_opacities: { value: opacities, type: "uniform1fv" },
            u_total_size: { value: 20, type: "uniform1f" },
            u_dot_size: { value: dotSize, type: "uniform1f" },
            u_reverse: { value: 0, type: "uniform1i" }
        };
    }, [colors, opacities, dotSize]);

    const shaderSource = `
        precision mediump float;
        in vec2 fragCoord;
        uniform float u_time;
        uniform float u_opacities[10];
        uniform vec3 u_colors[6];
        uniform float u_total_size;
        uniform float u_dot_size;
        uniform vec2 u_resolution;
        out vec4 fragColor;
        float random(vec2 xy) { return fract(tan(distance(xy * 1.618, xy) * 0.5) * xy.x); }
        void main() {
            vec2 st = fragCoord.xy;
            float opacity = step(0.0, st.x) * step(0.0, st.y);
            vec2 st2 = vec2(int(st.x / u_total_size), int(st.y / u_total_size));
            float rand = random(st2 * floor((u_time / 5.0) + random(st2) + 5.0));
            opacity *= u_opacities[int(rand * 10.0)];
            opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
            opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));
            vec3 color = u_colors[int(random(st2) * 6.0)];
            fragColor = vec4(color, opacity);
            fragColor.rgb *= fragColor.a; 
        }`;

    return (
        <div className={cn("h-full relative w-full pointer-events-none", containerClassName)}>
            <Canvas className="absolute inset-0 h-full w-full">
                <ShaderMaterial source={shaderSource} uniforms={uniforms} />
            </Canvas>
            {showGradient && <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />}
        </div>
    );
};


export function MiroCortexLayout({ children, className }: { children: React.ReactNode; className?: string }) {
    const containerRef = useRef<HTMLDivElement>(null);

    // Default Page Transition
    useGSAP(() => {
        gsap.fromTo(
            containerRef.current,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }
        );
    }, { scope: containerRef });

    return (
        <div className={cn("relative min-h-screen bg-black text-white overflow-x-hidden selection:bg-white/20 font-sans", className)}>

            {/* Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <CanvasRevealEffect
                    animationSpeed={2}
                    colors={[[255, 255, 255]]}
                    dotSize={4}
                    opacities={[0.02, 0.02, 0.05, 0.05, 0.05, 0.1, 0.1, 0.2, 0.2, 0.3]} // Softer for readability
                />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_black_100%)] opacity-80" />
            </div>

            {/* Floating Nav - hidden on mobile */}
            <div className="hidden md:block">
                <MiroCortexNavbar />
            </div>

            {/* Main Content - responsive padding */}
            <main ref={containerRef} className="relative z-10 pt-20 md:pt-32 pb-24 md:pb-20 px-4 md:px-6 max-w-7xl mx-auto flex flex-col min-h-screen">
                {children}
            </main>

            {/* Mobile Bottom Navigation */}
            <MobileNav />
        </div>
    );
}
