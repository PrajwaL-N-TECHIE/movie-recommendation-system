// ✅ YOUR API KEY
const TMDB_API_KEY = 'f220d89001c684d222e536fe7bf5df52';

const BASE_URL = 'https://api.themoviedb.org/3';
const POSTER_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_URL = 'https://image.tmdb.org/t/p/original'; // HD Backgrounds

document.addEventListener('DOMContentLoaded', () => {
    const searchBtn = document.getElementById('searchBtn');
    const movieInput = document.getElementById('movieInput');
    const resultsArea = document.getElementById('resultsArea');
    const loading = document.getElementById('loading');
    const appBackground = document.getElementById('app-background');

    // Trigger search on Enter key
    movieInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchBtn.click();
    });

    searchBtn.addEventListener('click', async () => {
        const title = movieInput.value.trim();
        if (!title) return;

        // UI Reset
        resultsArea.innerHTML = '';
        loading.classList.remove('hidden');
        resultsArea.style.opacity = '0'; // Hide for fade-in effect

        try {
            // 1. Get Recommendations from Python
            const response = await fetch('/api/recommend', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: title })
            });

            const data = await response.json();

            if (data.status === 'success') {
                // 2. Fetch TMDB Data for all movies
                const posterPromises = data.data.map(async (movieTitle) => {
                    return await fetchMovieData(movieTitle);
                });

                const movies = await Promise.all(posterPromises);
                
                // 3. Update Background with the FIRST movie's backdrop
                if (movies[0] && movies[0].backdrop_path) {
                    updateBackground(movies[0].backdrop_path);
                }

                loading.classList.add('hidden');
                
                // 4. Render Cards with animation
                movies.forEach((movie, index) => {
                    if (movie) createMovieCard(movie, index);
                });

                resultsArea.style.opacity = '1';

            } else {
                loading.classList.add('hidden');
                resultsArea.innerHTML = `<p style="font-size: 1.2rem; color: #ff6b6b;">${data.message}</p>`;
            }

        } catch (error) {
            loading.classList.add('hidden');
            console.error(error);
            resultsArea.innerHTML = '<p style="color: white;">System Offline. Check console.</p>';
        }
    });

    function updateBackground(path) {
        // Preload image to avoid flickering
        const img = new Image();
        img.src = `${BACKDROP_URL}${path}`;
        img.onload = () => {
            appBackground.style.backgroundImage = `url('${img.src}')`;
        };
    }
});

// Helper: Fetch Data from TMDB
async function fetchMovieData(movieTitle) {
    try {
        const res = await fetch(`${BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(movieTitle)}`);
        const data = await res.json();
        
        if (data.results && data.results.length > 0) {
            const m = data.results[0];
            return {
                title: movieTitle, // Use the title from our Python recommender to keep it consistent
                poster_path: m.poster_path, 
                backdrop_path: m.backdrop_path,
                release_date: m.release_date,
                vote_average: m.vote_average
            };
        } else {
            return null; 
        }
    } catch (error) {
        return null;
    }
}

// Helper: Create HTML Card
function createMovieCard(movie, index) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    // Staggered Animation Delay
    card.style.animation = `fadeInUp 0.5s ease forwards ${index * 0.1}s`;
    
    const imgSrc = movie.poster_path 
        ? `${POSTER_URL}${movie.poster_path}` 
        : 'https://via.placeholder.com/500x750?text=No+Image';

    const year = movie.release_date ? movie.release_date.split('-')[0] : 'N/A';

    card.innerHTML = `
        <img src="${imgSrc}" alt="${movie.title}">
        <div class="card-overlay">
            <h3>${movie.title}</h3>
            <p>${year} • ⭐ ${movie.vote_average}</p>
        </div>
    `;
    
    document.getElementById('resultsArea').appendChild(card);
}