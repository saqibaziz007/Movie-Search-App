document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const moviesGrid = document.getElementById('movies-grid');
    const loading = document.getElementById('loading');
    const filters = document.getElementById('filters');
    const filterBtns = filters.querySelectorAll('.filter-btn');

    // ✅ Your OMDb API Key
    const API_KEY = '9ae956f4';
    const API_BASE = `https://www.omdbapi.com/?apikey=${API_KEY}`;

    let currentFilter = 'all';
    let lastSearchResults = [];

    searchBtn.addEventListener('click', () => onSearch());
    searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') onSearch(); });

    filters.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        applyFilterToGrid();
    });

    onSearch('avengers');

    async function onSearch(preQuery) {
        const query = (preQuery ?? searchInput.value.trim());
        if (!query) return;
        moviesGrid.innerHTML = '';
        loading.style.display = 'block';
        lastSearchResults = [];

        try {
            const listRes = await fetch(`${API_BASE}&s=${encodeURIComponent(query)}`);
            const listJson = await listRes.json();
            if (listJson.Response !== 'True' || !listJson.Search) {
                showNoResults();
                return;
            }

            const detailPromises = listJson.Search.map(item =>
                fetch(`${API_BASE}&i=${item.imdbID}`)
                    .then(r => r.json())
                    .catch(() => null)
            );
            const details = await Promise.all(detailPromises);
            const validDetails = details.filter(d => d && d.Response === 'True');

            if (validDetails.length === 0) {
                showNoResults();
                return;
            }

            lastSearchResults = validDetails;
            renderGrid(validDetails);
        } catch (err) {
            console.error('Fetch error', err);
            showError();
        } finally {
            loading.style.display = 'none';
        }
    }

    function renderGrid(movies) {
        moviesGrid.innerHTML = '';
        for (const movie of movies) {
            const card = document.createElement('div');
            card.className = 'movie-card';
            card.dataset.type = (movie.Type || '').toLowerCase();

            const posterHtml = (movie.Poster && movie.Poster !== 'N/A')
                ? `<div class="poster-container">
                 <img src="${movie.Poster}" alt="${escapeHtml(movie.Title)}" class="movie-poster">
                 <span class="movie-type-badge">${escapeHtml(movie.Type || 'N/A')}</span>
               </div>`
                : `<div class="poster-container">
                 <div class="no-poster"><i class="fas fa-film"></i></div>
                 <span class="movie-type-badge">${escapeHtml(movie.Type || 'N/A')}</span>
               </div>`;

            const rating = (movie.imdbRating && movie.imdbRating !== 'N/A') ? movie.imdbRating : 'No rating';
            const runtime = (movie.Runtime && movie.Runtime !== 'N/A') ? movie.Runtime : 'N/A';
            const plot = (movie.Plot && movie.Plot !== 'N/A') ? escapeHtml(movie.Plot) : 'No description available.';

            card.innerHTML = `
            ${posterHtml}
            <div class="movie-info">
              <h3 class="movie-title">${escapeHtml(movie.Title)}</h3>
              <div class="movie-details">
                <span class="movie-year">${escapeHtml(movie.Year)}</span>
                <span class="rating">⭐ ${escapeHtml(String(rating))}</span>
              </div>
              <p class="movie-plot">${plot}</p>
              <a href="https://www.imdb.com/title/${movie.imdbID}" target="_blank" rel="noopener" class="view-details">View Details</a>
            </div>
          `;
            moviesGrid.appendChild(card);
        }
        applyFilterToGrid();
    }

    function applyFilterToGrid() {
        const cards = moviesGrid.querySelectorAll('.movie-card');
        if (!cards.length) return;
        cards.forEach(card => {
            const type = card.dataset.type || 'unknown';
            if (currentFilter === 'all' || type === currentFilter) card.style.display = 'block';
            else card.style.display = 'none';
        });
    }

    function showNoResults() {
        moviesGrid.innerHTML = `
          <div class="no-results">
            <i class="fas fa-search"></i>
            <h3>No movies found</h3>
            <p>Try searching for a different movie title</p>
          </div>
        `;
    }

    function showError() {
        moviesGrid.innerHTML = `
          <div class="no-results">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Something went wrong</h3>
            <p>Please try again later</p>
          </div>
        `;
    }

    function escapeHtml(str = '') {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
});