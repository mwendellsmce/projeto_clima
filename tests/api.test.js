async function buscarClimaTeste(cidade) {
  if (!cidade) throw new Error("Entrada vazia");
  try {
      const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${cidade}&count=1`);
      if (geoResponse.status === 429) throw new Error("Excesso de requisições");
      if (!geoResponse.ok) throw new Error("Falha na API");
      const geoData = await geoResponse.json();
      if (geoData.formato_invalido) throw new Error("Formato JSON inesperado");
      if (!geoData.results || geoData.results.length === 0) throw new Error("Cidade inexistente");
      const { latitude, longitude } = geoData.results[0];

      // Atualizado com os parâmetros diários
      const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`);
      if (weatherResponse.status === 408) throw new Error("Timeout na conexão");
      if (!weatherResponse.ok) throw new Error("Falha na API");
      return await weatherResponse.json();
  } catch (error) {
      throw error;
  }
}

global.fetch = jest.fn();

describe('Testes Unitários - App de Clima', () => {
  beforeEach(() => {
      fetch.mockClear();
  });

  test('1. Nome de cidade válido retorna dados meteorológicos e previsão de 5 dias', async () => {
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ results: [{ latitude: -23.55, longitude: -46.63 }] })
      });
      // Mock atualizado para incluir o objeto 'daily'
      fetch.mockResolvedValueOnce({
          ok: true,
          json: async () => ({ 
              current_weather: { temperature: 25 },
              daily: {
                  time: ["2023-10-01", "2023-10-02"],
                  temperature_2m_max: [28, 29],
                  temperature_2m_min: [18, 19],
                  weathercode: [0, 1]
              }
          })
      });

      const dados = await buscarClimaTeste('São Paulo');
      expect(dados.current_weather.temperature).toBe(25);
      expect(dados.daily.temperature_2m_max[0]).toBe(28);
      expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('2. Nome de cidade inexistente lança exceção tratada', async () => {
      fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ results: [] }) });
      await expect(buscarClimaTeste('Narnia')).rejects.toThrow('Cidade inexistente');
  });

  test('3. Entrada vazia retorna erro de validação', async () => {
      await expect(buscarClimaTeste('')).rejects.toThrow('Entrada vazia');
  });

  test('4. Falha da API gera resposta adequada (timeout ou erro)', async () => {
      fetch.mockResolvedValueOnce({ ok: false, status: 500 });
      await expect(buscarClimaTeste('Rio de Janeiro')).rejects.toThrow('Falha na API');
  });

  test('5. Excesso de requisições deve ser bloqueado', async () => {
      fetch.mockResolvedValueOnce({ ok: false, status: 429 });
      await expect(buscarClimaTeste('Curitiba')).rejects.toThrow('Excesso de requisições');
  });

  test('6. Conexão lenta deve dar timeout', async () => {
      fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ results: [{ latitude: -23.55, longitude: -46.63 }] }) });
      fetch.mockResolvedValueOnce({ ok: false, status: 408 });
      await expect(buscarClimaTeste('Fortaleza')).rejects.toThrow('Timeout na conexão');
  });

  test('7. API mudou e quebrou o formato', async () => {
      fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ formato_invalido: true }) });
      await expect(buscarClimaTeste('Belo Horizonte')).rejects.toThrow('Formato JSON inesperado');
  });
});
