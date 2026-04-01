// =====================================================================
// SIMULAÇÃO DA REGRA DE NEGÓCIO (Isolada do DOM para testes no Node.js)
// =====================================================================
async function buscarClimaTeste(cidade) {
  if (!cidade) throw new Error("Entrada vazia");

  try {
      // 1. Busca Geolocalização
      const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${cidade}&count=1`);
      
      if (geoResponse.status === 429) throw new Error("Excesso de requisições");
      if (!geoResponse.ok) throw new Error("Falha na API");

      const geoData = await geoResponse.json();
      
      // Simula uma mudança inesperada de formato da API
      if (geoData.formato_invalido) throw new Error("Formato JSON inesperado");
      if (!geoData.results || geoData.results.length === 0) throw new Error("Cidade inexistente");

      const { latitude, longitude } = geoData.results[0];

      // 2. Busca Clima
      const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
      
      if (weatherResponse.status === 408) throw new Error("Timeout na conexão");
      if (!weatherResponse.ok) throw new Error("Falha na API");

      return await weatherResponse.json();
  } catch (error) {
      throw error; // Repassa o erro para o Jest capturar
  }
}

// =====================================================================
// SUÍTE DE TESTES COM JEST
// =====================================================================

// Sobrescreve a função fetch global com um Mock do Jest
global.fetch = jest.fn();

describe('Testes Unitários - App de Clima', () => {
  
  // Limpa o histórico do mock antes de cada teste para evitar interferências
  beforeEach(() => {
      fetch.mockClear();
  });

  // --- 3.6 TESTES BÁSICOS ---

  test('1. Nome de cidade válido retorna dados meteorológicos', async () => {
      // Mock 1: Retorno da Geolocalização
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ results: [{ latitude: -23.55, longitude: -46.63 }] })
      });
      // Mock 2: Retorno do Clima
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ current_weather: { temperature: 25 } })
      });

      const dados = await buscarClimaTeste('São Paulo');
      
      expect(dados.current_weather.temperature).toBe(25);
      expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('2. Nome de cidade inexistente lança exceção tratada', async () => {
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ results: [] }) // Lista vazia simulando cidade não encontrada
      });

      await expect(buscarClimaTeste('Narnia')).rejects.toThrow('Cidade inexistente');
  });

  test('3. Entrada vazia retorna erro de validação', async () => {
      await expect(buscarClimaTeste('')).rejects.toThrow('Entrada vazia');
  });

  test('4. Falha da API gera resposta adequada (timeout ou erro)', async () => {
      fetch.mockResolvedValueOnce({
          ok: false,
          status: 500
      });

      await expect(buscarClimaTeste('Rio de Janeiro')).rejects.toThrow('Falha na API');
  });

  // --- 3.7 CASOS EXTREMOS ---

  test('5. Excesso de requisições deve ser bloqueado', async () => {
      fetch.mockResolvedValueOnce({
          ok: false,
          status: 429 // HTTP 429: Too Many Requests
      });

      await expect(buscarClimaTeste('Curitiba')).rejects.toThrow('Excesso de requisições');
  });

  test('6. Conexão lenta deve dar timeout', async () => {
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ results: [{ latitude: -23.55, longitude: -46.63 }] })
      });
      fetch.mockResolvedValueOnce({
          ok: false,
          status: 408 // HTTP 408: Request Timeout
      });

      await expect(buscarClimaTeste('Fortaleza')).rejects.toThrow('Timeout na conexão');
  });

  test('7. API mudou e quebrou o formato', async () => {
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ formato_invalido: true }) // Simula um JSON que não tem a chave "results"
      });

      await expect(buscarClimaTeste('Belo Horizonte')).rejects.toThrow('Formato JSON inesperado');
  });

});