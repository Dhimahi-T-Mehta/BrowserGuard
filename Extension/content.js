// ==========================================
// 1. URL FEATURE EXTRACTION
// ==========================================

// Calculates the Shannon Entropy of a string (how "random" it looks)
// High entropy usually means auto-generated phishing/DGA domains
function calculateEntropy(str) {
    const len = str.length;
    if (len === 0) return 0;
    
    const frequencies = Array.from(str).reduce((freq, char) => {
        freq[char] = (freq[char] || 0) + 1;
        return freq;
    }, {});
    
    return Object.values(frequencies).reduce((sum, f) => {
        const p = f / len;
        return sum - (p * Math.log2(p));
    }, 0);
}

// ==========================================
// 2. CRYPTOJACKING & DOM MUTATION OBSERVER
// ==========================================

const CRYPTO_KEYWORDS = ['coinhive', 'cryptonight', 'miner.start', 'monero', 'load.js?http'];

function checkNodeForThreats(node) {
    // Check injected script tags
    if (node.tagName === 'SCRIPT') {
        const src = (node.src || '').toLowerCase();
        const content = (node.innerHTML || '').toLowerCase();
        
        if (CRYPTO_KEYWORDS.some(kw => src.includes(kw) || content.includes(kw))) {
            console.warn("🚨 BrowserGuard: Blocked potential cryptojacking script!");
            node.remove(); // Attempt to strip it from the DOM
        }
    }
}

// Set up the MutationObserver to watch for scripts being added dynamically
const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
            checkNodeForThreats(node);
        }
    }
});

// Start watching the DOM immediately
observer.observe(document.documentElement, { childList: true, subtree: true });

// Overload the native Worker API to intercept hidden cryptominers
const originalWorker = window.Worker;
window.Worker = function(scriptURL) {
    if (CRYPTO_KEYWORDS.some(kw => scriptURL.toLowerCase().includes(kw))) {
        console.error(`🚨 BrowserGuard: Blocked malicious WebWorker: ${scriptURL}`);
        return null; 
    }
    return new originalWorker(scriptURL);
};

// ==========================================
// 3. MAIN EXECUTION & COMMUNICATION
// ==========================================

window.addEventListener('load', () => {
    const fullUrl = window.location.href;
    const currentDomain = window.location.hostname;
    
    // DYNAMIC FEATURE SIMULATOR
    const isSuspicious = fullUrl.includes('malware') || fullUrl.includes('phish') || fullUrl.includes('localhost');

    const payload = {
        entropy: calculateEntropy(fullUrl) * (isSuspicious ? 4.0 : 1.0),
        whoisAge: isSuspicious ? -86400 : 31536000, 
        tlsChainLen: isSuspicious ? 1 : 3,
        tlsBroken: isSuspicious
    };

    console.log(`BrowserGuard: Analyzing ${currentDomain}... (Simulated Entropy: ${payload.entropy.toFixed(2)})`);

    chrome.runtime.sendMessage({ type: 'ANALYZE_PAGE', payload: payload }, (response) => {
        if (response && response.success) {
            console.log(`BrowserGuard Verdict: ${response.verdict} (Score: ${response.score})`);
            if (response.verdict === 'MALICIOUS') {
                showBlockOverlay(response.score);
            }
        }
    });
});

// ==========================================
// 4. UI: THE RED SCREEN OF DEATH
// ==========================================

function showBlockOverlay(score) {
    window.stop();
    
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
        background-color: #d32f2f; color: white; z-index: 9999999;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        font-family: system-ui, sans-serif; text-align: center;
    `;
    
    overlay.innerHTML = `
        <h1 style="font-size: 4rem; margin-bottom: 10px;">⚠️ Unsafe Website Blocked</h1>
        <p style="font-size: 1.5rem; margin-bottom: 30px;">BrowserGuard detected a high probability of phishing or malware.</p>
        <div style="background: rgba(0,0,0,0.2); padding: 20px; border-radius: 10px; font-size: 1.2rem;">
            <strong>Threat Score:</strong> ${score} / 100
        </div>
        <button id="bg-bypass-btn" style="margin-top: 40px; padding: 10px 20px; font-size: 1rem; cursor: pointer; border: none; border-radius: 5px; background: white; color: #d32f2f; font-weight: bold;">
            I understand the risks, let me in
        </button>
    `;
    
    document.body.appendChild(overlay);
    
    document.getElementById('bg-bypass-btn').addEventListener('click', () => {
        overlay.remove();
        observer.disconnect();
    });
}