// Farol, lanterna e sombra dos carros projetados no piso. Usado pelo asfalto da serra (surface.js) e pelo dos mapas novos.
export const glint=/*glsl*/`
uniform float timedRun;
uniform vec4 cars[6];
uniform vec4 lampOutput[7];
uniform vec3 axes[6];
uniform float brakePower,lampsOn;
uniform vec4 crashLight;
vec3 localLight(vec3 w,vec3 p,vec3 axis,float brake,float lamps,float grain,vec4 bulbs,out float ao){
  vec3 delta=w-p;
  vec2 q=vec2(dot(delta.xz,vec2(-axis.z,axis.x)),dot(delta.xz,axis.xz));
  float d=abs(q.x);
  float mask=1.-smoothstep(.73,1.5,length(max(abs(q)-vec2(.12,1.25),vec2(0))));
  float blob=(1.-smoothstep(.52,1.26,d))*(1.-smoothstep(1.43,2.52,abs(q.y)));
  float contact=(1.-smoothstep(.76,1.14,d))*(1.-smoothstep(1.742,2.351,abs(q.y)));
  ao=(1.-.91*blob)*(1.-.48*mask)*(1.-.697*contact);
  // Project the roof, haunches and the tyre contact patches onto the road.
  vec2 light=vec2(dot(sun.xz,vec2(-axis.z,axis.x)),dot(sun.xz,axis.xz));
  vec2 top=abs(q+light*2.166);
  vec2 belt=abs(q+light*1.418);
  float roof=(1.-smoothstep(.587,1.212,top.x))*(1.-smoothstep(.826,1.992,top.y));
  float flanks=(1.-smoothstep(.79,1.321,belt.x))*(1.-smoothstep(1.563,2.445,belt.y));
  ao*=1.-.507*(1.-under)*(1.-rainCloud)*max(roof,flanks);
  float rr=d-.724+grain*.08;
  float fall=exp(-abs(q.y+2.25)*1.46);
  float streak=exp(-abs(q.y+2.644)*.596-rr*rr*23.42);
  vec3 tail=vec3(1.,.049,.021)*(fall*exp(-rr*rr*4.)+.39*streak)*(.187+.591*brake);
  vec3 head=vec3(1.,.943,.788)*(.088+.56*lamps);
  float cone=smoothstep(1.1,3.8,q.y)*(1.-smoothstep(5.,34.,q.y))*exp(-rr*rr/(.27+q.y*q.y*.037));
  // Light from the far lamp fades into each cone as the beams overlap.
  float overlap=.215+.134*max(0.,q.y);
  float project=smoothstep(-overlap,overlap,q.x);
  float rear=smoothstep(-.446,.446,q.x);
  return tail*mix(bulbs.z,bulbs.w,rear)+head*cone*mix(bulbs.x,bulbs.y,project);
}
`
