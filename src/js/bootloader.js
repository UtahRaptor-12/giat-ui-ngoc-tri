    // v7.1.0 Safe Semver OTA Bootloader: auto-loads newer Admin-published updates from Google Drive/IndexedDB (bypass with ?safe=1)
    (function () {
      function parseVer(v) {
        return String(v || '0').replace(/^[^0-9]*/, '').split('.').map(function (n) { return parseInt(n, 10) || 0; });
      }
      function compareVer(a, b) {
        var pa = parseVer(a), pb = parseVer(b);
        var len = Math.max(pa.length, pb.length);
        for (var i = 0; i < len; i++) {
          var da = pa[i] || 0, db = pb[i] || 0;
          if (da !== db) return da > db ? 1 : -1;
        }
        return 0;
      }
      window.__giatUiCompareVer = compareVer;
      window.__GIATUI_OTA_SUPERSEDED__ = false;
      if (window.__GIATUI_OTA_BOOTED__) return;
      if (/[?&]safe=1(?:&|$)/i.test(window.location.search || '')) {
        try { indexedDB.deleteDatabase('GiatUiPro_OTA_DB'); } catch (e) {}
        return;
      }
      var BASE_VER = 'v9.2.0';
      try {
        if (/[?&]v=v?\d/i.test(window.location.search || '') && window.history && typeof window.history.replaceState === 'function') {
          var cleanParams = new URLSearchParams(window.location.search || '');
          cleanParams.delete('v');
          cleanParams.delete('t');
          var qs = cleanParams.toString();
          window.history.replaceState(null, '', window.location.pathname + (qs ? ('?' + qs) : '') + (window.location.hash || ''));
        }
      } catch (e) {}
      try {
        var req = indexedDB.open('GiatUiPro_OTA_DB', 2);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains('bundles')) db.createObjectStore('bundles', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('version_snapshots')) db.createObjectStore('version_snapshots', { keyPath: 'id' });
        };
        req.onsuccess = function (ev) {
          var db = ev.target.result;
          try {
            var tx = db.transaction('bundles', 'readonly');
            var getReq = tx.objectStore('bundles').get('active_update');
            getReq.onsuccess = function () {
              var rec = getReq.result;
              if (!rec || !rec.html || !rec.version) return;
              var cmpBoot = compareVer(rec.version, BASE_VER);
              if (cmpBoot < 0 || (cmpBoot === 0 && !rec.forceOverride)) {
                try {
                  var wtx = db.transaction('bundles', 'readwrite');
                  wtx.objectStore('bundles').delete('active_update');
                } catch (e) {}
                return;
              }
              if (window.__GIATUI_OTA_BOOTED__) return;
              window.__GIATUI_OTA_BOOTED__ = true;
              window.__GIATUI_OTA_SUPERSEDED__ = false;
              var bootFlag = '<script>window.__GIATUI_OTA_BOOTED__=true;window.__GIATUI_OTA_SUPERSEDED__=false;<\/script>';
              var injected = /<head\b[^>]*>/i.test(rec.html)
                ? rec.html.replace(/<head\b[^>]*>/i, function (m) { return m + bootFlag; })
                : (bootFlag + rec.html);
              try { if (typeof window.stop === 'function') window.stop(); } catch (e) {}
              document.open();
              document.write(injected);
              document.close();
            };
          } catch (e) {}
        };
      } catch (e) {}
    })();
