const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const suggestionsList = document.getElementById('suggestions');
const errorMessage = document.getElementById('error-message');
const weatherResult = document.getElementById('weather-result');
const tempValue = document.getElementById('temp-value');
const cityName = document.getElementById('city-name');
const weatherDesc = document.getElementById('weather-desc');
const currentDate = document.getElementById('current-date');
const weatherIcon = document.getElementById('weather-icon');
const homeBtn = document.getElementById('home-btn');

const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

let debounceTimeout;

// Define o tema inicial baseado no horário local do usuário
function setInitialTheme() {
  const currentHour = new Date().getHours();
  // Considera noite entre 18h e 5h59
  if (currentHour >= 18 || currentHour < 6) {
    document.body.classList.add('night-mode');
  } else {
    document.body.classList.remove('night-mode');
  }
}

// Executa imediatamente ao carregar a página
setInitialTheme();

// Dicionário de Códigos de Clima (WMO) para a API Open-Meteo
const weatherCodes = {
  0: { desc: "Céu limpo", iconDay: "wi-day-sunny", iconNight: "wi-night-clear" },
  1: { desc: "Principalmente claro", iconDay: "wi-day-cloudy", iconNight: "wi-night-alt-cloudy" },
  2: { desc: "Parcialmente nublado", iconDay: "wi-day-cloudy", iconNight: "wi-night-alt-cloudy" },
  3: { desc: "Nublado", iconDay: "wi-cloudy", iconNight: "wi-cloudy" },
  45: { desc: "Nevoeiro", iconDay: "wi-fog", iconNight: "wi-fog" },
  48: { desc: "Nevoeiro com geada", iconDay: "wi-fog", iconNight: "wi-fog" },
  51: { desc: "Chuvisco leve", iconDay: "wi-day-sprinkle", iconNight: "wi-night-alt-sprinkle" },
  53: { desc: "Chuvisco moderado", iconDay: "wi-day-showers", iconNight: "wi-night-alt-showers" },
  55: { desc: "Chuvisco denso", iconDay: "wi-showers", iconNight: "wi-showers" },
  61: { desc: "Chuva fraca", iconDay: "wi-day-rain", iconNight: "wi-night-alt-rain" },
  63: { desc: "Chuva moderada", iconDay: "wi-rain", iconNight: "wi-rain" },
  65: { desc: "Chuva forte", iconDay: "wi-rain", iconNight: "wi-rain" },
  71: { desc: "Neve fraca", iconDay: "wi-day-snow", iconNight: "wi-night-alt-snow" },
  73: { desc: "Neve moderada", iconDay: "wi-snow", iconNight: "wi-snow" },
  75: { desc: "Neve forte", iconDay: "wi-snow", iconNight: "wi-snow" },
  95: { desc: "Tempestade", iconDay: "wi-thunderstorm", iconNight: "wi-thunderstorm" }
};

// Autocomplete com Debounce
cityInput.addEventListener('input', () => {
  clearTimeout(debounceTimeout);
  const query = cityInput.value.trim();

  if (query.length < 3) {
    suggestionsList.classList.add('hidden');
    return;
  }

  debounceTimeout = setTimeout(() => fetchSuggestions(query), 500);
});

async function fetchSuggestions(query) {
  try {
    const response = await fetch(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=5&language=pt`);
    if (!response.ok) throw new Error("Falha na API de geolocalização");
    
    const data = await response.json();
    suggestionsList.innerHTML = '';

    if (!data.results || data.results.length === 0) {
      suggestionsList.classList.add('hidden');
      return;
    }

    data.results.forEach(city => {
      const li = document.createElement('li');
      const state = city.admin1 ? `, ${city.admin1}` : '';
      const locationName = `${city.name}${state} - ${city.country}`;
      
      li.textContent = locationName;
      li.addEventListener('click', () => {
        cityInput.value = city.name;
        suggestionsList.classList.add('hidden');
        fetchWeather(city.latitude, city.longitude, locationName);
      });

      suggestionsList.appendChild(li);
    });

    suggestionsList.classList.remove('hidden');
  } catch (error) {
    console.error("Erro na rede ou API:", error);
  }
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('.search-container')) {
    suggestionsList.classList.add('hidden');
  }
});

// Submit manual pelo formulário
weatherForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = cityInput.value.trim();
  if (!query) return;

  try {
    const response = await fetch(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=1&language=pt`);
    if (!response.ok) throw new Error("Falha na API de geolocalização");

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      showError("Cidade não encontrada. Tente novamente.");
      return;
    }

    const { latitude, longitude, name, admin1, country } = data.results[0];
    const state = admin1 ? `, ${admin1}` : '';
    const locationString = `${name}${state} - ${country}`;
    
    suggestionsList.classList.add('hidden');
    fetchWeather(latitude, longitude, locationString);
  } catch (error) {
    showError("Erro de rede. Verifique sua conexão.");
  }
});

// Busca final e tratamento visual
async function fetchWeather(lat, lon, locationName) {
  try {
    const response = await fetch(`${WEATHER_API}?latitude=${lat}&longitude=${lon}&current_weather=true`);
    if (!response.ok) throw new Error("Falha ao obter dados meteorológicos");

    const data = await response.json();
    const weather = data.current_weather;

    // Lógica de dados e data formatada
    const temp = Math.round(weather.temperature);
    const codeInfo = weatherCodes[weather.weathercode] || { desc: "Desconhecido", iconDay: "wi-na", iconNight: "wi-na" };
    const isDay = weather.is_day === 1;
    
    const iconClass = isDay ? codeInfo.iconDay : codeInfo.iconNight;
    
    const dateOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const formattedDate = new Intl.DateTimeFormat('pt-BR', dateOptions).format(new Date());

    // Atualiza Tema (Dia/Noite) baseado na API e não apenas no horário local
    if (isDay) {
      document.body.classList.remove('night-mode');
    } else {
      document.body.classList.add('night-mode');
    }

    showResult(temp, locationName, codeInfo.desc, formattedDate, iconClass);

  } catch (error) {
    showError("Serviço indisponível no momento.");
  }
}

// Manipulação do DOM
homeBtn.addEventListener('click', () => resetUI());

function showResult(temp, location, desc, date, iconClass) {
  weatherForm.classList.add('hidden');
  errorMessage.classList.add('hidden');
  
  tempValue.textContent = temp;
  cityName.textContent = location;
  weatherDesc.textContent = desc;
  currentDate.textContent = date;
  
  // Reseta ícone e aplica a classe correta
  weatherIcon.className = `wi ${iconClass}`;
  
  weatherResult.classList.remove('hidden');
}

function showError(msg) {
  errorMessage.textContent = msg;
  errorMessage.classList.remove('hidden');
  weatherResult.classList.add('hidden');
}

function resetUI() {
  weatherResult.classList.add('hidden');
  errorMessage.classList.add('hidden');
  weatherForm.classList.remove('hidden');
  
  setInitialTheme(); // Retorna ao tema baseado no horário local do usuário
  
  cityInput.value = '';
  cityInput.focus();
}