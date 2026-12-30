navigator.serviceWorker.onmessage=e=>{if(e.data==='key')e.ports[0].postMessage(window.top.readKey?.()||null)};
