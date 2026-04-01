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

const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

let debounceTimeout;

/**
 * Define o tema inicial da interface com base no horário local do sistema.
 * Altera para o modo noturno entre 18h e 5h59.
 */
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
  61: { desc: "Chuva fraca", iconDay: "wi-day-rain", iconNight: "wi-night-alt-rain" },
  63: { desc: "Chuva moderada", iconDay: "wi-rain", iconNight: "wi-rain" },
  65: { desc: "Chuva forte", iconDay: "wi-rain", iconNight: "wi-rain" },
  71: { desc: "Neve fraca", iconDay: "wi-day-snow", iconNight: "wi-night-alt-snow" },
  73: { desc: "Neve moderada", iconDay: "wi-snow", iconNight: "wi-snow" },
  75: { desc: "Neve forte", iconDay: "wi-snow", iconNight: "wi-snow" },
  95: { desc: "Tempestade", iconDay: "wi-thunderstorm", iconNight: "wi-thunderstorm" }
};

/**
 * Função genérica para realizar requisições HTTP e tratar erros padrão.
 * * @param {string} url - A URL completa para a requisição da API.
 * @param {string} errorMsg - Mensagem de erro customizada caso a requisição falhe.
 * @returns {Promise<Object>} O objeto JSON retornado pela API.
 * @throws {Error} Lança um erro se a rede falhar ou a resposta não for OK.
 * * @example
 * const dados = await fetchData('https://api.exemplo.com/dados', 'Erro na busca');
 */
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

/**
 * Busca sugestões de cidades na API de geocodificação e atualiza a lista suspensa.
 * * @param {string} query - O nome ou fragmento do nome da cidade digitada pelo usuário.
 * @returns {Promise<void>} Não possui retorno, apenas manipula o DOM.
 * @throws {Error} Tratado internamente; exibe erro no console em caso de falha na rede.
 * * @example
 * fetchSuggestions('São Pa');
 */
async function fetchSuggestions(query) {
  try {
    const data = await fetchData(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=5&language=pt`, "Falha na API de geolocalização");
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
    console.error("Erro ao buscar sugestões:", error);
  }
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('.search-container')) {
    suggestionsList.classList.add('hidden');
  }
});

weatherForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = cityInput.value.trim();
  if (!query) return;

  try {
    const data = await fetchData(`${GEOCODING_API}?name=${encodeURIComponent(query)}&count=1&language=pt`, "Falha na API de geolocalização");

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

/**
 * Busca os dados climáticos atuais baseados em coordenadas e atualiza a interface.
 * * @param {number} lat - A latitude da cidade.
 * @param {number} lon - A longitude da cidade.
 * @param {string} locationName - Nome formatado da cidade para exibição.
 * @returns {Promise<void>}
 * @throws {Error} Tratado internamente; exibe mensagem na interface caso o serviço esteja indisponível.
 * * @example
 * fetchWeather(-23.55, -46.63, 'São Paulo, São Paulo - Brasil');
 */
async function fetchWeather(lat, lon, locationName) {
  try {
    const data = await fetchData(`${WEATHER_API}?latitude=${lat}&longitude=${lon}&current_weather=true`, "Falha ao obter dados meteorológicos");
    const weather = data.current_weather;

    const temp = Math.round(weather.temperature);
    const codeInfo = weatherCodes[weather.weathercode] || { desc: "Desconhecido", iconDay: "wi-na", iconNight: "wi-na" };
    const isDay = weather.is_day === 1;
    
    const iconClass = isDay ? codeInfo.iconDay : codeInfo.iconNight;
    
    const dateOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const formattedDate = new Intl.DateTimeFormat('pt-BR', dateOptions).format(new Date());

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

function showResult(temp, location, desc, date, iconClass) {
  errorMessage.classList.add('hidden');
  tempValue.textContent = temp;
  cityName.textContent = location;
  weatherDesc.textContent = desc;
  currentDate.textContent = date;
  weatherIcon.className = `wi ${iconClass}`;
  weatherResult.classList.remove('hidden');
}

function showError(msg) {
  errorMessage.textContent = msg;
  errorMessage.classList.remove('hidden');
  weatherResult.classList.add('hidden');
}