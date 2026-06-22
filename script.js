// Custom Cursor
const cursorDot = document.querySelector('.cursor-dot');
const cursorOutline = document.querySelector('.cursor-outline');

window.addEventListener('mousemove', (e) => {
    const posX = e.clientX;
    const posY = e.clientY;

    cursorDot.style.left = `${posX}px`;
    cursorDot.style.top = `${posY}px`;

    cursorOutline.animate({
        left: `${posX}px`,
        top: `${posY}px`
    }, { duration: 500, fill: "forwards" });
});

// Hover effects for cursor
const links = document.querySelectorAll('a, button');
links.forEach(link => {
    link.addEventListener('mouseenter', () => {
        cursorOutline.style.width = '60px';
        cursorOutline.style.height = '60px';
        cursorOutline.style.borderColor = 'var(--text-primary)';
        cursorDot.style.backgroundColor = 'var(--text-primary)';
    });
    link.addEventListener('mouseleave', () => {
        cursorOutline.style.width = '40px';
        cursorOutline.style.height = '40px';
        cursorOutline.style.borderColor = 'var(--accent)';
        cursorDot.style.backgroundColor = 'var(--accent)';
    });
});

// Smooth Scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelector(this.getAttribute('href')).scrollIntoView({
            behavior: 'smooth'
        });
    });
});

// Scroll Reveal
const revealElements = document.querySelectorAll('.section, .timeline-item, .project-card, .pub-card');

const revealOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
};

const revealObserver = new IntersectionObserver(function(entries, observer) {
    entries.forEach(entry => {
        if (!entry.isIntersecting) {
            return;
        } else {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
        }
    });
}, revealOptions);

// Add initial states for reveal
revealElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)';
    revealObserver.observe(el);
});

// CSS class for revealed state (add via JS to avoid modifying CSS dynamically here, or we can just set styles directly)
document.head.insertAdjacentHTML("beforeend", `<style>
    .revealed {
        opacity: 1 !important;
        transform: translateY(0) !important;
    }
</style>`)

// Psyche-inspired Fluid Orb Generation
function initOrb() {
    const canvas = document.getElementById('orb-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d', { alpha: true });
    
    let width, height;
    function resize() {
        width = canvas.parentElement.clientWidth;
        height = canvas.parentElement.clientHeight;
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    window.addEventListener('resize', resize);
    resize();

    let time = 0;

    // Simple 3D noise for fluidity
    function fluidNoise(x, y, z, t) {
        return Math.sin(x * 3.5 + t) * Math.cos(y * 3.5 + t) * Math.sin(z * 3.5 + t * 0.8) * 0.15 + 
               Math.sin(x * 6 - t * 1.2) * Math.cos(y * 6 + t * 1.2) * Math.sin(z * 6) * 0.05;
    }

    // Signed distance function for a deformed sphere
    function sdf(x, y, z) {
        const radius = 0.85;
        const dist = Math.sqrt(x*x + y*y + z*z);
        const n = fluidNoise(x, y, z, time);
        return dist - radius + n;
    }

    // Normal calculation
    function getNormal(x, y, z) {
        const eps = 0.01;
        const nx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
        const ny = sdf(x, y + eps, z) - sdf(x, y - eps, z);
        const nz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
        const len = Math.sqrt(nx*nx + ny*ny + nz*nz);
        return { x: nx/len, y: ny/len, z: nz/len };
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        time += 0.03;

        // Grid resolution
        const cols = 80;
        const rows = 80;
        const cellW = width / cols;
        const cellH = height / rows;

        // Light direction
        const lx = 1, ly = -1, lz = -0.5;
        const llen = Math.sqrt(lx*lx + ly*ly + lz*lz);
        const lDir = { x: lx/llen, y: ly/llen, z: lz/llen };

        // Rotation
        const rotY = time * 0.25;
        const rotX = Math.sin(time * 0.1) * 0.3;

        for (let i = 0; i < cols; i++) {
            for (let j = 0; j < rows; j++) {
                // Normalized coordinates from -1 to 1
                const nx = (i / cols) * 2 - 1;
                const ny = (j / rows) * 2 - 1;

                // Orthographic ray
                let ro = { x: nx * 1.3, y: ny * 1.3, z: -2 };
                let rd = { x: 0, y: 0, z: 1 };

                // Rotate Ray Origin
                let x1 = ro.x;
                let y1 = ro.y * Math.cos(rotX) - ro.z * Math.sin(rotX);
                let z1 = ro.y * Math.sin(rotX) + ro.z * Math.cos(rotX);
                ro = {
                    x: x1 * Math.cos(rotY) + z1 * Math.sin(rotY),
                    y: y1,
                    z: -x1 * Math.sin(rotY) + z1 * Math.cos(rotY)
                };
                
                // Rotate Ray Direction
                let dx1 = rd.x;
                let dy1 = rd.y * Math.cos(rotX) - rd.z * Math.sin(rotX);
                let dz1 = rd.y * Math.sin(rotX) + rd.z * Math.cos(rotX);
                rd = {
                    x: dx1 * Math.cos(rotY) + dz1 * Math.sin(rotY),
                    y: dy1,
                    z: -dx1 * Math.sin(rotY) + dz1 * Math.cos(rotY)
                };

                let t = 0;
                let hit = false;
                let p = {x:0, y:0, z:0};

                for (let step = 0; step < 25; step++) {
                    p.x = ro.x + rd.x * t;
                    p.y = ro.y + rd.y * t;
                    p.z = ro.z + rd.z * t;
                    
                    const d = sdf(p.x, p.y, p.z);
                    if (d < 0.01) {
                        hit = true;
                        break;
                    }
                    t += d;
                    if (t > 4) break;
                }

                if (hit) {
                    const n = getNormal(p.x, p.y, p.z);
                    let intensity = n.x * lDir.x + n.y * lDir.y + n.z * lDir.z;
                    // Remap intensity to be fuller
                    intensity = Math.max(0.3, Math.min(1, intensity * 1.0)); 

                    // Size based on intensity
                    let r = intensity * Math.min(cellW, cellH) * 0.7;
                    if (r > 0) {
                        // Color from root variables
                        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0000F2';
                        ctx.globalAlpha = intensity * 0.7 + 0.3; // Fuller opacity
                        ctx.beginPath();
                        ctx.arc(i * cellW + cellW/2, j * cellH + cellH/2, Math.max(0.8, r), 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        }
        ctx.globalAlpha = 1.0;
        requestAnimationFrame(draw);
    }

    draw();
}

// Init orb
initOrb();
