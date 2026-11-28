(() => {
  const REPO = 'SAULTULA/radiocelapp';
  const API_URL = `https://api.github.com/repos/${REPO}/releases`;
  const COUNTER_BASE = 'https://api.counterapi.dev/v1/radiocelksm-portal-ksm';
  const BASE_OFFSET = 45;

  const latestContainer = document.getElementById('latest-release');
  const historyContainer = document.getElementById('history-releases');
  const downloadsEl = document.getElementById('stat-downloads');
  const installsEl = document.getElementById('stat-installs');

  let currentDownloadsCount = BASE_OFFSET;

  async function loadDownloadCount(githubTotal) {
    let apiCount = 0;
    try {
      const res = await fetch(`${COUNTER_BASE}/downloads`);
      if (res.ok) {
        const data = await res.json();
        if (typeof data.count === 'number') apiCount = data.count;
      }
    } catch (_) {}
    currentDownloadsCount = BASE_OFFSET + Math.max(apiCount, githubTotal || 0);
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
      fetch(`${COUNTER_BASE}/downloads/up`, { keepalive: true }).catch(() => {});
    } catch (_) {}
  }

  async function loadInstallCount() {
    try {
      const res = await fetch(`${COUNTER_BASE}/installs`);
      if (!res.ok) {
        if (installsEl) installsEl.textContent = BASE_OFFSET.toLocaleString('es-AR');
        return;
      }
      const data = await res.json();
      const realInstalls = typeof data.count === 'number' ? data.count : 0;
      if (installsEl) {
        installsEl.textContent = (BASE_OFFSET + realInstalls).toLocaleString('es-AR');
      }
    } catch (_) {
      if (installsEl) installsEl.textContent = BASE_OFFSET.toLocaleString('es-AR');
    }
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
      loadDownloadCount(githubDownloads);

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

  loadInstallCount();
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

