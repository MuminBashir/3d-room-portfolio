"use client";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/**
 * Post-processing for the "cosy render" look:
 * soft ambient occlusion in corners and contact areas, a gentle bloom on
 * light-emitting things (screens, lamps, LED strips), filmic tone mapping,
 * clean edges and a light vignette. Only used on high quality.
 */
export default function Effects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.55} distanceFalloff={0.9} intensity={2.4} quality="medium" halfRes color="#1a1022" />
      <Bloom mipmapBlur luminanceThreshold={0.98} luminanceSmoothing={0.2} intensity={0.55} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <SMAA />
      <Vignette offset={0.32} darkness={0.42} />
    </EffectComposer>
  );
}
