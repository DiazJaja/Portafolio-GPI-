/**
 * EXPANSIÓN DE DOMINIO: control del portafolio con gestos de la mano.
 * La cámara se procesa en el navegador (MediaPipe); no se envía ni se guarda video.
 */
const DominioExpansion = (() => {
    const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
    const SECTIONS = ['screen-home', 'screen-about', 'screen-projects', 'screen-certs', 'screen-nexo'];

    let active = false, session = 0, stream = null, landmarker = null, hud = null, video = null;
    // Referencias al DOM guardadas una vez (evita querySelector en cada cuadro)
    let resEl = null, leadEl = null, lastHand = null;
    // Mientras no hay cámara lista, el mensaje de estado queda fijo; ya lista, los avisos duran un momento
    let ready = false, introOn = false, toastTimer = null;
    const HAND_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".2"/></svg>';
    let delegate = 'GPU', loading = null, inferMs = 0, nextRun = 0, failures = 0;
    const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];
    let pinched = false, pinchFrames = 0, lastAction = 0, lastTime = -1;

    const L = (es, en) => (document.documentElement.lang === 'en' ? en : es);
    const dist = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); };
    function say(text) {
        if (!resEl) return;
        if (introOn) return; // el mensaje de bienvenida no se interrumpe
        leadEl.hidden = true;
        if (resEl.textContent !== text) resEl.textContent = text;
        hud.classList.add('dom-msg-on');
        clearTimeout(toastTimer);
        if (ready) toastTimer = setTimeout(() => hud?.classList.remove('dom-msg-on'), 2200);
    }

    const HOLD = ['victory', 'rock', 'thumb', 'fist', 'three', 'four'];
    // Cuánto hay que sostener cada gesto (cerrar es el más largo para que no se active sin querer)
    const holdMs = name => (name === 'thumb' ? 1500 : name === 'fist' ? 1200 : 800);
    let pose = null, poseSince = 0, poseDone = false, cursor = null, clickFrames = 0, clicked = false, lastPoint = 0;

    function reset() { pinched = false; pinchFrames = 0; pose = null; poseDone = false; hideCursor(); }

    // Qué forma tiene la mano: open, point, victory, rock, thumb, fist u other
    function shape(p) {
        const up = FINGERS.map(([tip, pip]) => dist(p[tip], p[0]) > dist(p[pip], p[0]) * 1.15);
        const [i, m, r, k] = up;
        // 4 dedos: pulgar doblado sobre la palma. 5 dedos: palma abierta
        if (i && m && r && k) return dist(p[4], p[17]) < dist(p[0], p[9]) ? 'four' : 'open';
        if (i && m && r && dist(p[4], p[8]) > dist(p[0], p[9]) * 0.55) return 'three';
        if (up.filter(Boolean).length >= 3) return 'open';
        if (i && m) return 'victory';
        if (i && k) return 'rock';
        if (i) return 'point';
        if (!m && !r && !k) return p[4].y < p[5].y - dist(p[0], p[9]) * 0.4 ? 'thumb' : 'fist';
        return 'other';
    }

    // Una pose cuenta una sola vez y solo si se sostiene
    function held(name, now) {
        if (name !== pose) { pose = name; poseSince = now; poseDone = false; }
        if (!HOLD.includes(name)) return { progress: 0 };
        const progress = Math.min(1, (now - poseSince) / holdMs(name));
        if (progress === 1 && !poseDone) { poseDone = true; return { progress, fire: name }; }
        return { progress: poseDone ? 0 : progress };
    }

    // Devuelve 'pinch' | una pose sostenida | null
    function detect(p, now) {
        const kind = shape(p);
        const hold = held(kind, now);
        if (['point', ...HOLD].includes(kind)) {
            pinchFrames = 0;
            return hold.fire || null;
        }
        const size = dist(p[0], p[9]) || 1;
        const ratio = dist(p[4], p[8]) / size;
        if (ratio > 0.55) pinched = false;
        pinchFrames = ratio < 0.3 ? pinchFrames + 1 : 0;


        if (pinchFrames >= 4 && !pinched && now - lastAction > 900) {
            pinched = true; lastAction = now;
            return 'pinch';
        }
        return null;
    }

    function goTo(step) {
        const screen = document.querySelector('.screen--active');
        const i = Math.max(0, SECTIONS.indexOf(screen && screen.id));
        const id = SECTIONS[Math.min(SECTIONS.length - 1, Math.max(0, i + step))];
        const link = screen && screen.querySelector(`a[href="#${id}"]`) || document.querySelector(`a[href="#${id}"]`);
        if (link) link.click();
        else if (id === 'screen-home' || i === 0) screen && screen.click();
    }

    let opened = null, palmSince = 0;

    function openLink(href) {
        const w = window.open(href, '_blank');
        if (w) {
            opened = w; palmSince = 0; // se conserva la referencia para poder cerrarla
            return say(L('Abierto. Muestra 5 dedos para volver', 'Opened. Show 5 fingers to come back'));
        }
        const link = hud.querySelector('.dom-link');
        link.href = href; link.hidden = false;
        say(L('El navegador lo bloqueó: toca el enlace', 'Blocked by the browser: tap the link'));
        clearTimeout(toastTimer); // el enlace queda visible hasta el siguiente gesto
    }

    // Mientras hay un enlace abierto solo se atiende la palma abierta
    function waitingReturn(p, now) {
        if (!opened) return false;
        if (opened.closed) { opened = null; reset(); return false; }
        if (shape(p) !== 'open') { palmSince = 0; return true; }
        palmSince ||= now;
        if (now - palmSince >= 800) {
            opened.close(); opened = null; window.focus(); reset(); lastAction = now;
            say(L('De vuelta en el portafolio', 'Back to the portfolio'));
        }
        return true;
    }

    function openProject() {
        const a = document.querySelector('.project-card.active .project-card__link');
        if (!a) return;
        openLink(a.href);
    }

    let selected = null;
    const CLICKABLE = 'a, button, input, textarea, [onclick], [role="button"], .indicator';

    function unselect() { selected?.classList.remove('dom-selected'); selected = null; }

    function act(g) {
        const onProjects = document.querySelector('.screen--active')?.id === 'screen-projects';
        hud.querySelector('.dom-link').hidden = true;
        if (ready && !introOn) hud.classList.remove('dom-msg-on');
        if (g === 'pinch') {
            if (selected?.offsetParent && selected.closest('.screen--active')) return activateElement(selected);
            return onProjects ? openProject() : say(L('Primero selecciona algo', 'Select something first'));
        }
        // 2 dedos: Sobre mí → Proyectos → Nexo → Sobre mí
        if (g === 'victory') {
            unselect();
            const order = ['screen-about', 'screen-projects', 'screen-certs', 'screen-nexo'];
            const next = order[(order.indexOf(document.querySelector('.screen--active')?.id) + 1) % order.length];
            const link = document.querySelector(`.screen--active a[href="#${next}"]`) || document.querySelector(`a[href="#${next}"]`);
            link?.click();
            say({ 'screen-about': L('Sobre mí', 'About'), 'screen-projects': L('Proyectos', 'Projects'), 'screen-certs': L('Certificaciones', 'Certifications'), 'screen-nexo': L('Contacto', 'Contact') }[next]);
        }
        else if (g === 'three') { unselect(); showGuide(); say(L('Guía de gestos', 'Gesture guide')); }
        else if (g === 'thumb') { say(L('Apagando cámara…', 'Turning camera off…')); deactivate(); }
        else if (g === 'fist') { document.querySelector('.screen--active a[href="#screen-home"]')?.click(); say(L('Inicio', 'Home')); }
        else if (g === 'four') {
            if (onProjects) { window.moveCarousel(1); say(L('Siguiente proyecto', 'Next project')); }
            else say(L('4 dedos funciona en Proyectos', '4 fingers works in Projects'));
        }

    }

    function hideCursor() { cursor?.remove(); cursor = null; clickFrames = 0; clicked = false; }

    // Índice arriba: mueve el cursor. Juntar pulgar e índice: clic donde está
    function point(p) {
        const clamp = v => Math.min(1, Math.max(0, (v - 0.2) / 0.6));
        const tx = clamp(1 - p[8].x) * (innerWidth - 1), ty = clamp(p[8].y) * (innerHeight - 1);
        if (!cursor) { cursor = document.createElement('div'); cursor.className = 'dom-cursor'; document.body.appendChild(cursor); cursor.x = tx; cursor.y = ty; }
        // Suavizado: quita el temblor de la detección y hace que el cursor se vea fluido
        cursor.x += (tx - cursor.x) * 0.45; cursor.y += (ty - cursor.y) * 0.45;
        // translate no provoca layout (left/top sí); lo anima el compositor
        cursor.style.translate = cursor.x.toFixed(1) + 'px ' + cursor.y.toFixed(1) + 'px';
    }

    // Devuelve true mientras la mano está en el gesto de clic
    function cursorClick(p) {
        if (!cursor) return false;
        const ratio = dist(p[4], p[8]) / (dist(p[0], p[9]) || 1);
        if (ratio > 0.55) { clickFrames = 0; clicked = false; cursor.classList.remove('dom-press'); return false; }
        if (ratio < 0.42 && ++clickFrames >= 2 && !clicked) {
            clicked = true; cursor.classList.add('dom-press');
            clickAt(cursor.x, cursor.y);
        }
        return true; // el cursor se queda quieto mientras los dedos se acercan
    }

    // Busca lo que hay bajo el cursor; si falla por poco, toma lo más cercano (60 px)
    function findTarget(x, y) {
        for (const [dx, dy] of [[0, 0], ...[20, 40, 60].flatMap(r => [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]])]) {
            let el = document.elementFromPoint(x + dx, y + dy);
            const direct = el?.closest(CLICKABLE);
            if (direct) return direct;
            if (el && getComputedStyle(el).cursor === 'pointer') return el;
        }
        return null;
    }

    function clickAt(x, y) {
        const target = findTarget(x, y);
        if (!target) return say(L('Ahí no hay nada que abrir', 'Nothing to open there'));
        activateElement(target);
    }

    function activateElement(el) {
        const target = el.matches(CLICKABLE) ? el : el.querySelector(CLICKABLE) || el;
        const name = (target.getAttribute('aria-label') || target.textContent || target.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        const text = name ? L('Abriendo ', 'Opening ') + name : L('Clic', 'Click');
        say(text);
        if (typeof speak === 'function') { window.speechSynthesis?.cancel(); speak(text); }

        if (target.matches('a[href]') && (target.target === '_blank' || target.origin !== location.origin) && /^(https?|file):/.test(target.href)) {
            openLink(target.href);
        } else if (target.matches('input, textarea')) target.focus();
        else target.click();
    }

    // Marca en la guía el gesto que se está haciendo
    function look(p) {
        const prog = pose && !poseDone && HOLD.includes(pose)
            ? Math.min(1, (performance.now() - poseSince) / holdMs(pose)) : 0;
        // Gesto actual: pinza si el cursor está activo y los dedos se juntan; si no, la forma de la mano
        const pinching = cursor && dist(p[4], p[8]) / (dist(p[0], p[9]) || 1) < 0.5;
        const now = performance.now();
        const g = pinching ? 'pinch' : pose;
        markGesture(g, pinching || g === 'point' ? 1
            : HOLD.includes(g) ? (poseDone ? 1 : prog)
            : g === 'open' && opened ? Math.min(1, palmSince ? (now - palmSince) / 800 : 0) : 0);
    }

    // Carga el detector una sola vez (y se puede empezar antes de tener permiso de cámara)
    function loadLandmarker() {
        if (!loading) loading = (async () => {
            const { FilesetResolver, HandLandmarker } = await import(`${CDN}/vision_bundle.mjs`);
            const files = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
            const make = d => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: 1,
                // Más exigente que lo normal (0.5): una cara, un objeto o una sombra no deben contar como mano
                minHandDetectionConfidence: 0.7, minHandPresenceConfidence: 0.7, minTrackingConfidence: 0.6 });
            try { landmarker = await make(delegate); }
            catch (e) { // sin GPU: se usa CPU
                if (delegate === 'CPU') throw e;
                console.warn('Dominio: GPU no disponible, usando CPU', e);
                delegate = 'CPU'; landmarker = await make('CPU');
            }
        })().catch(e => { loading = null; throw e; });
        return loading;
    }

    // Si la GPU falla al detectar, se rehace el detector en CPU sin tumbar la función
    let switching = false;
    async function fallbackToCpu(e) {
        if (switching) return;
        if (delegate === 'CPU') { if (++failures === 1) console.error('Dominio:', e); return; }
        switching = true;
        console.warn('Dominio: falló la GPU, cambiando a CPU', e);
        delegate = 'CPU'; inferMs = 0;
        try { landmarker?.close(); } catch (_) {}
        landmarker = null; loading = null;
        try { await loadLandmarker(); } catch (err) { console.error('Dominio:', err); }
        switching = false;
    }

    // Filtro extra: solo pasa lo que de verdad tiene proporciones de mano (tamaño, palma y largo de dedos)
    let handFrames = 0;
    function isHand(p, result) {
        const size = dist(p[0], p[9]);
        if (size < 0.06 || size > 0.75) return false;                       // demasiado lejos/pequeño o pegado a la cámara
        const score = (result.handedness || result.handednesses)?.[0]?.[0]?.score ?? 1;
        if (score < 0.7) return false;                                      // el modelo no está seguro de que sea una mano
        const palm = dist(p[5], p[17]) / size;
        if (palm < 0.3 || palm > 1.8) return false;                         // palma con proporciones imposibles
        return [4, 8, 12, 16, 20].every(t => { const r = dist(p[t], p[0]) / size; return r > 0.25 && r < 2.6; });
    }

    function loop(id) {
        if (!active || id !== session || !landmarker || switching) return;
        const now = performance.now();
        if (now < nextRun) return;                                   // ritmo adaptativo (ver abajo)
        if (video.readyState < 2 || video.currentTime === lastTime) return; // sin cuadro nuevo
        lastTime = video.currentTime;

        let result;
        try { result = landmarker.detectForVideo(video, now); }
        catch (e) { return fallbackToCpu(e); }

        // Si la inferencia tarda mucho, se saltan cuadros para dejar respirar al hilo principal:
        // el hilo nunca pasa más de ~2/3 del tiempo detectando, así la página no se traba.
        const cost = performance.now() - now;
        inferMs = inferMs ? inferMs * 0.8 + cost * 0.2 : cost;
        nextRun = now + Math.min(120, Math.max(30, inferMs * 1.5));

        // La mano debe verse bien 3 cuadros seguidos antes de hacerle caso (descarta falsos destellos)
        const raw = result.landmarks[0];
        handFrames = raw && isHand(raw, result) ? handFrames + 1 : 0;
        const hand = handFrames >= 3 ? raw : null;
        if (hand) {
            if (lastHand !== true) { hud.classList.add('dom-hand'); lastHand = true; }
            look(hand);
            if (!waitingReturn(hand, now) && !cursorClick(hand)) {
                const g = detect(hand, now);
                if (pose === 'point') { lastPoint = now; point(hand); }
                else if (now - lastPoint > 600) hideCursor(); // margen para doblar el índice
                if (g) act(g);
            }
        } else if (lastHand !== false) { // se limpia una sola vez al perder la mano, no en cada cuadro
            lastHand = false;
            hud.classList.remove('dom-hand');
            reset();
            markGesture(null, 0);
        }
    }

    function buildLabels() {
        if (!hud) return;
        const tips = L(
            [['point', 'ÍNDICE', 'CURSOR'], ['pinch', 'PINZA', 'CLIC'], ['victory', '2 DEDOS', 'SECCIÓN'], ['three', '3 DEDOS', 'GUÍA'], ['four', '4 DEDOS', 'PROYECTO'], ['open', '5 DEDOS', 'VOLVER'], ['fist', 'PUÑO', 'INICIO'], ['thumb', 'PULGAR', 'CERRAR']],
            [['point', 'INDEX', 'CURSOR'], ['pinch', 'PINCH', 'CLICK'], ['victory', '2 FINGERS', 'SECTION'], ['three', '3 FINGERS', 'GUIDE'], ['four', '4 FINGERS', 'PROJECT'], ['open', '5 FINGERS', 'BACK'], ['fist', 'FIST', 'HOME'], ['thumb', 'THUMB', 'CLOSE']]);
        hud.querySelector('.dom-guide').replaceChildren(...tips.map(([g, gesture, action]) => {
            const span = document.createElement('span'), small = document.createElement('small');
            span.dataset.g = g; small.textContent = gesture;
            span.append(small, action);
            return span;
        }));
        lastGesture = null; lastW = -1;
        hud.querySelector('.dom-link').textContent = L('Abrir proyecto', 'Open project');
        const eye = hud.querySelector('.dom-eye');
        eye.setAttribute('aria-label', L('Ver la guía de gestos', 'Show the gesture guide'));
        eye.title = L('Ver la guía de gestos', 'Show the gesture guide');
    }

    function buildHud() {
        clearInterval(placeTimer);
        hud?.remove();
        ready = false; introOn = false; clearTimeout(toastTimer);
        hud = document.createElement('div');
        hud.id = 'dominio-hud'; hud.setAttribute('role', 'status');
        hud.className = 'dom-msg-on dom-new';
        hud.innerHTML = `<div class="dom-body">
                <div class="dom-msg"><span class="dom-lead" hidden></span><span class="dom-res"></span>
                    <a class="dom-link" target="_blank" rel="noopener" hidden></a></div>
                <div class="dom-guide"></div>
            </div>
            <video class="dom-video" autoplay muted playsinline aria-hidden="true"></video>
            <div class="dom-eye-wrap"><button type="button" class="dom-eye">${HAND_ICON}</button></div>`;
        buildLabels();
        document.body.appendChild(hud);
        const mine = hud; setTimeout(() => mine.classList.remove('dom-new'), 900); // termina la animación de entrada
        // El toque en el enlace de respaldo también guarda la pestaña para poder cerrarla
        hud.querySelector('.dom-link').addEventListener('click', e => { e.preventDefault(); openLink(e.currentTarget.href); e.currentTarget.hidden = true; });
        video = hud.querySelector('video');
        resEl = hud.querySelector('.dom-res'); leadEl = hud.querySelector('.dom-lead');
        lastHand = null;
        mode = null; placed = false; dockWait = 0;
        placeHud(); placeTimer = setInterval(placeHud, 150);
        hud.querySelector('.dom-eye').addEventListener('click', showGuide);
    }

    // Dónde vive la franja: en la barra (pantallas con barra y ancho suficiente), flotando arriba (barra angosta)
    // o como dock abajo (inicio y transición, que no tienen barra)
    let placeTimer = null, lastGesture = null, lastW = -1, mode = null, placed = false, dockWait = 0;
    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Copia visual del dock que se desvanece en su sitio mientras el ojo vuela a la barra
    function dockGhost() {
        const g = hud.cloneNode(true);
        g.classList.remove('dom-new');
        g.querySelector('video')?.remove();
        g.querySelector('.dom-eye-wrap').style.visibility = 'hidden';
        g.style.pointerEvents = 'none'; g.setAttribute('aria-hidden', 'true');
        document.body.appendChild(g);
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease', fill: 'forwards' }).onfinish = () => g.remove();
    }

    function placeHud() {
        if (!hud) return;
        const nav = document.querySelector('.screen--active .main-nav');
        const next = !nav ? 'dock' : innerWidth > 1200 ? 'nav' : 'float';
        const parent = next === 'nav' ? nav : document.body;
        if (next === mode && hud.parentNode === parent) { dockWait = 0; return; }
        // Del dock a la barra: se espera a que la nueva pantalla termine de entrar para que el ojo suba limpio
        if (placed && mode === 'dock' && next === 'nav') {
            dockWait ||= performance.now();
            if (performance.now() - dockWait < 750) return;
        }
        dockWait = 0;
        const from = mode, first = !placed, eye = hud.querySelector('.dom-eye-wrap');
        const fly = !first && !calm() && from === 'dock' && next === 'nav';
        const before = fly ? eye.getBoundingClientRect() : null;
        if (fly) dockGhost();
        placed = true; mode = next;
        hud.classList.toggle('dom-float', next !== 'nav');
        hud.classList.toggle('dom-dock', next === 'dock');
        if (hud.parentNode !== parent) parent.insertBefore(hud, next === 'nav' ? nav.querySelector('.theme-toggle') : null);
        if (fly) {
            const after = eye.getBoundingClientRect();
            eye.animate([{ transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)` }, { transform: 'none' }],
                { duration: 800, easing: 'cubic-bezier(.22, 1, .36, 1)' });
            hud.querySelector('.dom-body').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
                { duration: 500, delay: 300, easing: 'ease', fill: 'backwards' });
        } else if (!first && !calm() && next === 'dock') {
            hud.animate([{ opacity: 0, transform: 'translate(-50%, 28px) scale(.96)' }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)' }],
                { duration: 600, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        }
    }

    // Subraya en rojo el gesto que se está haciendo (el ancho sigue el avance de los gestos que se sostienen)
    function markGesture(g, w) {
        w = Math.round(w * 20) / 20;
        if (g === lastGesture && w === lastW) return;
        if (g !== lastGesture) {
            hud.querySelector('.dom-on')?.classList.remove('dom-on');
            hud.querySelector(`.dom-guide [data-g="${g}"]`)?.classList.add('dom-on');
        }
        const el = hud.querySelector('.dom-on');
        if (el) el.style.setProperty('--w', w);
        hud.classList.toggle('dom-gesture', !!el); // el icono se pone rojo mientras reconoce un gesto
        lastGesture = g; lastW = w;
    }

    // Al activarse (o con 3 dedos / tocando el icono) se muestra el mensaje 3 s y luego quedan a la vista los gestos
    let guideTimer = null;
    function showGuide() {
        if (!hud || !ready) return;
        clearTimeout(guideTimer); clearTimeout(toastTimer);
        introOn = true;
        leadEl.hidden = false;
        leadEl.textContent = L('AHORA TE PUEDO VER', 'NOW I CAN SEE YOU');
        resEl.textContent = L('A CONTINUACIÓN TE MUESTRO LOS GESTOS DISPONIBLES PARA NAVEGAR', 'NEXT, HERE ARE THE GESTURES YOU CAN USE TO NAVIGATE');
        hud.classList.add('dom-msg-on');
        guideTimer = setTimeout(() => { introOn = false; hud?.classList.remove('dom-msg-on'); }, 3000);
    }

    async function start(id) {
        try {
            // El detector se descarga mientras el usuario responde al permiso de cámara (en paralelo)
            const model = loadLandmarker();
            model.catch(() => {});
            say(L('Pidiendo permiso de cámara…', 'Asking for camera permission…'));
            // 480x360 a 30 fps es de sobra para la mano y es mucho más ligero que 640x480
            const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 30, max: 30 } } });
            if (id !== session) return s.getTracks().forEach(t => t.stop());
            stream = s; video.srcObject = s; await video.play();
            say(L('Cargando detector de manos…', 'Loading hand detector…'));
            await model;
            if (id !== session) return;
            ready = true;
            showGuide();
            nextRun = 0; inferMs = 0;
            // Un worker marca el ritmo: requestAnimationFrame se detiene en pestañas ocultas.
            // El loop descarta los avisos que lleguen antes de tiempo, así no se acumulan.
            ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 20)'])));
            ticker.onmessage = () => loop(id);
        } catch (e) {
            console.error('Dominio:', e);
            if (id !== session) return;
            stopCamera(); active = false;
            say(e.name === 'NotAllowedError' ? L('Permiso de cámara denegado', 'Camera permission denied')
                : e.name === 'NotFoundError' ? L('No encuentro una cámara', 'No camera found')
                : L('No se pudo iniciar: ', 'Could not start: ') + e.message);
        }
    }

    const supported = () => !!navigator.mediaDevices?.getUserMedia;
    let ticker = null;
    function stopCamera() { ticker?.terminate(); ticker = null; stream?.getTracks().forEach(t => t.stop()); stream = null; if (video) video.srcObject = null; }

    function activate() {
        if (active) return true;
        if (!supported()) return false;
        active = true; reset(); lastTime = -1; handFrames = 0;
        if (typeof closeAira === 'function') closeAira();
        buildHud();
        document.addEventListener('keydown', onEsc);
        start(++session);
        return true;
    }

    const onEsc = e => { if (e.key === 'Escape') deactivate(); };
    function deactivate() { document.removeEventListener('keydown', onEsc); clearTimeout(guideTimer); clearInterval(placeTimer); active = false; session++; stopCamera(); hideCursor(); unselect(); hud?.remove(); hud = null; resEl = leadEl = video = null; lastHand = null; ready = false; introOn = false; clearTimeout(toastTimer); }

    // Si cambia el idioma con la cámara activa, se vuelve a pintar la guía
    document.addEventListener('languageChanged', buildLabels);

    const isActivation = text => /expansi[oó]n de dominio|domain expansion/i.test(text);

    // isActive es siempre false para el chat: Monika sigue respondiendo normal con la cámara encendida
    return { activate, deactivate, isActivation, supported, detect, reset, isActive: () => false };
})();

window.DominioExpansion = DominioExpansion;
