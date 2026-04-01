const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const suggestionsList = document.getElementById('suggestions');
const errorMessage = document.getElementById('error-message');
const weatherResult = document.getElementById('weather-result');
const tempValue = document.getElementById('temp-value');
const cityName = document.getElementById('city-name');
const homeBtn = document.getElementById('home-btn');

const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

let debounceTimeout;

// 1. Escuta a digitação do usuário (com Debounce)
cityInput.addEventListener('input', () => {
  clearTimeout(debounceTimeout);
  const query = cityInput.value.trim();

  if (query.length < 3) {
    suggestionsList.classList.add('hidden');
    return;
  }

  debounceTimeout = setTimeout(() => {
    fetchSuggestions(query);
  }, 500); // Espera 500ms após o usuário parar de digitar
});

// 2. Busca as sugestões na API (count=5)
async function fetchSuggestions(query) {
  try {
    const response = await fetch(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=5&language=pt`);
    const data = await response.json();

    suggestionsList.innerHTML = ''; // Limpa a lista anterior

    if (!data.results || data.results.length === 0) {
      suggestionsList.classList.add('hidden');
      return;
    }

    // Renderiza as opções
    data.results.forEach(city => {
      const li = document.createElement('li');
      // Trata cidades que podem não ter estado definido
      const state = city.admin1 ? `, ${city.admin1}` : '';
      const locationName = `${city.name}${state} - ${city.country}`;
      
      li.textContent = locationName;
      
      // Evento de clique na sugestão
      li.addEventListener('click', () => {
        cityInput.value = city.name;
        suggestionsList.classList.add('hidden');
        fetchWeather(city.latitude, city.longitude, locationName);
      });

      suggestionsList.appendChild(li);
    });

    suggestionsList.classList.remove('hidden');
  } catch (error) {
    console.error("Erro ao buscar sugestões:", error);
  }
}

// Oculta a lista se clicar fora dela
document.addEventListener('click', (event) => {
  if (!event.target.closest('.search-container')) {
    suggestionsList.classList.add('hidden');
  }
});

// Mantém o comportamento de submit caso o usuário aperte Enter na primeira opção
weatherForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = cityInput.value.trim();
  if (!query) return;

  try {
    const response = await fetch(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=1&language=pt`);
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      showError();
      return;
    }

    const { latitude, longitude, name, admin1, country } = data.results[0];
    const state = admin1 ? `, ${admin1}` : '';
    const locationString = `${name}${state} - ${country}`;
    
    suggestionsList.classList.add('hidden');
    fetchWeather(latitude, longitude, locationString);
  } catch (error) {
    showError();
  }
});

// 3. Busca o clima final
async function fetchWeather(lat, lon, locationName) {
  try {
    const response = await fetch(`${WEATHER_API}?latitude=${lat}&longitude=${lon}&current_weather=true`);
    const data = await response.json();

    showResult(Math.round(data.current_weather.temperature), locationName);
  } catch (error) {
    showError();
  }
}

// Funções de Interface
homeBtn.addEventListener('click', () => resetUI());

function showResult(temp, location) {
  weatherForm.classList.add('hidden');
  errorMessage.classList.add('hidden');
  
  tempValue.textContent = temp;
  cityName.textContent = location;
  
  weatherResult.classList.remove('hidden');
}

function showError() {
  errorMessage.classList.remove('hidden');
  weatherResult.classList.add('hidden');
}

function resetUI() {
  weatherResult.classList.add('hidden');
  errorMessage.classList.add('hidden');
  
  weatherForm.classList.remove('hidden');
  cityInput.value = '';
  cityInput.focus();
}