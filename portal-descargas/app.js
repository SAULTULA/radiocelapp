(() => {
  const REPO = 'SAULTULA/radiocelapp';
  const API_URL = `https://api.github.com/repos/${REPO}/releases`;
  const SUPABASE_STATS_URL = 'https://jnscgzsmyfaqnlovxhdh.supabase.co/functions/v1/verify-license';
  const SUPABASE_ANON_KEY = 'sb_publishable_U6mWpXwGDIwGGGDvO7DoXA_aO1UiSKr';
  const APP_NAME = 'RadioCelKSM';
  const BASE_OFFSET = 45;

  const latestContainer = document.getElementById('latest-release');
  const historyContainer = document.getElementById('history-releases');
  const downloadsEl = document.getElementById('stat-downloads');
  const installsEl = document.getElementById('stat-installs');

  let currentDownloadsCount = BASE_OFFSET;

  async function postStats(action, keepalive = false) {
    const res = await fetch(SUPABASE_STATS_URL, {
      method: 'POST',
      keepalive,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ action, app_name: APP_NAME })
    });
    if (!res.ok) throw new Error('Stats error');
    return res.json();
  }

  async function loadInstallCount() {
    try {
      const data = await postStats('get_stats');
      const realInstalls = typeof data.installs === 'number' ? data.installs : 0;
      if (installsEl) {
        installsEl.textContent = (BASE_OFFSET + realInstalls).toLocaleString('es-AR');
      }
      return data;
    } catch (_) {
      if (installsEl) installsEl.textContent = BASE_OFFSET.toLocaleString('es-AR');
      return { installs: 0, downloads: 0 };
    }
  }

  function loadDownloadCount(githubTotal, supabaseDownloads) {
    const realDownloads = Math.max(supabaseDownloads || 0, githubTotal || 0);
    currentDownloadsCount = BASE_OFFSET + realDownloads;
    if (downloadsEl) {
      downloadsEl.textContent = currentDownloadsCount.toLocaleString('es-AR');
    }
  }

  function registerDownloadClick() {
    currentDownloadsCount += 1;
    if (downloadsEl) {
      downloadsEl.textContent = currentDownloadsCount.toLocaleString('es-AR');
    }
    try {
      postStats('track_download', true).catch(() => {});
    } catch (_) {}
  }

  function formatSize(bytes) {
    if (!bytes) return '';
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('es-AR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function renderReleaseCard(release, isLatest) {
    const card = document.createElement('article');
    card.className = isLatest ? 'portal__card portal__card--latest' : 'portal__card';

    const apkAssets = (release.assets || []).filter((a) =>
      a.name.toLowerCase().endsWith('.apk')
    );

    const assetsHtml = apkAssets.length
      ? apkAssets
          .map(
            (asset) => `
          <a class="portal__download-btn ${isLatest ? '' : 'portal__download-btn--secondary'}"
             href="${asset.browser_download_url}"
             download="${asset.name}">
            ⬇ Descargar ${asset.name} (${formatSize(asset.size)})
          </a>`
          )
          .join('')
      : `<a class="portal__download-btn portal__download-btn--secondary" href="${release.html_url}" target="_blank" rel="noopener noreferrer">
           Ver archivos de esta versión en GitHub
         </a>`;

    card.innerHTML = `
      ${isLatest ? '<span class="portal__badge">Última Versión Disponible</span>' : ''}
      <div class="portal__release-head">
        <h2 class="portal__release-name">${release.name || release.tag_name}</h2>
        <span class="portal__release-date">${release.tag_name} · ${formatDate(release.published_at)}</span>
      </div>
      <p class="portal__notes">${release.body ? release.body : 'Versión oficial de RadioCelKSM para Android.'}</p>
      <div class="portal__assets">${assetsHtml}</div>
    `;
    return card;
  }

  async function loadReleases() {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error('No se pudieron obtener las versiones');
      const releases = await res.json();

      latestContainer.innerHTML = '';
      historyContainer.innerHTML = '';

      if (!Array.isArray(releases) || releases.length === 0) {
        latestContainer.innerHTML = `
          <article class="portal__card">
            <h2 class="portal__release-name">Próximamente disponible</h2>
            <p class="portal__notes">Aún no se ha publicado ningún APK en Releases. Apenas subas la primera versión en GitHub Releases aparecerá aquí automáticamente.</p>
          </article>
        `;
        return;
      }

      latestContainer.appendChild(renderReleaseCard(releases[0], true));

      const githubDownloads = releases.reduce((total, rel) => {
        const assets = (rel.assets || []).filter((a) =>
          a.name.toLowerCase().endsWith('.apk')
        );
        return total + assets.reduce((sum, a) => sum + (a.download_count || 0), 0);
      }, 0);
      const stats = await loadInstallCount();
      loadDownloadCount(githubDownloads, stats.downloads);

      if (releases.length > 1) {
        // Mostrar únicamente la versión anterior (siempre las 2 últimas versiones en total)
        historyContainer.appendChild(renderReleaseCard(releases[1], false));
      } else {
        historyContainer.innerHTML = '<p class="portal__notes">Aquí aparecerá la versión anterior cuando publiques una nueva actualización.</p>';
      }

      document.querySelectorAll('.portal__download-btn').forEach((btn) => {
        btn.addEventListener('click', registerDownloadClick);
      });
    } catch (err) {
      latestContainer.innerHTML = `
        <article class="portal__card">
          <h2 class="portal__release-name">Error al consultar versiones</h2>
          <p class="portal__notes">Puedes descargar directamente desde GitHub Releases.</p>
          <div class="portal__assets">
            <a class="portal__download-btn portal__download-btn--secondary" href="https://github.com/${REPO}/releases" target="_blank" rel="noopener noreferrer">
              Ir a GitHub Releases
            </a>
          </div>
        </article>
      `;
    }
  }

  loadReleases();

  // Lightbox para ampliar capturas del tutorial
  const lightbox = document.getElementById('portal-lightbox');
  const lightboxImg = document.getElementById('portal-lightbox-img');
  if (lightbox && lightboxImg) {
    document.querySelectorAll('.portal__step-img').forEach((img) => {
      img.addEventListener('click', () => {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        lightbox.classList.add('portal__lightbox--open');
      });
    });
    lightbox.addEventListener('click', () => {
      lightbox.classList.remove('portal__lightbox--open');
    });
  }
})();

