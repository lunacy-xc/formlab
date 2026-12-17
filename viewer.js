/* FormLab · a synthetic artist's mannequin. No scans, textures or external assets. */
(function(){
  'use strict';
  const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
  const smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
  const bell=(x,w)=>Math.exp(-x*x/(w*w));
  const rad=Math.PI/180;

  // Each section defines elevation, half-width, and rear and front extent.
  // Cubic interpolation gives the profile a continuous tangent.
  function section(a,y) {
    let i=0;
    while(i<a.length-2&&a[i+1][0]<y)i++;
    const p=a[Math.max(i-1,0)],q=a[i],r=a[i+1],s=a[Math.min(i+2,a.length-1)];
    const d=r[0]-q[0],t=clamp((y-q[0])/d),u=1-t;
    return [1,2,3].map(k=>{
      const m=d*(r[k]-p[k])/(r[0]-p[0]),n=d*(s[k]-q[k])/(s[0]-q[0]);
      return u*u*((1+2*t)*q[k]+m*t)+t*t*((1+2*u)*r[k]-n*u);
    });
  }
  const trunk=[
    [0,15,-10.5,11],[6,14.8,-10.2,10.7],[13,15.7,-11.2,10.6],
    [21,17.8,-12,11.3],[27,18.8,-12.4,12.9],[32,20.3,-11.8,11.9],
    [36,21.1,-10,9.5],[38,19,-9,8.4],[40,13.4,-8.5,7.8],[42.2,8.5,-7.6,7.6],
    [45,6.2,-6.5,7.3],[48.3,5.8,-5.2,8.2],[52,6.2,-4,9.3],[56,4,-3,8]
  ];
  const head=[
    [47.6,.15,10.1,10.45],[48,2.55,6.1,11.8],[49.6,4.9,2,12.15],
    [51.6,6.2,-2.9,12.2],[54.8,6.9,-5.6,12.4],[57.6,7.28,-6.5,12.5],
    [59.7,7.36,-6.8,12.45],[62,7.55,-6.65,12.7],[65,7.57,-6.3,12.14],
    [68,6.75,-5.15,10.6],[70.2,4.95,-3,8.5],[71.45,2.35,.3,5.6],[71.8,.06,2.7,2.83]
  ];
  const arm=[
    [0,4.3,-.5,9.5],[6,4.75,-2.9,8.9],[11.5,4.05,-4.6,5.2],
    [15,4.1,-5.8,4.9],[22,4.85,-6.85,6.45],[26.5,5.05,-7.9,7.05],
    [32,5.9,-9,7.75],[35.3,5.5,-8.4,7.2],[37.6,4.2,-6.25,5.5],[39,.2,-.7,.5]
  ];
  function makeMesh(){
    const vertices=[],elements=[];
    // A parametric patch stores its two contour tangents as neighbouring
    // points so lighting follows the deformed geometry at every angle.
    function patch(rings,sides,at,cols,rows,part){
      const base=vertices.length/12;
      for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){
        const t=i/rings,a=j*2*Math.PI/sides;
        const p=at(t,a),x=at(t,a+.003),h=at(Math.min(t+.0004,1),a);
        if(i===rings){
          const prev=at(t-.0004,a);
          for(let k=0;k<3;k++)h[k]=2*p[k]-prev[k];
        }
        vertices.push(...p,...x,...h,j*cols/sides,t*rows,part);
        if(i<rings&&j<sides){
          const v=base+i*(sides+1)+j,b=v+sides+1;
          elements.push(v,v+1,b,b,v+1,b+1);
        }
      }
    }
    patch(100,112,(t,a)=>{
      const y=56*t,[w,b,f]=section(trunk,y),c=Math.cos(a),s=Math.sin(a);
      const x=w*s,A=Math.abs(x),front=Math.max(0,c);
      let z=(b+f+(f-b)*c)*.5;
      z+=front*(.83*bell(A-8,5.6)*bell(y-28,5.4)-.55*bell(A,1.4)*bell(y-30,6)
        +.52*bell(y-(35.2+.23*A),.72)*bell(A-7,7)
        -.77*bell(A,1.85)*bell(y-36.8,1.7)
        +.46*bell(A-2.5-.27*(y-41),.95)*bell(y-44,5));
      z+=Math.max(0,-c)*(.7*bell(A,1.85)*bell(y-26,18)-.46*bell(A-8,4)*bell(y-31,5));
      return [x,y,z];
    },32,27,0);
    patch(118,144,(t,a)=>{
      const y=47.6+24.2*t,[w,b,f]=section(head,y),c=Math.cos(a),x=w*Math.sin(a),A=Math.abs(x);
      let z=(b+f+(f-b)*c)*.5;
      if(c>0){
        const e=y-59.55-.075*A;
        const lip=y-52.5-.12*bell(A-.7,.5);
        z+=smooth(0,.52,c)*(
          1.04*bell(A-3.15,2.0)*bell(y-61.24,.87)
          -1.18*bell(A-3.2,2.08)*bell(e,1.14)
          +.62*bell(A-3.2,1.31)*bell(e,.54)
          -.43*bell(A-3.2,1.52)*bell(e-.15+.1*(A-3.2)**2,.16)
          +.84*bell(A-4.6,2.3)*bell(y-56.8,1.97)
          +1.56*bell(A,1.12)*bell(y-57.8,2.85)
          +1.83*bell(A,.98)*bell(y-55.94,.82)
          +.94*bell(A-1.08,.68)*bell(y-55.48,.55)
          -.28*bell(A-.83,.37)*bell(y-55.19,.22)
          +.51*bell(A,2.17)*bell(lip-.36,.32)
          +.58*bell(A,1.88)*bell(lip+.34,.36)
          -.31*bell(A,2.18)*bell(lip,.14)
          -.38*bell(A,1.86)*bell(y-51.15,.48)
          +.51*bell(A,2.63)*bell(y-49.68,1.15));
      }
      return [x,y,z];
    },26,19,1);
    for(const side of [-1,1]){
      patch(36,40,(t,a)=>{
        const h=Math.PI*(t-.5),y=57.2+3.14*Math.sin(h),r=Math.cos(h);
        const u=r*Math.cos(a),v=r*Math.sin(a);
        return [side*(7.04+.93*u+.13*(y-57)-.6*Math.max(0,u)*bell(v,.58)*bell(y-57.5,1.55)),
          y,2.85+1.74*v-.26*(y-57)];
      },8,5,2);
      patch(64,60,(t,a)=>{
        const y=t*39,[r,b,f]=section(arm,y);
        const x=18.2+6.6*(1-t)+1.3*Math.sin(Math.PI*t);
        return [side*(x+r*Math.sin(a)),y,(b+f+(f-b)*Math.cos(a))*.5];
      },15,20,3);
    }
    return {vertices:new Float32Array(vertices),indices:new Uint16Array(elements)};
  }
  let sharedMesh;
  const vertex=`
    attribute vec3 p,px,py,param;
    uniform vec2 scale,spin;
    uniform float pitch,drop,lean,center;
    varying vec3 normal;
    varying vec2 coord;
    varying float height;
    vec3 pose(vec3 v) {
      float headMask=param.z>2.5?0.:(param.z<0.5?smoothstep(39.,53.,v.y):1.);
      float shoulder=param.z>2.5?1.:(param.z<.5?smoothstep(4.5,17.,abs(v.x))*smoothstep(17.,35.,v.y):0.);
      v.y-=shoulder*drop*smoothstep(0.,14.,v.y);
      float a=pitch*headMask;
      vec2 d=v.yz-vec2(54.,2.);
      v.yz=vec2(54.,2.)+vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a));
      float b=lean*smoothstep(-10.,21.,v.y);
      v.yz=vec2(v.y*cos(b)-v.z*sin(b),v.z*cos(b)+v.y*sin(b));
      v.xz=vec2(dot(v.xz,spin),dot(v.xz,vec2(-spin.y,spin.x)));
      return v;
    }
    void main(){
      vec3 a=pose(p);
      normal=normalize(cross(pose(px)-a,pose(py)-a));
      coord=param.xy;
      height=a.y;
      gl_Position=vec4((a.xy-vec2(0.,center))*scale,-a.z/80.,1.);
    }`;
  const fragment=`
    precision highp float;
    varying vec3 normal;
    varying vec2 coord;
    varying float height;
    uniform float wire;
    void main(){
      vec3 n=normalize(normal);
      if(n.z<0.)n=-n;
      vec3 l=normalize(vec3(-.48,.71,.63));
      float light=.42+.57*dot(n,l);
      vec3 col=mix(vec3(.075,.21,.24),vec3(.78,.935,.936),smoothstep(-.18,1.,light));
      float edge=pow(1.-max(n.z,0.),2.);
      col+=vec3(.14,.22,.24)*pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),21.);
      col+=vec3(.14,.25,.3)*pow(max(0.,dot(n,normalize(vec3(.95,.1,.21)))),3.);
      col=mix(col,mix(vec3(.54,.96,1.),vec3(.86,1.,.42),smoothstep(-.3,.86,n.x+.4*n.y)),edge*.86);
      vec2 cell=abs(fract(coord+.5)-.5);
      vec2 d=WIDTH;
      vec2 ink=(1.-smoothstep(.12*d,1.02*d,cell))*(1.-smoothstep(.26,.60,d));
      float line=max(ink.x,ink.y);
      col=mix(col,vec3(.90,1.,.98),line*wire*.87);
      col*=.67+.33*smoothstep(0.,16.,height);
      gl_FragColor=vec4(col,1.);
    }`;
  window.FormViewer=function(canvas){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if(!gl)throw Error('浏览器未启用 WebGL');
    if(!sharedMesh)sharedMesh=makeMesh();
    let program,vbo,ibo,u,last;
    function init(){
      const aa=gl.getExtension('OES_standard_derivatives');
      program=gl.createProgram();
      function attach(type,src){
        const sh=gl.createShader(type);
        gl.shaderSource(sh,src);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(program,sh);gl.deleteShader(sh);
      }
      attach(gl.VERTEX_SHADER,vertex);
      attach(gl.FRAGMENT_SHADER,(aa?'#extension GL_OES_standard_derivatives : enable\n':'')+
        fragment.replace('WIDTH',aa?'max(fwidth(coord),vec2(.008))':'vec2(.055)'));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      gl.bufferData(gl.ARRAY_BUFFER,sharedMesh.vertices,gl.STATIC_DRAW);
      ['p','px','py','param'].forEach((k,i)=>{
        const a=gl.getAttribLocation(program,k);
        gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,48,i*12);
      });
      ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,sharedMesh.indices,gl.STATIC_DRAW);
      gl.enable(gl.DEPTH_TEST);
      u={};
      for(const k of ['scale','spin','pitch','drop','lean','wire','center'])u[k]=gl.getUniformLocation(program,k);
    }
    function draw(opts={}){
      last=opts;
      const {yaw=0,pitch=0,shoulder=0,lean=0,wire=.4,zoom=false}=opts;
      const dpr=clamp(window.devicePixelRatio||1,1,2);
      const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
      if(!w||!h||gl.isContextLost())return;
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      gl.viewport(0,0,w,h);
      const mag=zoom?Math.min(w/43,h/52):Math.min(w/65,h/81);
      gl.uniform2f(u.scale,mag*2/w,mag*2/h);
      gl.uniform1f(u.center,zoom?51:35.5);
      gl.uniform2f(u.spin,Math.cos(yaw*rad),Math.sin(yaw*rad));
      gl.uniform1f(u.pitch,(pitch+4)*rad);gl.uniform1f(u.drop,shoulder*.28);
      gl.uniform1f(u.lean,lean*rad);gl.uniform1f(u.wire,clamp(wire));
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,sharedMesh.indices.length,gl.UNSIGNED_SHORT,0);
    }
    const lost=e=>e.preventDefault(),restored=()=>{init();draw(last)};
    function dispose(){
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',restored);
      gl.deleteBuffer(vbo);gl.deleteBuffer(ibo);gl.deleteProgram(program);
    }
    init();
    canvas.addEventListener('webglcontextlost',lost);
    canvas.addEventListener('webglcontextrestored',restored);
    return {draw,dispose};
  };
})();
