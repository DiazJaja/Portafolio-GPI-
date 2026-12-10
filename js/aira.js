let isAiraOpen = false;
let synth = window.speechSynthesis;
let selectedVoiceEs = null;
let selectedVoiceEn = null;

// ============================================
// CARGA DE VOCES FEMENINAS - Forzado
// ============================================

function loadVoices() {
    const voices = synth.getVoices();
    
    // Nombres femeninos conocidos por idioma (prioridad)
    const femaleNamesEs = [
        'monica', 'paulina', 'sabina', 'helena', 'carmen', 'isabela', 
        'soledad', 'teresa', 'victoria', 'laura', 'ines', 'alba',
        'google español', 'microsoft sabina', 'microsoft helena'
    ];
    
    const femaleNamesEn = [
        'samantha', 'karen', 'tessa', 'moira', 'fiona', 'victoria', 
        'zira', 'hazel', 'susan', 'catherine', 'jenny', 'ava',
        'microsoft zira', 'microsoft hazel', 'google us english',
        'google uk english female', 'english united states'
    ];
    
    // Buscar voz femenina en español
    selectedVoiceEs = voices.find(v => {
        const name = v.name.toLowerCase();
        return femaleNamesEs.some(f => name.includes(f)) && (v.lang.startsWith('es') || v.lang.startsWith('es-'));
    });
    
    // Si no hay femenina, buscar cualquiera en español
    if (!selectedVoiceEs) {
        selectedVoiceEs = voices.find(v => v.lang.startsWith('es') || v.lang.startsWith('es-'));
    }
    
    // Buscar voz femenina en inglés
    selectedVoiceEn = voices.find(v => {
        const name = v.name.toLowerCase();
        return femaleNamesEn.some(f => name.includes(f)) && (v.lang.startsWith('en') || v.lang.startsWith('en-'));
    });
    
    // Si no hay femenina, buscar cualquiera en inglés
    if (!selectedVoiceEn) {
        selectedVoiceEn = voices.find(v => v.lang.startsWith('en') || v.lang.startsWith('en-'));
    }
    
    console.log('Voz ES:', selectedVoiceEs?.name || 'NO ENCONTRADA');
    console.log('Voz EN:', selectedVoiceEn?.name || 'NO ENCONTRADA');
    
    // Log de todas las voces disponibles para debug
    console.log('Todas las voces:');
    voices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
}

if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
}

// ============================================
// VOZ - Solo femenina
// ============================================

function speak(text) {
    if (!synth || getVoicePref() !== 'on') return;

    const utterance = new SpeechSynthesisUtterance(text);
    const lang = getCurrentLang();
    
    utterance.lang = lang === 'es' ? 'es-SV' : 'en-US';
    utterance.rate = lang === 'es' ? 1.0 : 0.95;
    utterance.pitch = 1.15; // Un poco más agudo para sonar más femenino
    utterance.volume = 1.0;
    
    // Forzar voz seleccionada
    const voice = lang === 'es' ? selectedVoiceEs : selectedVoiceEn;
    if (voice) {
        utterance.voice = voice;
        console.log('Hablando con:', voice.name);
    } else {
        console.warn('No hay voz femenina disponible para', lang);
    }

    synth.speak(utterance);
}

// ============================================
// TRADUCCIONES
// ============================================

function getCurrentLang() {
    if (typeof currentLang !== 'undefined') return currentLang;
    if (window.currentLang) return window.currentLang;
    return document.documentElement.lang || 'es';
}

function t(key) {
    const lang = getCurrentLang();
    
    if (typeof translations !== 'undefined' && translations[lang]?.[key]) {
        return translations[lang][key];
    }
    if (window.translations?.[lang]?.[key]) {
        return window.translations[lang][key];
    }
    
    const fallbacks = {
        es: {
            'aira.welcome': '¡Hola! Soy Monika. ¿Te ayudo con algo? Puedo mostrarte el CV, contactos, habilidades o cambiar el idioma. Escribe «expansión de dominio» y navega el portafolio con gestos de tu mano.',
            'aira.online': 'En línea',
            'aira.typing': 'Un momento...',
            'aira.cvOpen': 'Abriendo tu CV...',
            'aira.langEs': 'Listo, español activado',
            'aira.langEn': 'Done, English enabled',
            'aira.goodbye': '¡Nos vemos!',
            'aira.default': 'Mmm, no entendí bien. Prueba con: CV, contactos, habilidades o cambiar idioma.',
            'aira.about': 'Juan Carlos es desarrollador front-end de El Salvador. Trabaja con React, Vue, HTML, CSS y JavaScript. ¡Y yo soy su asistente Monika!',
            'aira.skills': 'Juan Carlos domina: HTML5, CSS3, JavaScript (ES6+), React.js, Vue.js, Bootstrap, Tailwind, Git, GitHub, Laravel, PHP, Node.js, Express, MongoDB y MySQL.',
            'aira.contact': 'MachiNoNezumi2026@gmail.com<br>linkedin.com/in/juan-carlos-díaz-quintanilla-5609b73a9/<br>github.com/DiazJaja<br>+503 7513 6613',
            'aira.navContact': 'Aquí tienes los contactos',
            'aira.navProjects': 'Te llevo a los proyectos',
            'aira.navNexo': 'Te llevo a Contacto',
            'aira.navSkills': 'Estas son sus habilidades',
            'aira.thanks': '¡De nada!',
            'aira.hello': '¡Hola! ¿En qué te ayudo?',
            'aira.called': '¡Dime! Soy Monika. ¿En qué te ayudo?',
            'aira.name': 'Me llamo Monika, soy la asistente virtual de Juan Carlos. ¿En qué te ayudo?'
        },
        en: {
            'aira.welcome': "Hi! I'm Monika. Need help? I can show you the CV, contacts, skills, or change language. Type \"domain expansion\" and browse the portfolio with hand gestures.",
            'aira.online': 'Online',
            'aira.typing': 'One moment...',
            'aira.cvOpen': 'Opening your resume...',
            'aira.langEs': 'Listo, español activado',
            'aira.langEn': 'Done, English enabled',
            'aira.goodbye': 'See you!',
            'aira.default': "Hmm, I didn't get that. Try: CV, contacts, skills, or change language.",
            'aira.about': "Juan Carlos is a front-end developer from El Salvador. He works with React, Vue, HTML, CSS and JavaScript. And I'm his assistant Monika!",
            'aira.skills': "Juan Carlos masters: HTML5, CSS3, JavaScript (ES6+), React.js, Vue.js, Bootstrap, Tailwind, Git, GitHub, Laravel, PHP, Node.js, Express, MongoDB and MySQL.",
            'aira.contact': 'MachiNoNezumi2026@gmail.com<br>linkedin.com/in/juan-carlos-díaz-quintanilla-5609b73a9/<br>github.com/DiazJaja<br>+503 7513 6613',
            'aira.navContact': "Here's the contact info",
            'aira.navProjects': 'Taking you to the projects',
            'aira.navNexo': 'Taking you to Contact',
            'aira.navSkills': 'Here are his skills',
            'aira.thanks': "You're welcome!",
            'aira.hello': 'Hi there! How can I help?',
            'aira.called': "Yes? I'm Monika. How can I help?",
            'aira.name': "My name is Monika, I'm Juan Carlos's virtual assistant. How can I help?"
        }
    };
    
    return fallbacks[lang]?.[key] || key;
}

// ============================================
// INTENCIONES
// ============================================

function detectIntent(text) {
    const t = text.toLowerCase().trim();
    const lang = getCurrentLang();
    
    if (typeof DominioExpansion !== 'undefined' && DominioExpansion.isActivation(t)) return 'domain';
    
    if (/modo oscuro|tema oscuro|dark mode|dark theme|modo claro|tema claro|light mode|light theme/.test(t)) return 'theme';
    
    if (lang === 'es') {
        if (/\bcv\b|currículum|curriculum|resume|hoja de vida|experiencia laboral/.test(t)) return 'cv';
        if (/proyectos|portafolio|portfolio|trabajos|projects/.test(t)) return 'projects';
        if (/certifica|certificate|diploma/.test(t)) return 'certs';
        if (/\bnexo\b|bit[aá]cora|\bblog\b/.test(t)) return 'nexo';
        if (/idioma|lenguaje|traducir|translate|cambiar idioma|change language|español|inglés|english|spanish/.test(t)) return 'language';
        if (/contacto|contact|email|correo|whatsapp|teléfono|llamar|escribir|redes|linkedin|github|mensaje|escríbele|comunicar/.test(t)) return 'contact';
        if (/habilidad|skill|tecnología|technology|stack|qué sabes|experiencia|conocimientos|tech|tecnologías|herramientas|lenguajes|frameworks|qué usa|domina|maneja|programa/.test(t)) return 'skills';
        if (/cómo te llamas|como te llamas|tu nombre|cuál es tu nombre|cual es tu nombre/.test(t)) return 'name';
        if (/sobre|about|quién eres|quién es|presentate|presentación|cuéntame|biografía|perfil|qué hace|a qué se dedica|desarrollador/.test(t)) return 'about';
        if (/cerrar|close|adiós|bye|hasta luego|chao|goodbye|nos vemos|salir|irme|me voy|terminar|eso es todo|nada más/.test(t)) return 'close';
        if (/hola|buenos|buenas|hey|qué tal|saludos/.test(t)) return 'hello';
        if (/gracias|thank|thanks/.test(t)) return 'thanks';
    } else {
        if (/\bcv\b|resume|curriculum|work history|job experience|show cv|my cv|open cv|view cv/.test(t)) return 'cv';
        if (/projects|portfolio|my work|\bworks\b/.test(t)) return 'projects';
        if (/certifica|certificate|diploma/.test(t)) return 'certs';
        if (/\bnexo\b|\bblog\b|journal/.test(t)) return 'nexo';
        if (/language|translate|change language|switch language|spanish|english|español|inglés|castellano/.test(t)) return 'language';
        if (/contact|email|write|call|phone|whatsapp|reach|touch|linkedin|github|message|send|social/.test(t)) return 'contact';
        if (/skills|technologies|tech|stack|what.*know|experience|knowledge|tools|languages|frameworks|what.*uses|specialties|programming|developer/.test(t)) return 'skills';
        if (/what.*your name|your name|what.*you called|what.*call you/.test(t)) return 'name';
        if (/about|who is|who are you|introduce|tell me|biography|profile|what.*do|background|developer/.test(t)) return 'about';
        if (/close|bye|goodbye|see you|exit|leave|finish|end|turn off|shut down|that.*all|i.*done/.test(t)) return 'close';
        if (/hi|hello|hey|good morning|good afternoon|what.*up/.test(t)) return 'hello';
        if (/thank|thanks/.test(t)) return 'thanks';
    }
    
    // Responde cuando la llaman por su nombre
    if (/\bm[oó]nika\b/.test(t)) return 'called';
    
    return null;
}

// ============================================
// EJECUTAR COMANDOS
// ============================================

function processCommand(text) {
    if (typeof DominioExpansion !== 'undefined' && DominioExpansion.isActive()) {
        DominioExpansion.handleText(text);
        return;
    }
    const pref = detectVoicePref(text);
    if (pref) {
        setVoicePref(pref);
        return;
    }
    showTyping();
    
    setTimeout(() => {
        hideTyping();
        
        const intent = detectIntent(text);
        
        switch (intent) {
            case 'domain': {
                const ok = DominioExpansion.activate();
                const msg = ok
                    ? (getCurrentLang() === 'es' ? 'Expansión de dominio activada. Permite la cámara y muestra tu mano.' : 'Domain expansion activated. Allow the camera and show your hand.')
                    : (getCurrentLang() === 'es' ? 'No puedo usar la cámara aquí. Abre el sitio con HTTPS o localhost.' : 'I cannot use the camera here. Open the site over HTTPS or localhost.');
                addMessage(msg, 'aira', 'friendly');
                break;
            }
            case 'cv':
                addMessage(t('aira.cvOpen'), 'aira', 'friendly');
                setTimeout(openCV, 800);
                break;
                
            case 'theme': {
                const dark = /oscuro|dark/.test(text.toLowerCase());
                if (typeof Theme !== 'undefined') Theme.set(dark ? 'dark' : 'light');
                const msg = getCurrentLang() === 'es' ? (dark ? 'Modo oscuro activado' : 'Modo claro activado') : (dark ? 'Dark mode on' : 'Light mode on');
                addMessage(msg, 'aira', 'happy');
                break;
            }

            case 'projects':
            case 'nexo': {
                const key = intent === 'projects' ? 'aira.navProjects' : 'aira.navNexo';
                addMessage(t(key), 'aira', 'friendly');
                setTimeout(() => {
                    closeAira();
                    if (typeof Navigation !== 'undefined') {
                        intent === 'projects' ? Navigation.goToProjects() : Navigation.goToNexo();
                    }
                }, 900);
                break;
            }

            case 'certs':
                addMessage(Translations[getCurrentLang()]['aira.navCerts'], 'aira', 'friendly');
                setTimeout(() => { closeAira(); Navigation.switchScreen(Navigation.currentScreen, 'certs'); }, 900);
                break;

            case 'language': {
                const wantsEn = /ingl[eé]s|english/.test(text);
                const wantsEs = /espa[nñ]ol|spanish|castellano/.test(text);
                // si menciona ambos ("de español a inglés") gana el último
                const target = (wantsEn && wantsEs)
                    ? (Math.max(text.search(/ingl[eé]s|english/), 0) > Math.max(text.search(/espa[nñ]ol|spanish|castellano/), 0) ? 'en' : 'es')
                    : wantsEn ? 'en' : wantsEs ? 'es' : null;
                setLanguage(target || (getCurrentLang() === 'es' ? 'en' : 'es'));
                break;
            }
                break;
                
            case 'contact':
                addMessage(t('aira.navContact'), 'aira', 'friendly');
                setTimeout(() => addMessage(t('aira.contact'), 'aira', 'helpful'), 500);
                break;
                
            case 'skills':
                addMessage(t('aira.navSkills'), 'aira', 'friendly');
                setTimeout(() => addMessage(t('aira.skills'), 'aira', 'professional'), 500);
                break;
                
            case 'about':
                addMessage(t('aira.about'), 'aira', 'friendly');
                break;
                
            case 'close':
                addMessage(t('aira.goodbye'), 'aira', 'warm');
                setTimeout(closeAira, 1500);
                break;
                
            case 'hello':
                addMessage(t('aira.hello'), 'aira', 'friendly');
                break;

            case 'name':
                addMessage(t('aira.name'), 'aira', 'friendly');
                break;

            case 'called':
                addMessage(t('aira.called'), 'aira', 'friendly');
                break;
                
            case 'thanks':
                addMessage(t('aira.thanks'), 'aira', 'happy');
                break;
                
            default:
                addMessage(t('aira.default'), 'aira', 'thoughtful');
        }
    }, 400 + Math.random() * 200);
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function openCV() {
    const currentLang = getCurrentLang();
    const cvFile = currentLang === 'en' ? 'assets/cv/EN.pdf' : 'assets/cv/ES.pdf';
    window.open(cvFile, '_blank');
}

function setLanguage(next) {
    if (next === getCurrentLang()) {
        const same = next === 'es' ? 'Ya está en español' : 'Already in English';
        addMessage(same, 'aira', 'friendly');
        return;
    }

    document.documentElement.setAttribute('lang', next);
    localStorage.setItem('lang', next);

    if (typeof currentLang !== 'undefined') currentLang = next;
    if (window.currentLang) window.currentLang = next;

    document.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: next } }));

    const msg = next === 'es' ? t('aira.langEs') : t('aira.langEn');
    addMessage(msg, 'aira', 'happy');


    const input = document.getElementById('aira-chat-input');
    if (input) {
        input.placeholder = next === 'es' ? 'Escribe tu mensaje...' : 'Type your message...';
    }
}

function toggleLanguage() {
    setLanguage(getCurrentLang() === 'es' ? 'en' : 'es');
}

// ============================================
// PREFERENCIA: OÍR O SOLO LEER
// ============================================

let voicePref = null;
try { voicePref = localStorage.getItem('airaVoice'); } catch (e) {}

function getVoicePref() { return voicePref; }

function setVoicePref(value) {
    voicePref = value;
    try { localStorage.setItem('airaVoice', value); } catch (e) {}
    if (synth) synth.cancel();
    document.querySelectorAll('.aira-choice').forEach(el => el.remove());
    const es = getCurrentLang() === 'es';
    addMessage(value === 'on'
        ? (es ? 'Perfecto, te hablaré. ¿En qué te ayudo?' : 'Great, I will talk to you. How can I help?')
        : (es ? 'Perfecto, solo texto. ¿En qué te ayudo?' : 'Great, text only. How can I help?'), 'aira', 'happy');
}

function detectVoicePref(text) {
    if (/solo (texto|leer)|leerte|\bleer\b|sin voz|silencio|text only|\bread\b|\bmute\b/i.test(text)) return 'off';
    if (/o[ií]rte|\bo[ií]r\b|escucharte|con voz|activa.*voz|hear you|\bhear\b|with voice/i.test(text)) return 'on';
    return null;
}

function askVoicePref() {
    const es = getCurrentLang() === 'es';
    addMessage(es
        ? 'Hola, soy Monika. Te muestro el CV, proyectos, certificaciones y contacto de Juan Carlos. ¿Quieres oírme o solo leerme?'
        : 'Hi, I am Monika. I can show you Juan Carlos\'s CV, projects, certifications and contact. Do you want to hear me or just read me?', 'aira', 'friendly');
    const box = document.createElement('div');
    box.className = 'aira-choice';
    box.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px';
    [['on', es ? 'Quiero oírte' : 'Hear you'], ['off', es ? 'Solo leer' : 'Just read']].forEach(([value, label]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.style.cssText = 'padding:8px 14px;border-radius:20px;border:1px solid var(--color-primary);background:var(--color-primary);color:#fff;font:600 .8rem var(--font-family);cursor:pointer';
        btn.addEventListener('click', () => setVoicePref(value));
        box.appendChild(btn);
    });
    document.getElementById('aira-chat-messages').appendChild(box);
}

function openAira() {
    const overlay = document.getElementById('airaOverlay');
    if (!overlay) return;
    overlay.classList.add('active');
    isAiraOpen = true;

    const messagesContainer = document.getElementById('aira-chat-messages');
    if (messagesContainer && messagesContainer.children.length === 0) {
        setTimeout(() => {
            if (!getVoicePref()) askVoicePref();
            else addMessage(t('aira.welcome'), 'aira', 'friendly');
        }, 300);
    }

    const input = document.getElementById('aira-chat-input');
    if (input) input.focus();
}

function closeAira(event) {
    // Si la persona cierra tocando fuera, deja de hablar
    if (synth && event?.target?.id === 'airaOverlay') synth.cancel();
    if (event && event.target && event.target.id === 'airaOverlay') {
        document.getElementById('airaOverlay').classList.remove('active');
        isAiraOpen = false;
        return;
    }

    const overlay = document.getElementById('airaOverlay');
    if (overlay) overlay.classList.remove('active');
    isAiraOpen = false;
}

function setStatus(type, text) {
    const statusText = document.getElementById('aira-status-text');
    if (statusText) statusText.textContent = text;
}

function addMessage(text, sender, emotion = '') {
    const container = document.getElementById('aira-chat-messages');
    if (!container) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `aira-message ${sender} ${emotion}`;

    const bubble = document.createElement('div');
    bubble.className = 'aira-bubble';
    bubble.innerHTML = text.replace(/\n/g, '<br>');

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    messageDiv.appendChild(bubble);
    messageDiv.appendChild(time);
    container.appendChild(messageDiv);

    container.scrollTop = container.scrollHeight;

    if (sender === 'aira') {
        // Sin etiquetas ni emojis para que la voz no los lea
        speak(bubble.textContent.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F]/gu, ''));
    } else if (synth) {
        synth.cancel();
    }
}

function showTyping() {
    const typing = document.getElementById('aira-typing');
    if (typing) typing.style.display = 'flex';
    setStatus('typing', t('aira.typing'));
}

function hideTyping() {
    const typing = document.getElementById('aira-typing');
    if (typing) typing.style.display = 'none';
    setStatus('online', t('aira.online'));
}

function sendChatMessage() {
    const input = document.getElementById('aira-chat-input');
    if (!input) return;
    const text = input.value.trim();

    if (!text) return;

    addMessage(text, 'user');
    input.value = '';
    input.placeholder = getCurrentLang() === 'es' ? 'Escribe tu mensaje...' : 'Type your message...';
    processCommand(text.toLowerCase());
}

function handleChatKeypress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    const savedLang = localStorage.getItem('lang');
    if (savedLang) {
        document.documentElement.setAttribute('lang', savedLang);
        if (typeof currentLang !== 'undefined') currentLang = savedLang;
        if (window.currentLang) window.currentLang = savedLang;
    }
    
    if (synth) {
        setTimeout(loadVoices, 300);
    }
});