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
const mainTitle = document.getElementById('main-title');
const homeBtn = document.getElementById('home-btn');
const currentMinMax = document.getElementById('current-min-max');
const forecastList = document.getElementById('forecast-list');

const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

let debounceTimeout;

function setInitialTheme() {
  const currentHour = new Date().getHours();
  if (currentHour >= 18 || currentHour < 6) {
    document.body.classList.add('night-mode');
  } else {
    document.body.classList.remove('night-mode');
  }
}
setInitialTheme();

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
  56: { desc: "Garoa congelante leve", iconDay: "wi-day-sleet", iconNight: "wi-night-alt-sleet" },
  57: { desc: "Garoa congelante densa", iconDay: "wi-sleet", iconNight: "wi-sleet" },
  61: { desc: "Chuva fraca", iconDay: "wi-day-rain", iconNight: "wi-night-alt-rain" },
  63: { desc: "Chuva moderada", iconDay: "wi-rain", iconNight: "wi-rain" },
  65: { desc: "Chuva forte", iconDay: "wi-rain", iconNight: "wi-rain" },
  66: { desc: "Chuva congelante leve", iconDay: "wi-day-rain-mix", iconNight: "wi-night-alt-rain-mix" },
  67: { desc: "Chuva congelante forte", iconDay: "wi-rain-mix", iconNight: "wi-rain-mix" },
  71: { desc: "Neve fraca", iconDay: "wi-day-snow", iconNight: "wi-night-alt-snow" },
  73: { desc: "Neve moderada", iconDay: "wi-snow", iconNight: "wi-snow" },
  75: { desc: "Neve forte", iconDay: "wi-snow", iconNight: "wi-snow" },
  77: { desc: "Grãos de neve", iconDay: "wi-snow", iconNight: "wi-snow" },
  80: { desc: "Pancadas de chuva leves", iconDay: "wi-day-showers", iconNight: "wi-night-alt-showers" },
  81: { desc: "Pancadas de chuva", iconDay: "wi-showers", iconNight: "wi-showers" },
  82: { desc: "Pancadas de chuva fortes", iconDay: "wi-showers", iconNight: "wi-showers" },
  85: { desc: "Pancadas de neve leves", iconDay: "wi-day-snow-thunderstorm", iconNight: "wi-night-alt-snow-thunderstorm" },
  86: { desc: "Pancadas de neve fortes", iconDay: "wi-snow-thunderstorm", iconNight: "wi-snow-thunderstorm" },
  95: { desc: "Tempestade", iconDay: "wi-thunderstorm", iconNight: "wi-thunderstorm" },
  96: { desc: "Tempestade com granizo", iconDay: "wi-storm-showers", iconNight: "wi-storm-showers" },
  99: { desc: "Tempestade com granizo forte", iconDay: "wi-storm-showers", iconNight: "wi-storm-showers" }
};

async function fetchData(url, errorMsg) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(errorMsg);
  return await response.json();
}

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
    const data = await fetchData(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=5&language=pt`, "Falha na API");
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
    console.error("Erro:", error);
  }
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('.search-container')) suggestionsList.classList.add('hidden');
});

weatherForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = cityInput.value.trim();
  if (!query) return;
  try {
    const data = await fetchData(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=1&language=pt`, "Falha na API");
    if (!data.results || data.results.length === 0) {
      showError("Cidade não encontrada.");
      return;
    }
    const { latitude, longitude, name, admin1, country } = data.results[0];
    const locationString = `${name}${admin1 ? `, ${admin1}` : ''} - ${country}`;
    suggestionsList.classList.add('hidden');
    fetchWeather(latitude, longitude, locationString);
  } catch (error) {
    showError("Erro de rede.");
  }
});

async function fetchWeather(lat, lon, locationName) {
  try {
    // Nova URL incluindo daily parameters e timezone automático
    const url = `${WEATHER_API}?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const data = await fetchData(url, "Falha ao obter dados meteorológicos");
    
    const current = data.current_weather;
    const daily = data.daily;

    const temp = Math.round(current.temperature);
    const maxTempToday = Math.round(daily.temperature_2m_max[0]);
    const minTempToday = Math.round(daily.temperature_2m_min[0]);
    
    const codeInfo = weatherCodes[current.weathercode] || { desc: "Desconhecido", iconDay: "wi-na", iconNight: "wi-na" };
    const isDay = current.is_day === 1;
    const iconClass = isDay ? codeInfo.iconDay : codeInfo.iconNight;
    
    const dateOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const formattedDate = new Intl.DateTimeFormat('pt-BR', dateOptions).format(new Date());

    if (isDay) document.body.classList.remove('night-mode');
    else document.body.classList.add('night-mode');

    // Renderiza Card Principal
    errorMessage.classList.add('hidden');
    weatherForm.classList.add('hidden');
    mainTitle.classList.add('hidden');
    
    tempValue.textContent = `${temp}°`;
    currentMinMax.textContent = `/ ${minTempToday}°`;
    cityName.textContent = locationName;
    weatherDesc.textContent = codeInfo.desc;
    currentDate.textContent = formattedDate;
    weatherIcon.className = `wi ${iconClass}`;
    
    // Renderiza Previsão Diária (Dias 1 a 4)
    forecastList.innerHTML = '';
    for (let i = 1; i <= 4; i++) {
      const dayDate = new Date(daily.time[i]);
      // Ajuste de fuso horário para evitar problemas de data no JS
      dayDate.setMinutes(dayDate.getMinutes() + dayDate.getTimezoneOffset());
      
      const dayName = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(dayDate);
      const dayNumMonth = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(dayDate);
      const maxT = Math.round(daily.temperature_2m_max[i]);
      const minT = Math.round(daily.temperature_2m_min[i]);
      const dailyCode = weatherCodes[daily.weathercode[i]] || { desc: "N/A", iconDay: "wi-na" };

      const itemHtml = `
        <div class="forecast-item">
          <div class="forecast-day-info">
            <div class="forecast-day-name">${dayName.charAt(0).toUpperCase() + dayName.slice(1)}</div>
            <div class="forecast-day-date">${dayNumMonth}</div>
          </div>
          <div class="forecast-weather-info">
            <i class="wi ${dailyCode.iconDay}"></i>
            <span class="forecast-weather-desc">${dailyCode.desc}</span>
          </div>
          <div class="forecast-temps">
            <span class="temp-up">▲ ${maxT}°</span>
            <span class="temp-down">▼ ${minT}°</span>
          </div>
        </div>
      `;
      forecastList.insertAdjacentHTML('beforeend', itemHtml);
    }

    weatherResult.classList.remove('hidden');
  } catch (error) {
    showError("Serviço indisponível.");
  }
}

homeBtn.addEventListener('click', () => {
  weatherResult.classList.add('hidden');
  errorMessage.classList.add('hidden');
  weatherForm.classList.remove('hidden');
  mainTitle.classList.remove('hidden');
  setInitialTheme();
  cityInput.value = '';
  cityInput.focus();
});

function showError(msg) {
  errorMessage.textContent = msg;
  errorMessage.classList.remove('hidden');
  weatherResult.classList.add('hidden');
}