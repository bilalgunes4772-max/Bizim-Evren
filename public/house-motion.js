// Pure movement/camera helpers: no renderer or shared-state dependency.
export function advanceGait(previous, distance, dt) {
  const elapsed = Math.max(0, Math.min(.065, dt));
  const travelled = Number.isFinite(distance) ? Math.max(0, distance) : 0;
  const measured = elapsed > 0 ? Math.min(3.2, travelled / elapsed) : 0;
  const speed = previous.speed + (measured - previous.speed) * (1 - Math.exp(-12 * elapsed));
  return {speed, phase: (previous.phase + travelled * 5.4) % (2 * Math.PI)};
}
export function walkCameraFrame(aspect, zoom) {
  const a = Math.max(.35, Number.isFinite(aspect) ? aspect : 1);
  const z = Math.max(.7, Math.min(2.8, zoom));
  return {distance: Math.max(3.4, Math.min(9, 5.7 * Math.max(1, .85 / a) / Math.sqrt(z))),
    height: Math.max(1.8, Math.min(4.2, 2.85 / Math.sqrt(z))), fov: 54};
}

export function closeCameraFrame(aspect,zoom){
 const a=Math.max(.4,aspect),z=Math.max(.7,Math.min(2.8,zoom));
 return {distance:Math.max(2.15,Math.min(5,3.65*Math.max(1,.72/a)/Math.sqrt(z))),height:Math.max(.65,Math.min(1.85,1.15/Math.sqrt(z))),fov:62};
}
export function qualityStep(scale,avgMs,ceiling){return avgMs>34?Math.max(.75,scale-.15):avgMs<20?Math.min(ceiling,scale+.08):scale}
