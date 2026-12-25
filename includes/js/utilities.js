// Shared functions used by both index.html and exploit.html.

function sleep(ms) {
    ms = ms || 0;
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

// Taken from Feyzee61's ps4jb
// Pass isModule=true only for ES module scripts (.mjs).
function getScript(source, isModule, devMode) {
    return new Promise(function (resolve, reject) {
        var gs = document.createElement('script');
        gs.src = source;
        gs.type = isModule ? 'module' : 'text/javascript';
        gs.async = false;
        gs.onload = function () { resolve(); };
        gs.onerror = function () { reject(new Error('Script load failed: ' + source)); };
        document.body.appendChild(gs);
        if (devMode) log('[Debug] Script loaded as ' + gs.type + '; ' + source, "grey");
    });
}

// Taken from Feyzee61's ps4jb
// Loads a script and waits for it to signal readiness via window.script_loaded.
// The BadHoist exploit sets window.script_loaded = 1 when it is ready.
function loadScript(script_js, isModule, devMode) {
    window.script_loaded = 0;
    return getScript(script_js, isModule, devMode).then(function () {
        return new Promise(function (resolve) {
            function waitForLoad() {
                if (window.script_loaded >= 1) {
                    resolve();
                } else {
                    setTimeout(waitForLoad, 50);
                }
            }
            waitForLoad();
        });
    });
}

function isHttps() {
    return window.location.protocol === 'https:';
}

// Works in both index.html and exploit.html
function log(message, color, consoleEl) {
    var consoleEl = consoleEl ? consoleEl : ui.consoleElement;
    var consoleEl = (typeof ui !== 'undefined' && ui.consoleElement)
        ? ui.consoleElement
        : document.getElementById('console');

    if (typeof user !== 'undefined' && user.clearLog && consoleEl) {
        consoleEl.textContent = '';
        user.clearLog = false;
    }
    if (!consoleEl) return;

    var span = document.createElement('span');
    // break text into a new line to keep it visible
    span.style.whiteSpace = "pre-wrap";
    span.textContent = message + '\n';
    if (color) span.style.color = color;
    consoleEl.appendChild(span);
}

function getReloadAfterJbValue() {
    return storage.getBoolean('reloadAfterJb', reloadAfterJb);
}

/**
 * Increment jailbreak attempt/success counters in storage and update the UI.
 * @param {boolean} attempt   - true when a new jailbreak attempt starts.
 * @param {boolean} isSuccess - true when the jailbreak succeeds.
 * Passing both false refreshes the UI display without changing stored counts.
 */
function updateJbStats(attempt, isSuccess, revert) {
    var total = storage.getNumber('jbTotal', 0);
    var success = storage.getNumber('jbSuccess', 0);

    if (revert) {
        total--;
        storage.set('jbTotal', total);
        return;
    }

    if (attempt) {
        total++;
        storage.set('jbTotal', total);
    }
    if (isSuccess) {
        success++;
        storage.set('jbSuccess', success);
    }

    if (typeof ui !== 'undefined' && ui.successRateText && window.lang) {
        var rate = total > 0 ? ((success / total) * 100).toFixed(0) : '0';
        var displayRate = total > 0 ? rate + '%' : '-';
        ui.successRateText.textContent =
            (window.lang.successRate || 'Success Rate: ') + displayRate + ' (' + success + '/' + total + ')';
    }
}

// OMARKOXE voice feedback.
// WebKit may block sound until the visitor explicitly enables it with a real click.
// The enable button plays a short test so the visitor can confirm audio works.
(function () {
    var audioPath = './includes/audio/omarkoxe-jailbroken.mp4';

    function getVoiceAudio() {
        if (!window.__omarKoxeVoiceAudio) {
            window.__omarKoxeVoiceAudio = document.createElement('video');
            window.__omarKoxeVoiceAudio.preload = 'auto';
            window.__omarKoxeVoiceAudio.src = audioPath;
            window.__omarKoxeVoiceAudio.playsInline = true;
            window.__omarKoxeVoiceAudio.setAttribute('playsinline', '');
            window.__omarKoxeVoiceAudio.style.cssText = 'position:fixed;width:1px;height:1px;left:-10px;top:-10px;opacity:0;pointer-events:none;';
            document.body.appendChild(window.__omarKoxeVoiceAudio);
            window.__omarKoxeVoiceAudio.volume = 1;
        }
        return window.__omarKoxeVoiceAudio;
    }

    function setVoiceButtonText(text) {
        var button = document.getElementById('omarKoxeVoiceEnable');
        if (button) button.textContent = text;
    }

    function playVoiceFromUserClick() {
        var audio = getVoiceAudio();
        try { audio.pause(); audio.currentTime = 0; } catch (e) {}
        var result;
        try {
            // This call is made directly inside the trusted click handler.
            result = audio.play();
        } catch (err) {
            setVoiceButtonText('Enable voice - tap to retry');
            console.warn('OMARKOXE voice test failed:', err);
            return;
        }
        if (result && typeof result.then === 'function') {
            result.then(function () {
                window.__omarKoxeVoiceEnabled = true;
                setVoiceButtonText('OMARKOXE voice enabled ✓');
            }).catch(function (err) {
                window.__omarKoxeVoiceEnabled = false;
                setVoiceButtonText('Enable voice - tap to retry');
                console.warn('OMARKOXE voice was blocked:', err);
            });
        } else {
            window.__omarKoxeVoiceEnabled = true;
            setVoiceButtonText('OMARKOXE voice enabled ✓');
        }
    }

    function installVoiceButton() {
        if (!document.body || document.getElementById('omarKoxeVoiceEnable')) return;
        var button = document.createElement('button');
        button.id = 'omarKoxeVoiceEnable';
        button.type = 'button';
        button.textContent = 'Enable OMARKOXE voice';
        button.setAttribute('aria-label', 'Enable and test OMARKOXE voice');
        button.style.cssText = [
            'position:fixed',
            'right:14px',
            'bottom:14px',
            'z-index:2147483000',
            'padding:10px 14px',
            'border:1px solid #c9a64b',
            'border-radius:8px',
            'background:rgba(12,12,12,.94)',
            'color:#e7c568',
            'font:600 13px Arial,sans-serif',
            'box-shadow:0 0 14px rgba(201,166,75,.35)',
            'cursor:pointer'
        ].join(';');
        button.addEventListener('click', playVoiceFromUserClick, false);
        document.body.appendChild(button);
    }

    function startVoiceWhenPageOpens() {
        installVoiceButton();
        var audio = getVoiceAudio();
        try {
            audio.load();
            var result = audio.play();
            if (result && typeof result.then === 'function') {
                result.then(function () {
                    window.__omarKoxeVoicePlayedOnOpen = true;
                    window.__omarKoxeVoiceEnabled = true;
                    setVoiceButtonText('OMARKOXE voice enabled ✓');
                }).catch(function (err) {
                    // PS4 WebKit can block autoplay until a real button press.
                    setVoiceButtonText('Tap to enable OMARKOXE voice');
                    console.warn('OMARKOXE page-open autoplay was blocked:', err);
                });
            }
        } catch (err) {
            setVoiceButtonText('Tap to enable OMARKOXE voice');
            console.warn('OMARKOXE page-open voice failed:', err);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startVoiceWhenPageOpens, { once: true });
    } else {
        startVoiceWhenPageOpens();
    }

    // Called after a successful jailbreak. If page-open playback already worked,
    // granted by the button, replay the voice; otherwise attempt once and let
    // the button provide a user-gesture fallback if WebKit blocks autoplay.
    window.playOmarKoxeVoice = function (forceReplay) {
        if (window.__omarKoxeVoicePlayedOnOpen && !forceReplay) return;
        var audio = getVoiceAudio();
        try { audio.pause(); audio.currentTime = 0; } catch (e) {}
        try {
            var result = audio.play();
            if (result && typeof result.catch === 'function') {
                result.catch(function (err) {
                    console.warn('OMARKOXE success voice could not autoplay:', err);
                    setVoiceButtonText('Tap to enable OMARKOXE voice');
                });
            }
        } catch (err) {
            console.warn('OMARKOXE success voice failed:', err);
            setVoiceButtonText('Tap to enable OMARKOXE voice');
        }
    };
})();

// Called by exploit implementations after a successful jailbreak.
function jailbreakSuccess(statusMessage) {
    // Start the already-preloaded voice immediately before revealing the final screen.
    // This minimizes the visible/audio gap; actual output timing still depends on WebKit decoding.
    if (typeof window.playOmarKoxeVoice === 'function') {
        window.playOmarKoxeVoice(true);
    }
    if (document && document.body) document.body.classList.add('ok-jailbroken');
    try { sessionStorage.setItem('okJailbrokenView', '1'); } catch (e) {}
    var isBinLoader = storage.session.getBoolean('binloader', false);
    if (storage.session.getBoolean('jailbreakNow', true)) {
        storage.session.remove('jailbreakNow');
    }
    storage.session.remove('autoJbRetry');
    storage.session.remove('payload_path');
    storage.session.remove('binloader');

    updateJbStats(0, 1);

    if (getReloadAfterJbValue() && !isBinLoader) {
        setTimeout(function () { window.location.href = mainPage; }, 5000);
    }

    if (typeof ui !== 'undefined' && ui.exploitState) {
        ui.exploitState.textContent = statusMessage
            || (window.lang && window.lang.jailbreakSuccess)
            || 'Jailbreak successful!';
    } else {
        var stateEl = document.getElementById('state');
        if (stateEl && statusMessage) {
            stateEl.textContent = statusMessage;
        }
    }
}

function isLocalIP(ip) {
    if (ip === 'localhost' || ip === '::1' || ip === '::ffff:127.0.0.1') {
        return true;
    }
    return /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(ip);
}

/**
 * Sets the .hidden class to an element.
 * @param {string} id   - the element ID to hide/show
 * @param {boolean} show - true to show, false to hide. otherwise toggle.
 */
function toggleVisibility(id, show) {
    var el = document.getElementById(id);
    if (devMode) console.info('[Debug] toggleVisibility: ' + id + ' -> ' + show, "grey");

    if (!el) {
        if (devMode) console.warn('[Debug] toggleVisibility: Element not found: ' + id, "grey");
        return;
    }

    if (show === undefined) {
        el.classList.toggle('hidden');
    } else if (show) {
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}