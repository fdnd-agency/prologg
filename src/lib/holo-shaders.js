// Shaders voor HoloScroll (#361): één fullscreen raymarching fragment shader.
// uP = scrollprogressie (0–1), uVel = scrollsnelheid, uMouse = camerarotatie.

export const vertexShader = `
	attribute vec2 a;
	void main(){ gl_Position = vec4(a, 0., 1.); }
`;

export const fragmentShader = `
	precision highp float;
	uniform vec2 uRes;
	uniform float uTime, uP, uVel;
	uniform vec2 uMouse;

	#define PI 3.14159265
	#define TAU 6.2831853

	mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
	float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
	float seg(float a, float b){ return smoothstep(a, b, uP); }
	vec3 pal(float t){ return .55 + .45 * cos(TAU * (t + vec3(0., .33, .67))); }

	// --- scène 1: vloeibare metaball-blob
	float sdBlob(vec3 p){
		float d = length(p) - 1.;
		for(int i = 0; i < 5; i++){
			float fi = float(i);
			vec3 o = vec3(sin(uTime * .6 + fi * 1.7), cos(uTime * .45 + fi * 2.3), sin(uTime * .5 + fi * 1.1) * .6) * 1.35;
			d = smin(d, length(p - o) - .42, .7);
		}
		return d;
	}

	// --- scène 2: dubbele helix van parels
	float sdHelix(vec3 p){
		float bound = abs(p.y) - 2.8;
		p.xz *= rot(p.y * 1.3 + uP * 16. + uTime * .3);
		float sp = .3;
		float cy = sp * floor(p.y / sp + .5);
		vec3 q = vec3(p.x, p.y - cy, p.z);
		float beads = min(length(q - vec3(1.05, 0., 0.)), length(q + vec3(1.05, 0., 0.))) - .17;
		float strand = min(length(p.xz - vec2(1.05, 0.)), length(p.xz + vec2(1.05, 0.))) - .035;
		float rung = max(length(vec2(q.y, q.z)) - .025, abs(p.x) - 1.05);
		float d = smin(beads, strand, .12);
		d = min(d, rung);
		return max(d, bound);
	}

	// --- scène 3: halo, ring van parels die naar je toe kantelt
	float sdHalo(vec3 p){
		p.yz *= rot(seg(.55, .68) * PI * .5);
		p.xz *= rot(uP * 9. + uTime * .2);
		float r = length(p.xz);
		float a = atan(p.z, p.x);
		float s = TAU / 44.;
		float a1 = mod(a + s * .5, s) - s * .5;
		float beads = length(vec3(r * cos(a1) - 1.7, p.y, r * sin(a1))) - .17;
		float ring = length(vec2(r - 1.7, p.y)) - .05;
		float d = smin(beads, ring, .1);
		float s2 = TAU / 96.;
		float a2 = mod(a + s2 * .5, s2) - s2 * .5;
		d = min(d, length(vec3(r * cos(a2) - 2.65, p.y, r * sin(a2))) - .045);
		return d;
	}

	// --- scène 4: holografische gyroïde-bol, je vliegt erin
	float sdGyro(vec3 p){
		p.xy *= rot(uTime * .15);
		p.yz *= rot(uP * 5.);
		float sc = 3.;
		float g = abs(dot(sin(p * sc), cos(p.zxy * sc))) / sc - .035;
		return max(g * .75, length(p) - 2.3);
	}

	float map(vec3 p){
		float w = .05 + uVel * .3;
		p += sin(p.yzx * 2.4 + uTime * 1.6) * w;
		if(uP < .22) return sdBlob(p);
		if(uP < .32) return mix(sdBlob(p), sdHelix(p), seg(.22, .32));
		if(uP < .5)  return sdHelix(p);
		if(uP < .6)  return mix(sdHelix(p), sdHalo(p), seg(.5, .6));
		if(uP < .78) return sdHalo(p);
		if(uP < .86) return mix(sdHalo(p), sdGyro(p), seg(.78, .86));
		return sdGyro(p);
	}

	vec3 normal(vec3 p){
		vec2 e = vec2(.002, -.002);
		return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
	}

	vec3 bg(vec3 rd){
		vec3 c = mix(vec3(.015, .008, .04), vec3(.05, .02, .1), rd.y * .5 + .5);
		float bands = sin(rd.x * 3. + rd.y * 5. + uTime * .2 + uP * 6.) * .5 + .5;
		c += pal(rd.x * .5 + rd.y * .4 + uP * 1.5 + uTime * .03) * .1 * bands;
		return c;
	}

	float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

	void main(){
		vec2 fc = gl_FragCoord.xy;
		vec2 uv = (fc - .5 * uRes) / uRes.y;

		// vloeibare scherm-warp op scrollsnelheid
		uv.x += sin(uv.y * 10. + uTime * 4.) * uVel * .05;
		uv.y += sin(uv.x * 8. - uTime * 3.) * uVel * .025;

		float fly = seg(.86, 1.);
		vec3 ro = vec3(0., 0., 6.5 - fly * 3.);
		vec3 rd = normalize(vec3(uv, -1.5));
		float yaw = uMouse.x * .5 + sin(uTime * .2) * .1;
		float pitch = uMouse.y * .3;
		ro.yz *= rot(pitch); rd.yz *= rot(pitch);
		ro.xz *= rot(yaw); rd.xz *= rot(yaw);
		rd.xy *= rot(fly * uP * 3.);

		float t = 0., glow = 0., d = 1.;
		vec3 p;
		for(int i = 0; i < 72; i++){
			p = ro + rd * t;
			d = map(p);
			glow += exp(-d * 7.) * .018;
			if(d < .002 || t > 18.) break;
			t += d * .7;
		}

		vec3 col = bg(rd);
		if(d < .01){
			vec3 n = normal(p);
			float ndv = max(dot(n, -rd), 0.);
			vec3 r = reflect(rd, n);
			vec3 film = pal(ndv * 1.4 + r.y * .35 + uP * 2. + uTime * .05);
			film = mix(film, vec3(1., .6, .95), .15);
			float fres = pow(1. - ndv, 3.);
			float spec = pow(max(dot(r, normalize(vec3(.4, .8, .5))), 0.), 48.);
			col = film * (.3 + .7 * ndv) + pal(r.x * .7 + uTime * .1 + .3) * fres * 1.4 + spec * 1.6;
			col = mix(col, bg(r) * 3., .18);
			col = mix(col, bg(rd), 1. - exp(-.004 * t * t));
		}

		col += pal(uP * 3. + .6 + uv.y * .3) * vec3(1., .75, 1.) * min(glow, 1.2) * .55;

		// lichtstraal boven de halo
		float hw = seg(.58, .66) * (1. - seg(.8, .87));
		float beam = exp(-abs(uv.x) * 45.) * smoothstep(-.05, .6, uv.y);
		col += (vec3(.75, .9, 1.) * beam * 1.6 + vec3(.4, .5, 1.) * exp(-abs(uv.x) * 5.) * .18) * hw;

		// afwerking: tonemap, vignet, scanlines, korrel
		col = 1. - exp(-col * 1.5);
		col *= 1. - dot(uv, uv) * .35;
		col *= .93 + .07 * sin(gl_FragCoord.y * 2.2 + uTime * 8.);
		col += (hash(fc + fract(uTime)) - .5) * .05;
		gl_FragColor = vec4(col, 1.);
	}
`;
