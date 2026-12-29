/* The velvet curtain. It is drawn live by the graphics card, so the cloth folds, sways and
   catches the light. You do not need to edit this file. */
window.makeCurtain = function (canvas) {
  "use strict";
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  /* ---------- Gold embroidery, drawn once and woven into the cloth ---------- */
  function sheet(paint) {
    const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512); g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = g.lineJoin = "round"; paint(g);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic"); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  // A mango (paisley) motif, about 200 tall, standing on 0,0
  function mango(g, flip) {
    g.save(); g.scale(flip ? -1 : 1, 1);
    const body = (k) => { g.beginPath(); g.moveTo(0, -4 * k); g.bezierCurveTo(-78 * k, -10 * k, -84 * k, -112 * k, -22 * k, -148 * k); g.bezierCurveTo(8 * k, -168 * k, 44 * k, -182 * k, 62 * k, -152 * k); g.bezierCurveTo(74 * k, -130 * k, 46 * k, -118 * k, 40 * k, -134 * k); g.bezierCurveTo(30 * k, -122 * k, 78 * k, -84 * k, 62 * k, -42 * k); g.bezierCurveTo(52 * k, -14 * k, 26 * k, -2 * k, 0, -4 * k); };
    g.lineWidth = 9; body(1); g.stroke();
    g.save(); g.translate(-2, -20); g.lineWidth = 7; body(.68); g.stroke(); g.restore();
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.beginPath(); g.ellipse(-6 + Math.cos(a) * 17, -62 + Math.sin(a) * 17, 11, 6, a, 0, 7); g.fill(); }
    g.beginPath(); g.arc(-6, -62, 7, 0, 7); g.fill();
    for (let i = 0; i < 11; i++) { const a = 2.5 + i * .36; g.beginPath(); g.arc(-4 + Math.cos(a) * 84, -76 + Math.sin(a) * 84, 5.5, 0, 7); g.fill(); }
    g.restore();
  }
  const flower = (g, x, y, r) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .36, r * .17, a, 0, 7); g.fill(); } g.beginPath(); g.arc(x, y, r * .2, 0, 7); g.fill(); };
  // Bottom border of a silk saree: temple peaks, lines, mangoes and a chain of flowers. Repeats sideways.
  const border = sheet((g) => {
    for (let i = 0; i < 8; i++) { const x = i * 64; g.beginPath(); g.moveTo(x + 4, 92); g.lineTo(x + 32, 8); g.lineTo(x + 60, 92); g.closePath(); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.moveTo(x + 20, 86); g.lineTo(x + 32, 46); g.lineTo(x + 44, 86); g.fill(); g.fillStyle = "#fff"; }
    g.fillRect(0, 98, 512, 14); g.fillRect(0, 122, 512, 5); g.fillRect(0, 388, 512, 5); g.fillRect(0, 402, 512, 12); g.fillRect(0, 484, 512, 22);
    [[128, 0], [384, 1]].forEach(([x, f]) => { g.save(); g.translate(x, 352); g.scale(1.12, 1.12); mango(g, f); g.restore(); });
    [0, 256, 512].forEach((x) => { g.lineWidth = 7; g.beginPath(); g.moveTo(x, 378); g.lineTo(x, 262); g.stroke(); flower(g, x, 214, 44); [[-1], [1]].forEach(([d]) => { g.beginPath(); g.moveTo(x, 340); g.quadraticCurveTo(x + d * 32, 330, x + d * 30, 296); g.quadraticCurveTo(x + d * 8, 306, x, 340); g.fill(); }); });
    for (let i = 0; i < 8; i++) { flower(g, i * 64 + 32, 449, 25); g.beginPath(); g.arc(i * 64, 449, 6, 0, 7); g.fill(); g.beginPath(); g.arc(512, 449, 6, 0, 7); g.fill(); }
  });
  // Small motif scattered over the velvet
  const butta = sheet((g) => { g.save(); g.translate(256, 372); g.scale(1.25, 1.25); mango(g, 0); g.restore(); });

  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 R; uniform float D,T,O,V; uniform vec2 M; uniform sampler2D tBorder,tButta;
  out vec4 frag;
  const float PI=3.14159265;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  vec3 key,warm;

  // Light arriving at a point: a soft spot from above, footlights from below, and a glow that follows the pointer
  struct Lit{float d;float s;};
  Lit light(vec2 p,vec3 n,vec3 lp,float reach,float shine){vec3 L=lp-vec3(p,0.);float q=length(L);L/=q;float a=1./(1.+pow(q/reach,2.4));vec3 H=normalize(L+vec3(0,0,1));Lit r;r.d=max(dot(n,L),0.)*a;r.s=pow(max(dot(n,H),0.),shine)*a;return r;}

  vec3 velvet(vec2 p,vec3 n,float ao,float nap){
    Lit k=light(p,n,vec3(R.x*.5,-R.y*.12,R.y*.75),R.y*1.05,6.),m=light(p,n,vec3(M,230.),max(260.,R.x*.24),5.),f=light(p,n,vec3(p.x,R.y+90.,150.),R.y*.34,5.);
    float rim=pow(1.-n.z,1.7);
    vec3 base=vec3(.30,.008,.034),sheen=vec3(.86,.085,.15);
    float d=k.d*1.25+m.d*.95+f.d*.75;
    vec3 c=base*(.07+d)+sheen*rim*(k.d*.55+m.d*.62+f.d*.42)+vec3(1.,.42,.36)*pow(k.d,3.)*.06;
    c*=ao*(.84+.32*nap);return c*mix(.62,1.25,smoothstep(.02,.34,c.r));
  }
  vec3 gold(vec2 p,vec3 n,float ao,float tw){
    Lit k=light(p,n,vec3(R.x*.5,-R.y*.12,R.y*.75),R.y*1.1,26.),m=light(p,n,vec3(M,230.),max(280.,R.x*.26),30.),f=light(p,n,vec3(p.x,R.y+90.,150.),R.y*.4,22.);
    vec3 c=vec3(.86,.44,.085)*(.09+k.d*.85+m.d*.85+f.d*.75)+vec3(1.,.80,.40)*(k.s*1.1+m.s*1.6+f.s*.9)+vec3(1.,.95,.8)*tw*(m.s+k.s*.6)*1.5;
    return c*1.22*mix(.42,1.,ao);
  }
  // Twisted threads hanging down: used for every fringe
  vec4 fringe(vec2 p,float x,float t,float w,vec3 n){
    float s=x/w,i=floor(s),q=fract(s)-.5;float len=.86+.14*hash(vec2(i,3.));
    float a=smoothstep(.5,.34,abs(q))*smoothstep(len,len-.08,t);vec3 m=normalize(vec3(n.x+q*1.5,n.y,.75));
    float tw=.78+.22*sin(t*26.+i*2.1);return vec4(gold(p,m,mix(.55,1.,t)*tw,0.),max(a,step(t,.16)));
  }

  // One half of the curtain, seen as if it were the left one
  float tieY=.6;
  float panelWidth(float v,float side){
    float big=smoothstep(420.,1200.,R.x),h=R.x*.5;
    float far=sqrt((v-tieY)*(v-tieY)+.012)-.11;float o=clamp(O*1.3-.42*far*(1.-O*.3),0.,1.);o=o*o*(3.-2.*o);
    float top=mix(.27,.5,big),tie=mix(.115,.15,big),low=mix(.17,.235,big);
    float w=v<tieY?mix(tie,top,pow(1.-v/tieY,1.9)):mix(tie,low,smoothstep(0.,1.,(v-tieY)/(1.-tieY)));
    float sway=sin(T*.75+v*3.1+side*1.7)*2.4*v*(1.-.5*O)+sin(T*2.6+v*7.+side)*V*9.*v;
    return h*(1.-o*(1.-w))+sway*(O>0.?1.:0.);
  }
  vec4 panel(vec2 p,float side){
    float x=side<.5?p.x:R.x-p.x,h=R.x*.5,v=p.y/R.y,w=panelWidth(v,side);
    float cover=smoothstep(.7,-.7,x-w);if(cover<=0.)return vec4(0);
    float u=clamp(x/w,0.,1.),n0=clamp(h/88.,4.,9.),sq=w/h;
    // folds: soft and wide when closed, tight when gathered
    float wob=.55*sin(u*6.5+side*2.4)+.3*sin(v*2.3+u*4.+side*3.+T*.22)+.14*sin(v*5.+T*.5+side)+V*.9*sin(v*6.-T*3.+u*3.);
    float ph=u*n0*2.*PI+wob,soft=mix(1.,.72,v);
    float ht=sin(ph)+.34*sin(2.*ph+1.1+v*1.2)*soft+.13*sin(5.*ph+v*3.+side)*(1.-v*.5);
    float dh=cos(ph)+.68*cos(2.*ph+1.1+v*1.2)*soft+.65*cos(5.*ph+v*3.+side)*(1.-v*.5);
    float k=n0*2.*PI/w,A=13.*pow(sq,.62);
    float slope=dh*k*A;slope/=1.+abs(slope)*.16;
    float dy=(panelWidth(v+.01,side)-panelWidth(v-.01,side))/(.02*R.y);
    float lean=-slope*u*dy*.8+.10*cos(ph*.5+v*9.)*(1.-sq);
    vec2 g=vec2(slope,lean);if(side>.5)g.x=-g.x;
    float ao=mix(.13,1.,smoothstep(-1.25,.8,ht))*mix(.62,1.,smoothstep(0.,.06,u+.02));
    float pinch=O>.5?exp(-pow((v-tieY)/.035,2.))*smoothstep(.6,1.,O):0.;ao*=1.-.55*pinch;
    // position on the flat cloth, in pixels: the embroidery is woven in, so it bends with the folds
    float cx=u*h,cy=p.y;
    float nap=noise(vec2(cx*.9,cy*.35))*.6+noise(vec2(cx*2.3,cy*1.7))*.4;
    vec3 n=normalize(vec3(-g,1.)),col=velvet(p,n,ao,nap);
    float B=clamp(R.y*.17,84.,170.),F=clamp(R.y*.035,18.,34.),yb=R.y-F-B,mask=0.;vec2 e=vec2(0);
    if(cy>yb&&cy<R.y-F){
      vec2 q=vec2((cx-h)/B,(cy-yb)/B),ddx=dFdx(q),ddy=dFdy(q);ddx=clamp(ddx,-.05,.05);ddy=clamp(ddy,-.05,.05);
      mask=textureGrad(tBorder,q,ddx,ddy).r;e=vec2(textureGrad(tBorder,q+vec2(.006,0),ddx,ddy).r-textureGrad(tBorder,q-vec2(.006,0),ddx,ddy).r,textureGrad(tBorder,q+vec2(0,.006),ddx,ddy).r-textureGrad(tBorder,q-vec2(0,.006),ddx,ddy).r);
      col*=.8;
    }else if(cy<yb){
      float C=B*.98;vec2 q=vec2((h-cx)/C+.0,(yb-cy)/C);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 cell=fract(q);cell.y=1.-cell.y;
      vec2 ddx=clamp(dFdx(vec2(-cx,-cy)/C),-.06,.06),ddy=clamp(dFdy(vec2(-cx,-cy)/C),-.06,.06);
      vec2 z=(cell-.5)*2.1+.5;if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){mask=textureGrad(tButta,z,ddx*2.1,ddy*2.1).r;e=vec2(textureGrad(tButta,z+vec2(.01,0),ddx*2.1,ddy*2.1).r-textureGrad(tButta,z-vec2(.01,0),ddx*2.1,ddy*2.1).r,0.);}
      // stay quiet behind the words
      vec2 c=(p-R*vec2(.5,.52))/(R*vec2(.40,.40));mask*=mix(smoothstep(.72,1.35,length(c)),1.,smoothstep(.05,.5,O))*.92;
    }
    // braid down the opening edge
    vec2 wz=(p-R*vec2(.5,.52))/(R*vec2(.40,.34));float quiet=mix(smoothstep(.75,1.15,length(wz)),1.,smoothstep(0.,.25,O));
    float ed=(1.-u)*h,bw=clamp(R.x*.0062,5.,9.);
    if(ed<bw&&cy<R.y-F){float t=sin(cy*.42+ed*.55);mask=max(mask,smoothstep(bw,bw-1.5,ed)*quiet);e=vec2(cos(ed/bw*PI)*.5,t*.35);}
    if(mask>.01){vec3 m=normalize(vec3(-g*.8-e*.9,1.));float tw=step(.985,hash(floor(vec2(cx,cy)*.5)+floor(T*2.5)*.0))*pow(.5+.5*sin(T*2.2+hash(floor(vec2(cx,cy)*.5))*40.),6.);
      float weave=.86+.14*sin((cx+cy)*1.5);col=mix(col,gold(p,m,ao,tw)*weave,mask);}
    if(cy>=R.y-F){vec4 f=fringe(p,cx+sin(T*1.3+cx*.02)*1.2,(cy-(R.y-F))/F,3.4/max(sq,.32),n);col=f.rgb*ao;cover*=f.a;}
    // gold rope that ties the gathered cloth
    float rope=smoothstep(.82,1.,O);
    if(rope>0.){float ry=tieY*R.y+10.*sin(u*PI)-3.,rr=clamp(R.y*.011,6.,10.),d=(p.y-ry)/rr;if(abs(d)<1.){float tw=sin(x*.55+d*1.9);vec3 m=normalize(vec3(tw*.55,d*.9+.1,sqrt(max(0.,1.-d*d))+.15));col=mix(col,gold(p,m,.75+.25*tw,0.),rope*smoothstep(1.,.8,abs(d)));}
      else if(abs(d)<3.&&d>0.)col*=1.-.4*rope*(1.-(d-1.)/2.);}
    col*=mix(1.,.42+.58*smoothstep(0.,26.,w-x),smoothstep(0.,.3,O)*.7);
    return vec4(col,1.)*cover;
  }
  // Where the lower edge of a swag hangs
  float dip(float s){float c=4.*s*(1.-s);return .30+.70*pow(c,.72);}
  vec4 swag(vec2 p,float n,float shift,float H,float dark,float fr){
    float sw=R.x/n,q=(p.x+shift*sw)/sw,id=floor(q),s=q-id;float breathe=1.+.008*sin(T*.7+id*1.3);
    float yb=H*dip(s)*breathe;if(p.y>yb+fr)return vec4(0);
    float slope=H*(dip(min(s+.01,1.))-dip(max(s-.01,0.)))/(.02*sw);slope=clamp(slope,-1.6,1.6);
    if(p.y>yb-3.){vec4 f=fringe(p,p.x+sin(T*1.1+p.x*.015)*1.5*(p.y-yb)/fr,clamp((p.y-yb)/fr,0.,1.),3.3,vec3(0,0,1));f.rgb*=dark;return vec4(f.rgb,1.)*f.a;}
    float t=p.y/yb,crowd=1.-pow(4.*s*(1.-s),.5);
    float ph=t*2.*PI*3.6+crowd*1.6+.5*sin(s*5.+id*2.),ht=sin(ph)+.35*sin(2.*ph+.8);
    float dh=(cos(ph)+.7*cos(2.*ph+.8))*2.*PI*3.6/yb*4.6;dh/=1.+abs(dh)*.35;
    vec3 m=normalize(vec3(dh*slope*t*.9+(s-.5)*.7,-dh,1.));float ao=mix(.3,1.,smoothstep(-1.2,.8,ht))*mix(.5,1.,smoothstep(0.,.12,min(s,1.-s)))*dark;
    vec3 c=velvet(p,m,ao,noise(p*vec2(.7,1.1)))*1.18;
    float b=yb-p.y;if(b<13.){float w=smoothstep(0.,1.5,b)*smoothstep(13.,11.5,b);vec3 g=gold(p,normalize(vec3(sin(p.x*.5+b*.6)*.4,(b-6.5)/9.,1.)),1.,0.)*dark;c=mix(c,g,w);}
    return vec4(c,1.);
  }
  vec4 tassel(vec2 p,vec2 c,float s){
    c.x+=sin(T*.9+c.x*.01)*3.*(p.y/c.y);vec2 q=(p-c)/s;float a=0.;vec3 n=vec3(0,0,1);
    if(abs(q.x)<.16&&q.y<-.8&&p.y>0.){a=1.;n=normalize(vec3(q.x*5.+sin(q.y*9.)*.5,.0,1.));}
    float r=length(q);if(r<1.){a=1.;n=normalize(vec3(q,sqrt(1.-r*r)+.1));n.x+=.25*sin(atan(q.y,q.x)*10.);}
    if(q.y>.7&&q.y<1.3&&abs(q.x)<.72){a=1.;n=normalize(vec3(q.x*1.1,(q.y-1.)*2.,.6));}
    float w=.8+.34*(q.y-1.3);if(q.y>=1.3&&q.y<5.1+.25*hash(vec2(floor(q.x*6.),1.))&&abs(q.x)<w){a=1.;float st=q.x/w*5.;n=normalize(vec3(q.x/w*.9+(fract(st)-.5)*1.3,.1,.7));}
    if(a==0.)return vec4(0);return vec4(gold(p,normalize(n),1.,0.),1.);
  }
  vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
  void main(){
    vec2 p=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D);
    float H=clamp(R.y*.178,78.,170.),n=max(3.,floor(R.x/290.+.5));n+=mod(n+1.,2.);float fr=clamp(R.y*.024,13.,22.);
    vec4 L=panel(p,0.),Q=panel(p,1.),c=over(L,Q);
    // soft shadow of the cloth on the stage
    float v=p.y/R.y,g=min(p.x-panelWidth(v,0.),R.x-panelWidth(v,1.)-p.x);c=over(c,vec4(0,0,0,.6*exp(-max(g,0.)/46.)));
    // the swags throw a shadow on the curtain
    float sw=R.x/n,s=fract(p.x/sw),yb=H*max(dip(s),dip(fract(p.x/sw+.5))*.78)+fr;c.rgb*=mix(.16,1.,smoothstep(-4.,H*.62,p.y-yb));
    vec4 top=swag(p,n,.5,H*.80,.62,fr);vec4 f=swag(p,n,0.,H,1.,fr);
    float yf=H*dip(s)+fr;top.rgb*=mix(.35,1.,smoothstep(0.,20.,p.y-yf));top=over(f,top);
    float id=floor(p.x/sw+.5);if(id>.5&&id<n-.5)top=over(tassel(p,vec2(id*sw,H*.50),clamp(R.y*.0125,7.,12.)),top);
    c=over(top,c);
    // gilded rail
    float rh=clamp(R.y*.016,9.,15.);if(p.y<rh){float t=p.y/rh;vec3 m=normalize(vec3(sin(p.x*.36)*.5,(t-.5)*1.8,.8));c=vec4(gold(p,m,1.,0.)*1.05,1.);}
    c.rgb=c.rgb/(1.+c.rgb*.18);c.rgb=pow(max(c.rgb,0.),vec3(.4545))*1.;
    // warm corners
    vec2 e=p/R-.5;c.rgb*=1.-.42*smoothstep(.35,.85,length(e*vec2(1.05,.95)));
    c.rgb+=(hash(p+fract(T))-.5)*.016*c.a;frag=vec4(c.rgb*1.,c.a);
  }`;
  const VERT = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = gl.createProgram(), vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Curtain shader: " + gl.getShaderInfoLog(fs) + gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = {}; ["R", "D", "T", "O", "V", "M", "tBorder", "tButta"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, border); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, butta); gl.uniform1i(U.tBorder, 0); gl.uniform1i(U.tButta, 1);
  let W = 1, H = 1, dpr = 1;
  return {
    size(scale) { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; dpr = scale; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); },
    get w() { return W; }, get h() { return H; },
    draw(t, open, speed, mx, my) { gl.uniform2f(U.R, W, H); gl.uniform1f(U.D, dpr); gl.uniform1f(U.T, t); gl.uniform1f(U.O, open); gl.uniform1f(U.V, speed); gl.uniform2f(U.M, mx, my); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
};
