// =====================================================================
// Shaders voor HoloScroll (#361)
// =====================================================================
// Een shader is een klein programma dat op de videokaart (GPU) draait.
// Hij rekent voor ELKE pixel op het scherm uit welke kleur die moet krijgen.
//
// Deze shader tekent een 3D-scène zonder 3D-modellen, met een techniek die
// "raymarching" heet: vanuit de camera schieten we per pixel een straal
// de scène in en kijken we of die straal een vorm raakt.
//
// De shader krijgt elk frame deze waarden mee vanuit HoloScroll.svelte:
//   uRes   = grootte van het canvas in pixels
//   uTime  = tijd in seconden (voor beweging die vanzelf gaat)
//   uP     = hoe ver je gescrold hebt: 0 = begin, 1 = einde (komt van GSAP)
//   uVel   = hoe snel je scrollt (komt van ScrollTrigger.getVelocity())
//   uMouse = waar je muis is (draait de camera een beetje)
//
// Bronnen:
// - smin(), pal() en normal(): Inigo Quilez — https://iquilezles.org/articles/
// - Raymarching / SDF-techniek: Inigo Quilez & Shadertoy
// - hash(): bekende GLSL-snippet voor willekeurige ruis
// =====================================================================

// Vertex shader: zet alleen een driehoek neer die het hele scherm bedekt.
// Al het echte tekenwerk gebeurt in de fragment shader hieronder.
export const vertexShader = `
	attribute vec2 a;
	void main(){ gl_Position = vec4(a, 0., 1.); }
`;

// Fragment shader: wordt voor elke pixel uitgevoerd en bepaalt de kleur.
export const fragmentShader = `
	precision highp float;

	// Waarden die we vanuit JavaScript (GSAP) binnenkrijgen
	uniform vec2 uRes;
	uniform float uTime, uP, uVel;
	uniform vec2 uMouse;

	#define PI 3.14159265
	#define TAU 6.2831853 // TAU = 2 x PI = een hele cirkel

	// ---------- Hulpfuncties ----------

	// Draait een punt met een bepaalde hoek (rotatie)
	mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

	// "Smooth minimum": laat twee vormen zacht in elkaar overvloeien,
	// zoals twee waterdruppels die samensmelten. k = hoe zacht. (Inigo Quilez)
	float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

	// Geeft 0 vóór scrollpunt a, 1 na scrollpunt b, en een zachte overgang ertussen.
	// Hiermee laten we dingen op een bepaald scrollmoment in- of uitfaden.
	float seg(float a, float b){ return smoothstep(a, b, uP); }

	// Regenboogkleuren met cosinus-golven: dit geeft het holografische effect.
	// Een ander getal t geeft een andere kleur. (Inigo Quilez)
	vec3 pal(float t){ return .55 + .45 * cos(TAU * (t + vec3(0., .33, .67))); }

	// ---------- De 4 vormen ----------
	// Elke functie geeft de AFSTAND van punt p tot de vorm terug.
	// Is de afstand 0, dan zit je precies op de vorm. Dit heet een SDF.

	// Scène 1: vloeibare blob — een bol met 5 kleine bolletjes die eromheen
	// bewegen en met smin() samensmelten tot een vloeibaar geheel.
	float sdBlob(vec3 p){
		float d = length(p) - 1.; // grote bol met straal 1
		for(int i = 0; i < 5; i++){
			float fi = float(i);
			// positie van elk bolletje beweegt in de tijd (sin/cos = rondjes)
			vec3 o = vec3(sin(uTime * .6 + fi * 1.7), cos(uTime * .45 + fi * 2.3), sin(uTime * .5 + fi * 1.1) * .6) * 1.35;
			d = smin(d, length(p - o) - .42, .7); // smelt het bolletje vast aan de blob
		}
		return d;
	}

	// Scène 2: dubbele helix (zoals DNA) — twee draden met parels,
	// verbonden door sporten. Draait mee als je scrolt (uP).
	float sdHelix(vec3 p){
		float bound = abs(p.y) - 2.8; // helix is niet oneindig lang: knip af boven/onder
		p.xz *= rot(p.y * 1.3 + uP * 16. + uTime * .3); // draai = de spiraalvorm
		float sp = .3; // afstand tussen de parels
		float cy = sp * floor(p.y / sp + .5); // herhaal de parels langs de hoogte
		vec3 q = vec3(p.x, p.y - cy, p.z);
		float beads = min(length(q - vec3(1.05, 0., 0.)), length(q + vec3(1.05, 0., 0.))) - .17; // parels links + rechts
		float strand = min(length(p.xz - vec2(1.05, 0.)), length(p.xz + vec2(1.05, 0.))) - .035; // dunne draden
		float rung = max(length(vec2(q.y, q.z)) - .025, abs(p.x) - 1.05); // sporten ertussen
		float d = smin(beads, strand, .12);
		d = min(d, rung);
		return max(d, bound);
	}

	// Scène 3: halo — een ring van parels die tijdens het scrollen
	// naar je toe kantelt, met een tweede ring van kleine puntjes eromheen.
	float sdHalo(vec3 p){
		p.yz *= rot(seg(.55, .68) * PI * .5); // kantel de ring 90 graden tussen scroll 55% en 68%
		p.xz *= rot(uP * 9. + uTime * .2);    // laat de ring ronddraaien
		float r = length(p.xz);  // afstand tot het midden
		float a = atan(p.z, p.x); // hoek rond het midden
		float s = TAU / 44.; // 44 parels in de ring
		float a1 = mod(a + s * .5, s) - s * .5; // herhaal 1 parel rondom
		float beads = length(vec3(r * cos(a1) - 1.7, p.y, r * sin(a1))) - .17;
		float ring = length(vec2(r - 1.7, p.y)) - .05; // dunne ring door de parels
		float d = smin(beads, ring, .1);
		float s2 = TAU / 96.; // buitenste ring: 96 kleine puntjes
		float a2 = mod(a + s2 * .5, s2) - s2 * .5;
		d = min(d, length(vec3(r * cos(a2) - 2.65, p.y, r * sin(a2))) - .045);
		return d;
	}

	// Scène 4: gyroïde — een wiskundig sponsachtig oppervlak, afgesneden
	// tot een bol. Aan het einde vlieg je er met de camera in.
	float sdGyro(vec3 p){
		p.xy *= rot(uTime * .15); // langzaam draaien
		p.yz *= rot(uP * 5.);     // draaien op scroll
		float sc = 3.; // hoe fijn het patroon is
		float g = abs(dot(sin(p * sc), cos(p.zxy * sc))) / sc - .035; // de gyroïde-formule
		return max(g * .75, length(p) - 2.3); // knip af tot een bol met straal 2.3
	}

	// ---------- De hele scène ----------
	// Kiest op basis van de scrollpositie (uP) welke vorm we zien.
	// Tussen twee vormen gebruiken we mix() zodat de ene vorm vloeiend
	// in de andere verandert (morphen).
	float map(vec3 p){
		// Golfjes over alles heen. Hoe sneller je scrollt (uVel),
		// hoe harder alles golft: dit is het "smelt"-effect.
		float w = .05 + uVel * .3;
		p += sin(p.yzx * 2.4 + uTime * 1.6) * w;

		if(uP < .22) return sdBlob(p);                                 // 0–22%: blob
		if(uP < .32) return mix(sdBlob(p), sdHelix(p), seg(.22, .32)); // blob -> helix
		if(uP < .5)  return sdHelix(p);                                // 32–50%: helix
		if(uP < .6)  return mix(sdHelix(p), sdHalo(p), seg(.5, .6));   // helix -> halo
		if(uP < .78) return sdHalo(p);                                 // 60–78%: halo
		if(uP < .86) return mix(sdHalo(p), sdGyro(p), seg(.78, .86));  // halo -> gyroïde
		return sdGyro(p);                                              // 86–100%: gyroïde
	}

	// Berekent de "normaal": welke kant het oppervlak op wijst.
	// Nodig voor licht en reflecties. (tetraëder-methode, Inigo Quilez)
	vec3 normal(vec3 p){
		vec2 e = vec2(.002, -.002);
		return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
	}

	// Achtergrond: donkerpaars verloop met zachte regenboogbanen
	// die meebewegen met tijd en scroll.
	vec3 bg(vec3 rd){
		vec3 c = mix(vec3(.015, .008, .04), vec3(.05, .02, .1), rd.y * .5 + .5);
		float bands = sin(rd.x * 3. + rd.y * 5. + uTime * .2 + uP * 6.) * .5 + .5;
		c += pal(rd.x * .5 + rd.y * .4 + uP * 1.5 + uTime * .03) * .1 * bands;
		return c;
	}

	// Geeft een willekeurig getal per pixel (voor filmkorrel)
	float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

	// ---------- Hoofdprogramma: draait voor elke pixel ----------
	void main(){
		vec2 fc = gl_FragCoord.xy; // pixelpositie
		vec2 uv = (fc - .5 * uRes) / uRes.y; // omrekenen zodat het midden (0,0) is

		// Scherm-warp: bij snel scrollen wordt het hele beeld golvend
		uv.x += sin(uv.y * 10. + uTime * 4.) * uVel * .05;
		uv.y += sin(uv.x * 8. - uTime * 3.) * uVel * .025;

		// ----- Camera -----
		float fly = seg(.86, 1.); // aan het einde (86–100%) vliegt de camera naar voren
		vec3 ro = vec3(0., 0., 6.5 - fly * 3.); // ro = waar de camera staat
		vec3 rd = normalize(vec3(uv, -1.5));    // rd = richting van de straal voor deze pixel
		float yaw = uMouse.x * .5 + sin(uTime * .2) * .1; // links/rechts kijken met de muis
		float pitch = uMouse.y * .3;                      // omhoog/omlaag kijken met de muis
		ro.yz *= rot(pitch); rd.yz *= rot(pitch);
		ro.xz *= rot(yaw); rd.xz *= rot(yaw);
		rd.xy *= rot(fly * uP * 3.); // camera tolt een beetje tijdens het invliegen

		// ----- Raymarching -----
		// We lopen stapje voor stapje langs de straal. Elke stap is zo groot
		// als de afstand tot de dichtstbijzijnde vorm (dus je raakt nooit iets mis).
		float t = 0., glow = 0., d = 1.;
		vec3 p;
		for(int i = 0; i < 72; i++){ // max 72 stappen (sneller voor de GPU)
			p = ro + rd * t;
			d = map(p);
			glow += exp(-d * 7.) * .018; // dichtbij een vorm = meer gloed
			if(d < .002 || t > 18.) break; // geraakt, of te ver weg
			t += d * .7;
		}

		// ----- Kleur -----
		vec3 col = bg(rd); // standaard: achtergrond
		if(d < .01){ // we hebben een vorm geraakt
			vec3 n = normal(p);
			float ndv = max(dot(n, -rd), 0.); // kijk je recht op het oppervlak of schuin?
			vec3 r = reflect(rd, n);          // richting van de reflectie
			// Holografische kleur: verandert met de kijkhoek, net als een zeepbel of CD
			vec3 film = pal(ndv * 1.4 + r.y * .35 + uP * 2. + uTime * .05);
			film = mix(film, vec3(1., .6, .95), .15); // beetje roze erdoor
			float fres = pow(1. - ndv, 3.); // randen lichten extra op (fresnel)
			float spec = pow(max(dot(r, normalize(vec3(.4, .8, .5))), 0.), 48.); // glimmend lichtpuntje
			col = film * (.3 + .7 * ndv) + pal(r.x * .7 + uTime * .1 + .3) * fres * 1.4 + spec * 1.6;
			col = mix(col, bg(r) * 3., .18); // weerspiegeling van de achtergrond (chroom-effect)
			col = mix(col, bg(rd), 1. - exp(-.004 * t * t)); // ver weg = vager (mist)
		}

		// Gloed rond de vormen
		col += pal(uP * 3. + .6 + uv.y * .3) * vec3(1., .75, 1.) * min(glow, 1.2) * .55;

		// Lichtstraal boven de halo: zichtbaar tussen ongeveer 58% en 87% scroll
		float hw = seg(.58, .66) * (1. - seg(.8, .87));
		float beam = exp(-abs(uv.x) * 45.) * smoothstep(-.05, .6, uv.y);
		col += (vec3(.75, .9, 1.) * beam * 1.6 + vec3(.4, .5, 1.) * exp(-abs(uv.x) * 5.) * .18) * hw;

		// ----- Afwerking -----
		col = 1. - exp(-col * 1.5);   // tonemap: voorkomt dat kleuren te fel/wit worden
		col *= 1. - dot(uv, uv) * .35; // vignet: randen van het scherm donkerder
		col *= .93 + .07 * sin(gl_FragCoord.y * 2.2 + uTime * 8.); // scanlines (tv-streepjes)
		col += (hash(fc + fract(uTime)) - .5) * .05; // filmkorrel
		gl_FragColor = vec4(col, 1.); // eindkleur van deze pixel
	}
`;
