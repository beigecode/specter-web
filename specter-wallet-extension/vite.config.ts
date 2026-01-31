import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Service worker polyfills - injected at the very start of background.js
const SW_POLYFILLS = `
(function() {
  // Polyfill window
  if (typeof window === 'undefined') {
    self.window = self;
  }
  
  // Create a mock HTMLCollection
  function createMockCollection() {
    var arr = [];
    arr.item = function(i) { return arr[i] || null; };
    arr.namedItem = function() { return null; };
    return arr;
  }
  
  // Create a mock element
  function createMockElement(tagName) {
    return { 
      tagName: tagName || 'DIV',
      nodeName: tagName || 'DIV',
      nodeType: 1,
      sheet: null, 
      appendChild: function(c) { return c; }, 
      removeChild: function(c) { return c; },
      insertBefore: function(n, r) { return n; },
      replaceChild: function(n, o) { return o; },
      cloneNode: function() { return createMockElement(tagName); },
      setAttribute: function(){}, 
      getAttribute: function(){ return null; },
      hasAttribute: function() { return false; },
      removeAttribute: function() {},
      style: { cssText: '', getPropertyValue: function(){ return ''; }, setProperty: function(){}, removeProperty: function(){} },
      classList: { add: function(){}, remove: function(){}, toggle: function(){}, contains: function(){ return false; } },
      innerHTML: '',
      outerHTML: '',
      textContent: '',
      innerText: '',
      children: createMockCollection(),
      childNodes: createMockCollection(),
      parentNode: null,
      parentElement: null,
      firstChild: null,
      lastChild: null,
      nextSibling: null,
      previousSibling: null,
      ownerDocument: null,
      addEventListener: function(){},
      removeEventListener: function(){},
      dispatchEvent: function(){ return true; },
      getBoundingClientRect: function(){ return { top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0 }; },
      contains: function(){ return false; },
      matches: function(){ return false; },
      querySelector: function(){ return null; },
      querySelectorAll: function(){ return createMockCollection(); },
      getElementsByTagName: function(){ return createMockCollection(); },
      getElementsByClassName: function(){ return createMockCollection(); },
      focus: function(){},
      blur: function(){}
    };
  }
  
  // Polyfill document
  if (typeof document === 'undefined') {
    var mockHead = createMockElement('HEAD');
    var mockBody = createMockElement('BODY');
    var mockDocumentElement = createMockElement('HTML');
    mockDocumentElement.style = { cssText: '' };
    
    self.document = {
      nodeType: 9,
      createElement: function(tag) { return createMockElement(tag ? tag.toUpperCase() : 'DIV'); },
      createElementNS: function(ns, tag) { return createMockElement(tag ? tag.toUpperCase() : 'DIV'); },
      createTextNode: function(text) { return { nodeType: 3, textContent: text, data: text }; },
      createComment: function(text) { return { nodeType: 8, textContent: text, data: text }; },
      createDocumentFragment: function() { return createMockElement('FRAGMENT'); },
      head: mockHead,
      body: mockBody,
      documentElement: mockDocumentElement,
      getElementById: function() { return null; },
      getElementsByTagName: function(tag) { 
        if (tag === 'head') return [mockHead];
        if (tag === 'body') return [mockBody];
        if (tag === 'html') return [mockDocumentElement];
        return createMockCollection(); 
      },
      getElementsByClassName: function() { return createMockCollection(); },
      getElementsByName: function() { return createMockCollection(); },
      querySelector: function() { return null; },
      querySelectorAll: function() { return createMockCollection(); },
      addEventListener: function() {},
      removeEventListener: function() {},
      dispatchEvent: function() { return true; },
      createEvent: function(type) { 
        return { 
          type: type,
          initEvent: function(){},
          initCustomEvent: function(){},
          preventDefault: function(){},
          stopPropagation: function(){}
        }; 
      },
      cookie: '',
      readyState: 'complete',
      visibilityState: 'visible',
      hidden: false,
      location: self.location || { href: '', protocol: 'chrome-extension:', host: '', hostname: '', pathname: '', search: '', hash: '' },
      URL: '',
      domain: '',
      referrer: '',
      title: '',
      activeElement: null,
      defaultView: self.window,
      implementation: {
        createHTMLDocument: function() { return self.document; },
        hasFeature: function() { return false; }
      },
      adoptNode: function(n) { return n; },
      importNode: function(n) { return n; },
      write: function(){},
      writeln: function(){},
      open: function(){},
      close: function(){},
      hasFocus: function() { return true; }
    };
  }
  
  // Polyfill process
  if (typeof process === 'undefined') {
    self.process = { 
      env: { NODE_ENV: 'production' }, 
      browser: true, 
      version: 'v16.0.0',
      versions: { node: '16.0.0' },
      nextTick: function(fn) { Promise.resolve().then(fn); },
      cwd: function() { return '/'; },
      platform: 'browser',
      argv: []
    };
  }
  
  // Polyfill navigator if missing
  if (typeof navigator === 'undefined') {
    self.navigator = { 
      userAgent: 'Mozilla/5.0 Chrome Extension',
      language: 'en-US',
      languages: ['en-US'],
      platform: 'MacIntel',
      vendor: 'Google Inc.',
      onLine: true
    };
  }
  
  // Polyfill location if missing
  if (typeof location === 'undefined') {
    self.location = {
      href: 'chrome-extension://extension-id/',
      protocol: 'chrome-extension:',
      host: 'extension-id',
      hostname: 'extension-id',
      port: '',
      pathname: '/',
      search: '',
      hash: '',
      origin: 'chrome-extension://extension-id'
    };
  }
  
  console.log('Specter Wallet SW polyfills applied');
})();
`;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      // Node.js polyfills for browser
      buffer: 'buffer',
      stream: 'stream-browserify',
      crypto: 'crypto-browserify',
      events: 'events',
    },
  },
  build: {
    outDir: 'dist',
    target: 'esnext',
    minify: false, // Easier debugging
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.ts'),
        inpage: resolve(__dirname, 'src/inpage.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // Keep inpage.js as exact filename (no hash)
          if (chunkInfo.name === 'inpage') {
            return 'inpage.js';
          }
          return '[name].js';
        },
        chunkFileNames: 'chunks/[name].[hash].js',
        assetFileNames: 'assets/[name].[ext]',
        // Inject polyfills at the start of background.js
        banner: (chunk) => {
          if (chunk.name === 'background') {
            return SW_POLYFILLS;
          }
          return '';
        },
        inlineDynamicImports: false,
      },
    },
  },
  define: {
    'process.env': {},
    global: 'globalThis',
  },
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: 'globalThis',
      },
    },
  },
});
