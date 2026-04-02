# 🌤️ Projeto Clima

Uma aplicação web leve e responsiva para consulta de previsão do tempo, construída estritamente com HTML, CSS e JavaScript puro (Vanilla JS). O projeto consome dados gratuitos da API Open-Meteo, oferecendo previsões meteorológicas estendidas.

## 🚀 Funcionalidades

* **Previsão Estendida (5 dias):** Exibe as condições climáticas atuais e a previsão detalhada para os próximos dias, incluindo temperaturas máximas e mínimas.
* **Busca Dinâmica (Autocomplete):** Sugere cidades em tempo real com técnica de *debounce* para otimização de requisições de rede.
* **Geolocalização Integrada:** Conversão nativa de cidades em coordenadas via Geocoding API.
* **Modo Noturno Inteligente:** Adaptação da paleta de cores baseada no horário local do sistema e na condição climática real (dia/noite) do local pesquisado.
* **Segurança e Privacidade:** Operação *stateless* sem coleta de dados do usuário e implementação de Content Security Policy (CSP).

## 🛠️ Tecnologias Utilizadas

* **Front-end:** HTML5, CSS3, JavaScript (ES6+).
* **Back-end / Dados:** Open-Meteo API.
* **Testes Automatizados:** Jest.

## ⚙️ Como Executar o Projeto

1. Clone o repositório.
2. Abra a pasta raiz e inicie o `index.html` através da extensão Live Server no VS Code.

## 🧪 Executando os Testes Unitários

1. Instale as dependências via Node.js:
   ```bash
   npm install
2. Execute a suíte de testes (Jest):
npm test

## ⚖️ Licença e Conformidade

Este projeto está licenciado sob a Licença MIT. Detalhes de terceiros, fontes e APIs estão devidamente documentados no arquivo notice.md.