import { useState, useEffect, useRef } from 'react';
import { Sparkles, Brain, Check, ShieldAlert, ListTodo, Activity, ArrowRight, ArrowDown, Zap, Compass, RefreshCw } from 'lucide-react';

interface StartPageProps {
  onEnter: (initialMood?: string) => void;
}

export default function StartPage({ onEnter }: StartPageProps) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Custom cursor position state for trail effect
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [cursorHovered, setCursorHovered] = useState(false);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);

  const moods = [
    { 
      id: 'stressed', 
      icon: <ShieldAlert className="w-5 h-5 text-rose-400" />, 
      label: 'High Cognitive Load', 
      description: 'Deadline risk mitigation protocols are primed to safeguard your schedule.', 
      hint: 'We suggest prioritizing the Risk Assessment view to manage critical items first.',
      borderColor: 'border-rose-500/30 hover:border-rose-500/60',
      bgSelected: 'bg-rose-950/20 border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.15)]',
      textAccent: 'text-rose-400'
    },
    { 
      id: 'scattered', 
      icon: <ListTodo className="w-5 h-5 text-amber-400" />, 
      label: 'Scattered Objectives', 
      description: 'Structure complex priorities into highly focused step-by-step sprint execution cycles.', 
      hint: 'Consider generating a custom Action Plan to focus on a single objective.',
      borderColor: 'border-amber-500/30 hover:border-amber-500/60',
      bgSelected: 'bg-amber-950/20 border-amber-500/80 shadow-[0_0_20px_rgba(245,158,11,0.15)]',
      textAccent: 'text-amber-400'
    },
    { 
      id: 'ready', 
      icon: <Activity className="w-5 h-5 text-emerald-400" />, 
      label: 'High Focus Flow', 
      description: 'Maximize throughput with impact-effort matrices and high-velocity priority queues.', 
      hint: 'Head straight to the Active Workspace and command high-impact deliverables.',
      borderColor: 'border-emerald-500/30 hover:border-emerald-500/60',
      bgSelected: 'bg-emerald-950/20 border-emerald-500/80 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
      textAccent: 'text-emerald-400'
    },
    { 
      id: 'dreamy', 
      icon: <Brain className="w-5 h-5 text-indigo-400" />, 
      label: 'Creative Capture', 
      description: 'Log ideas and stream-of-consciousness brain dumps directly into clean work queues.', 
      hint: 'Perfect time to perform a raw brain-dump to offload mental task congestion!',
      borderColor: 'border-indigo-500/30 hover:border-indigo-500/60',
      bgSelected: 'bg-indigo-950/20 border-indigo-500/80 shadow-[0_0_20px_rgba(99,102,241,0.15)]',
      textAccent: 'text-indigo-400'
    }
  ];

  // Custom Cursor and MouseMove tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      
      // Update custom cursor elements directly for maximum performance
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      if (cursorRingRef.current) {
        // Subtle offset lag is done via CSS transition
        cursorRingRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // 3D Three.js & GSAP Setup
  useEffect(() => {
    const THREE = (window as any).THREE;
    const gsap = (window as any).gsap;
    const ScrollTrigger = (window as any).ScrollTrigger;

    if (!THREE || !canvasRef.current) {
      console.warn("Three.js not found or canvas ref is empty. Retrying...");
      return;
    }

    // Initialize WebGL Scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05050a, 0.08);

    // Setup Camera
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 8);

    // Setup Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Create 3D Geometric Object (Geodesic Mesh + Inner Core)
    const geometryGroup = new THREE.Group();

    // 1. Core Solid Icosahedron
    const coreGeo = new THREE.IcosahedronGeometry(1.6, 0);
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x0f172a,
      emissive: 0x221c3b,
      shininess: 120,
      flatShading: true,
      specular: 0x8b5cf6
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    geometryGroup.add(coreMesh);

    // 2. Outer Neon Purple Wireframe Globe
    const wireframeGeo = new THREE.IcosahedronGeometry(1.85, 1);
    const wireframeMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      wireframe: true,
      transparent: true,
      opacity: 0.35
    });
    const wireframeMesh = new THREE.Mesh(wireframeGeo, wireframeMat);
    geometryGroup.add(wireframeMesh);

    // 3. Glowing Ring Accent (Satellite orbit feel)
    const ringGeo = new THREE.TorusGeometry(2.3, 0.02, 8, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.25
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.3;
    geometryGroup.add(ringMesh);

    scene.add(geometryGroup);

    // Create Particle System
    const particleCount = 250;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const randomOffsets = new Float32Array(particleCount);

    for (let i = 0; i < particleCount * 3; i += 3) {
      // Random coordinates in space
      positions[i] = (Math.random() - 0.5) * 16;
      positions[i + 1] = (Math.random() - 0.5) * 16;
      positions[i + 2] = (Math.random() - 0.5) * 16;
      
      randomOffsets[i / 3] = Math.random() * Math.PI * 2;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    // Tiny glowing particle circles via Canvas Texture
    const createParticleTexture = () => {
      const size = 16;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.2, 'rgba(139, 92, 246, 0.8)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
      }
      return new THREE.CanvasTexture(canvas);
    };

    const particleMat = new THREE.PointsMaterial({
      size: 0.16,
      map: createParticleTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.7
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Set up Lights
    const ambientLight = new THREE.AmbientLight(0x1e1b4b, 1.2);
    scene.add(ambientLight);

    const pointLightPurple = new THREE.PointLight(0x8b5cf6, 3, 20);
    pointLightPurple.position.set(4, 3, 4);
    scene.add(pointLightPurple);

    const pointLightCyan = new THREE.PointLight(0x06b6d4, 2.5, 20);
    pointLightCyan.position.set(-4, -3, 3);
    scene.add(pointLightCyan);

    const pointLightGreen = new THREE.PointLight(0x10b981, 1.5, 15);
    pointLightGreen.position.set(0, 5, -2);
    scene.add(pointLightGreen);

    // Handle Parallax mousemove target
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const onSceneMouseMove = (event: MouseEvent) => {
      targetX = (event.clientX - window.innerWidth / 2) * 0.0006;
      targetY = (event.clientY - window.innerHeight / 2) * 0.0006;
    };
    window.addEventListener('mousemove', onSceneMouseMove);

    // Responsive Canvas Resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse parallax lerp
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;

      // Slowly rotate geometry
      geometryGroup.rotation.y = elapsedTime * 0.18 + currentX * 1.5;
      geometryGroup.rotation.x = elapsedTime * 0.12 + currentY * 1.5;

      // Orbit ring spin
      ringMesh.rotation.z = -elapsedTime * 0.4;

      // Animate particle drift
      const positionsArr = particleGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const index = i * 3;
        const offset = randomOffsets[i];
        
        // Gentle wavy motion on Y-axis
        positionsArr[index + 1] += Math.sin(elapsedTime + offset) * 0.0018;
        // Float outwards/inwards subtly
        positionsArr[index] += Math.cos(elapsedTime * 0.5 + offset) * 0.001;
      }
      particleGeo.attributes.position.needsUpdate = true;

      // Camera parallax drift
      camera.position.x = currentX * 3.5;
      camera.position.y = -currentY * 3.5;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    // GSAP ScrollTrigger Camera flight paths
    if (gsap && ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);

      // Hero -> About section transition (Section 1 to 2)
      gsap.timeline({
        scrollTrigger: {
          trigger: ".trigger-about",
          start: "top bottom",
          end: "top top",
          scrub: 1.2,
        }
      })
      .to(geometryGroup.position, { x: 2.8, y: 0.5, z: -1, ease: "power2.inOut" })
      .to(geometryGroup.scale, { x: 1.25, y: 1.25, z: 1.25, ease: "power2.inOut" }, 0)
      .to(camera.position, { z: 6.8, ease: "power2.inOut" }, 0);

      // About -> CTA section transition (Section 2 to 3)
      gsap.timeline({
        scrollTrigger: {
          trigger: ".trigger-cta",
          start: "top bottom",
          end: "top top",
          scrub: 1.2,
        }
      })
      .to(geometryGroup.position, { x: 0, y: 1.8, z: 0.5, ease: "power2.inOut" })
      .to(geometryGroup.scale, { x: 0.9, y: 0.9, z: 0.9, ease: "power2.inOut" }, 0)
      .to(camera.position, { z: 8.5, ease: "power2.inOut" }, 0);

      // Fade-in effect on elements inside sections
      const sections = gsap.utils.toArray('.animate-scroll-item');
      sections.forEach((sec: any) => {
        gsap.fromTo(sec, 
          { opacity: 0, y: 40, filter: 'blur(10px)' },
          { 
            opacity: 1, 
            y: 0, 
            filter: 'blur(0px)',
            duration: 1.2,
            ease: "power3.out",
            scrollTrigger: {
              trigger: sec,
              start: "top 85%",
              toggleActions: "play none none reverse"
            }
          }
        );
      });
    }

    // Cleanup WebGL and Listeners on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', onSceneMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer) renderer.dispose();
      
      // Kill all active scroll triggers to prevent memory leaks
      if (ScrollTrigger) {
        ScrollTrigger.getAll().forEach((t: any) => t.kill());
      }
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#05050a] text-slate-100 overflow-x-hidden font-sans select-none scroll-smooth">
      
      {/* GLOWING CUSTOM CURSOR SYSTEM */}
      <div 
        ref={cursorDotRef} 
        className="fixed w-2.5 h-2.5 bg-indigo-400 rounded-full pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2 mix-blend-screen transition-transform duration-75 hidden md:block" 
      />
      <div 
        ref={cursorRingRef} 
        className={`fixed w-8 h-8 border border-indigo-400/40 rounded-full pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out hidden md:block ${
          cursorHovered ? 'scale-150 border-emerald-400 bg-emerald-500/10' : 'scale-100'
        }`} 
      />

      {/* FULL-SCREEN 3D WEBGL CANVAS BACKGROUND */}
      <canvas 
        ref={canvasRef} 
        className="fixed inset-0 w-full h-full z-0 pointer-events-none" 
      />

      {/* GRADIENT DEPTH LAYER OVERLAYS */}
      <div className="fixed inset-0 bg-gradient-to-t from-black via-transparent to-[#05050a]/60 pointer-events-none z-1" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.08)_0%,transparent_50%)] pointer-events-none z-1" />

      {/* MINIMAL HIGH-END HEADER NAV */}
      <nav className="fixed top-0 left-0 w-full px-6 md:px-12 py-5 flex justify-between items-center z-40 bg-[#05050a]/20 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <span className="text-md font-black text-white tracking-tighter font-display">Ω</span>
          </div>
          <div>
            <h1 className="text-lg font-black font-display tracking-tight bg-gradient-to-r from-violet-400 via-indigo-200 to-emerald-400 bg-clip-text text-transparent">ORBIT</h1>
            <p className="text-[8px] text-slate-500 font-black tracking-widest uppercase font-space">INTELLIGENT PLANNER SYSTEM</p>
          </div>
        </div>

        <button 
          onClick={() => onEnter(selectedMood || undefined)}
          onMouseEnter={() => setCursorHovered(true)}
          onMouseLeave={() => setCursorHovered(false)}
          className="px-5 py-2.5 text-[10px] font-bold tracking-widest uppercase text-white/80 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-full cursor-pointer transition-all active:scale-95 flex items-center gap-2 shadow-inner"
        >
          ENTER DISPATCH
          <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
        </button>
      </nav>

      {/* SECTION 1: HERO CANVAS ROW */}
      <section className="relative z-10 w-full min-h-screen flex flex-col justify-center items-start px-6 md:px-24 max-w-7xl mx-auto py-24 select-none">
        <div className="space-y-6 max-w-3xl animate-scroll-item">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/30 rounded-full text-indigo-300 text-[10px] font-black tracking-widest uppercase font-space">
            <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
            OMNIPRESENT EXECUTIVE PLATFORM
          </div>

          <h2 className="text-5xl md:text-7xl font-black font-display tracking-tighter text-white leading-none">
            WE BUILD WHAT <br />
            <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-emerald-400 bg-clip-text text-transparent">OTHERS IMAGINE</span>
          </h2>

          <p className="text-sm md:text-base text-slate-400 leading-relaxed font-space tracking-wide">
            Orbit is a cognitive-first planning ecosystem. Formulate chaotic inputs, automate complex priority pipelines, and neutralize scheduling friction before milestones are compromised.
          </p>

          <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <a 
              href="#about-anchor"
              onMouseEnter={() => setCursorHovered(true)}
              onMouseLeave={() => setCursorHovered(false)}
              className="px-8 py-4 bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-700 hover:from-violet-500 hover:to-indigo-600 text-white font-bold text-xs tracking-widest uppercase rounded-full cursor-pointer transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 border border-indigo-400/20 active:scale-95"
            >
              EXPLORE ARCHITECTURE
              <ArrowDown className="w-3.5 h-3.5" />
            </a>

            <button 
              onClick={() => {
                const element = document.querySelector('.trigger-cta');
                if (element) element.scrollIntoView({ behavior: 'smooth' });
              }}
              onMouseEnter={() => setCursorHovered(true)}
              onMouseLeave={() => setCursorHovered(false)}
              className="px-8 py-4 bg-slate-900/80 hover:bg-slate-850/90 border border-white/5 text-slate-300 hover:text-white font-bold text-xs tracking-widest uppercase rounded-full cursor-pointer transition-all text-center"
            >
              CHOOSE MOOD DISPATCH
            </button>
          </div>
        </div>

        {/* Scroll helper indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-60 animate-bounce">
          <span className="text-[9px] uppercase tracking-widest font-black font-space">SCROLL DOWN</span>
          <ArrowDown className="w-4 h-4 text-indigo-400" />
        </div>
      </section>

      {/* SPACE BLOCK FOR SCROLLTRIGGER */}
      <div id="about-anchor" className="trigger-about h-px" />

      {/* SECTION 2: ABOUT / FEATURES ARCHITECTURE */}
      <section className="relative z-10 w-full min-h-screen flex flex-col justify-center items-start px-6 md:px-24 max-w-7xl mx-auto py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center w-full">
          
          {/* Text block left */}
          <div className="space-y-8 max-w-xl">
            <div className="space-y-3 animate-scroll-item">
              <span className="text-emerald-400 text-xs font-black tracking-widest uppercase font-space flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                SYSTEM BLUEPRINTS
              </span>
              <h3 className="text-3xl md:text-5xl font-black font-display tracking-tight text-white leading-tight">
                Designed for Elite Cognitive Velocity.
              </h3>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed font-space">
                Say goodbye to generic scheduling systems. Orbit utilizes an advanced server-side model layer that converts unstructured stream-of-consciousness logs into structured priority deliverables instantly.
              </p>
            </div>

            {/* Feature lists */}
            <div className="space-y-4 animate-scroll-item">
              
              <div className="p-4 bg-white/3 border border-white/5 rounded-2xl flex gap-4 hover:border-indigo-500/20 hover:bg-white/5 transition-all">
                <div className="w-10 h-10 shrink-0 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-center justify-center">
                  <Zap className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-bold text-white uppercase tracking-wider block font-space">Quantum Task Extraction</span>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-space">
                    Submit raw voice logs or disorganized text dumps. The system isolates scope, calculates estimated hours, and indexes them in an Eisenhower matrix automatically.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-white/3 border border-white/5 rounded-2xl flex gap-4 hover:border-rose-500/20 hover:bg-white/5 transition-all">
                <div className="w-10 h-10 shrink-0 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-bold text-white uppercase tracking-wider block font-space">Active Deadline Guardian</span>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-space">
                    Continuous scheduling risk audits. Detects approaching deadlines, warns your system proactively, and drafts professional extension updates to buffer work execution.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-white/3 border border-white/5 rounded-2xl flex gap-4 hover:border-emerald-500/20 hover:bg-white/5 transition-all">
                <div className="w-10 h-10 shrink-0 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-center">
                  <Brain className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-bold text-white uppercase tracking-wider block font-space">Behavioral Analytics Coaching</span>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-space">
                    Identifies cognitive fallacies and perfectionist blocks. Reviews completion history to calibrate customized scheduling structures and boost execution efficiency.
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Right empty column for Three.js floating geometry */}
          <div className="hidden lg:block h-32" />

        </div>
      </section>

      {/* SPACE BLOCK FOR SCROLLTRIGGER */}
      <div className="trigger-cta h-px" />

      {/* SECTION 3: ENTRANCE MOOD DISPATCH (CTA) */}
      <section className="relative z-10 w-full min-h-screen flex flex-col justify-center items-center px-6 md:px-24 max-w-7xl mx-auto py-24">
        <div className="w-full max-w-3xl space-y-12 text-center animate-scroll-item">
          
          <div className="space-y-4">
            <span className="text-indigo-400 text-xs font-black tracking-widest uppercase font-space flex items-center justify-center gap-1.5">
              <RefreshCw className="w-4.5 h-4.5 animate-spin" style={{ animationDuration: '6s' }} />
              COGNITIVE STATE CALIBRATION
            </span>
            <h3 className="text-4xl md:text-6xl font-black font-display tracking-tight text-white leading-tight">
              Neutralize Your Cognitive Load.
            </h3>
            <p className="text-xs md:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed font-space">
              Customize your dynamic dispatch before entering the Orbit main system. Choose your current performance context below to calibrate immediate assistant recommendations.
            </p>
          </div>

          {/* Cognitive Load Grid selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
            {moods.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMood(m.id)}
                onMouseEnter={() => setCursorHovered(true)}
                onMouseLeave={() => setCursorHovered(false)}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 relative overflow-hidden cursor-pointer transition-all duration-300 ${
                  selectedMood === m.id
                    ? `${m.bgSelected} scale-[1.02] border-indigo-500`
                    : 'border-white/5 bg-white/3 hover:bg-white/5 hover:border-white/10'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {m.icon}
                </div>
                <div className="space-y-1 min-w-0">
                  <span className={`text-xs font-black block tracking-wider uppercase font-space ${
                    selectedMood === m.id ? m.textAccent : 'text-slate-100'
                  }`}>
                    {m.label}
                  </span>
                  <p className="text-[10px] leading-relaxed text-slate-400 font-medium font-space">
                    {m.description}
                  </p>
                </div>
                
                {selectedMood === m.id && (
                  <span className="absolute top-3.5 right-3.5 text-xs text-indigo-400 animate-pulse">
                    <Check className="w-4 h-4" />
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Dynamic mood response card */}
          <div className="min-h-[60px] flex items-center justify-center max-w-md mx-auto">
            {selectedMood ? (
              <div className="p-3.5 bg-white/3 border border-indigo-500/30 rounded-2xl text-[11px] text-slate-300 font-semibold flex items-center gap-3 animate-fadeIn w-full shadow-inner shadow-indigo-500/5">
                <span className="text-base">🪐</span>
                <p className="text-left leading-normal font-space">
                  <span className="font-black text-white uppercase tracking-wider text-[10px] text-indigo-300">Calibrated Recommendation:</span> <br />
                  {moods.find(m => m.id === selectedMood)?.hint}
                </p>
              </div>
            ) : (
              <p className="text-[10px] text-slate-500 italic font-bold tracking-wider uppercase font-space">
                * SELECT A COGNITIVE PERFORMANCE CONTEXT TO CUSTOMIZE DISPATCH *
              </p>
            )}
          </div>

          {/* Enter Launcher Button */}
          <div className="pt-2">
            <button
              onClick={() => onEnter(selectedMood || undefined)}
              onMouseEnter={() => setCursorHovered(true)}
              onMouseLeave={() => setCursorHovered(false)}
              className="group px-10 py-5 bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-700 hover:from-violet-500 hover:to-indigo-600 text-white font-black text-xs tracking-widest uppercase rounded-full cursor-pointer transition-all flex items-center gap-2 mx-auto shadow-xl shadow-indigo-600/30 active:scale-95 border border-indigo-400/20"
            >
              LAUNCH INTELLIGENT DISPATCH
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-300" />
            </button>
            
            <span className="text-[9px] text-slate-600 font-mono uppercase mt-6 block tracking-widest">
              ORBIT SPRINT ENGINE v4.2 PRO // STANDBY FOR SEED INGRESS
            </span>
          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 w-full py-12 px-6 border-t border-white/5 bg-black/40 text-center">
        <p className="text-[9px] text-slate-500 font-bold tracking-widest uppercase font-space">
          SYSTEM CRAFTED BY ORBIT CREATIVE DEEP RESEARCH. NO DATA DEGRADATION DETECTED.
        </p>
      </footer>

    </div>
  );
}
