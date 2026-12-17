/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([
  {
    "url": "sw-notifications.js",
    "revision": "465aaca6f0a80b8b6c9da700af040815"
  },
  {
    "url": "registerSW.js",
    "revision": "402b66900e731ca748771b6fc5e7a068"
  },
  {
    "url": "pwa-maskable-512x512.png",
    "revision": "876d53990aa14faea82d15b2fcaf4d3b"
  },
  {
    "url": "pwa-512x512.png",
    "revision": "2b0d6676e1e055e8a1e8f9c12a5aa221"
  },
  {
    "url": "pwa-192x192.png",
    "revision": "4e770538c7bf93c1d96a784b33885e43"
  },
  {
    "url": "index.html",
    "revision": "24e1e5396db8f802055f1617a8236a3d"
  },
  {
    "url": "firebase-messaging-sw.js",
    "revision": "9327b398507f31c1625a572cf451a00f"
  },
  {
    "url": "apple-touch-icon.png",
    "revision": "9472e0381afa836fd16ff43d485d5155"
  },
  {
    "url": "favicon.ico",
    "revision": "3feb31cab59668e5a8d3a92330e6cd6e"
  },
  {
    "url": "js/counter.js",
    "revision": "7d436f79e4c3ac8d732144d8588cb9db"
  },
  {
    "url": "css/styles.css",
    "revision": "c20b226646df833f2fdee50d1ea926f4"
  },
  {
    "url": "css/premium-theme.css",
    "revision": "35941906815eae6c7818fd9f26f018f4"
  },
  {
    "url": "branding/counter/apple-touch-icon.png",
    "revision": "9472e0381afa836fd16ff43d485d5155"
  },
  {
    "url": "branding/counter/counter-icon-192.png",
    "revision": "4e770538c7bf93c1d96a784b33885e43"
  },
  {
    "url": "branding/counter/counter-icon-512.png",
    "revision": "2b0d6676e1e055e8a1e8f9c12a5aa221"
  },
  {
    "url": "branding/counter/counter-maskable-512.png",
    "revision": "876d53990aa14faea82d15b2fcaf4d3b"
  },
  {
    "url": "branding/counter/favicon.png",
    "revision": "0a56bad9a59037f66ccff1ab1560270f"
  },
  {
    "url": "manifest.webmanifest",
    "revision": "916333e4e6598939d2f2ff1f861e06cf"
  }
], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 15,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 25,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/botline-media\.s3\.ap-southeast-1\.amazonaws\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "dera-menu-images",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 300,
      maxAgeSeconds: 5184000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
