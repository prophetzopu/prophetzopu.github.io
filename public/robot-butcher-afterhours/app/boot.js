function loadClassicScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
        document.head.appendChild(script);
    });
}
async function boot() {
    const vendorBase = new URL('../vendor/', import.meta.url);
    await loadClassicScript(new URL('react.production.min.js', vendorBase).href);
    await loadClassicScript(new URL('react-dom.production.min.js', vendorBase).href);
    await loadClassicScript(new URL('ink-full.js', vendorBase).href);
    await import('./main.js');
}
boot().catch((err) => {
    console.error('Failed to boot Cleaver to Clover: Afterhours', err);
    const root = document.getElementById('root');
    if (root) {
        const screen = document.createElement('div');
        screen.className = 'boot-screen';
        const card = document.createElement('div');
        card.className = 'boot-card';
        const heading = document.createElement('h2');
        heading.textContent = '⚠ Failed to Boot';
        const msg = document.createElement('p');
        msg.textContent = err instanceof Error ? err.message : String(err);
        card.append(heading, msg);
        screen.appendChild(card);
        root.replaceChildren(screen);
    }
});
export {};
