# 🌤️ Projeto Clima

Uma aplicação web leve e responsiva para consulta de previsão do tempo em tempo real, construída estritamente com HTML, CSS e JavaScript puro (Vanilla JS), sem a utilização de frameworks. O projeto consome os dados fornecidos gratuitamente pela API da Open-Meteo.

## 🚀 Funcionalidades

* **Busca Dinâmica (Autocomplete):** Sugere cidades em tempo real enquanto o usuário digita, utilizando *debounce* para otimização de requisições de rede.
* **Geolocalização Integrada:** Converte nomes de cidades em coordenadas geográficas automaticamente via Geocoding API.
* **Modo Noturno Inteligente:** A interface altera automaticamente para cores escuras ou claras com base no horário do sistema local e na condição climática (dia/noite) da cidade pesquisada.
* **Ícones de Clima:** Utilização da biblioteca *Weather Icons* para representação visual precisa das condições meteorológicas (WMO Codes).
* **Tratamento de Exceções:** Feedback visual claro para o usuário em caso de cidades não encontradas, falhas na rede ou indisponibilidade da API.

## 🛠️ Tecnologias Utilizadas

* **Front-end:** HTML5, CSS3, JavaScript (ES6+).
* **Back-end / Dados:** Open-Meteo API (Geocoding & Forecast).
* **Testes Automatizados:** Jest.

## ⚙️ Como Executar o Projeto

1. Clone este repositório para sua máquina local.
2. Abra a pasta raiz do projeto no seu editor de código preferido (ex: VS Code).
3. Utilize a extensão **Live Server** para abrir o arquivo `index.html` e visualizar a aplicação no navegador.

## 🧪 Executando os Testes

O projeto possui uma suíte de testes unitários para validar a lógica de integração com a API, tratando cenários de sucesso, erro de validação e *timeouts*.

1. Certifique-se de ter o [Node.js](https://nodejs.org/) instalado.
2. No terminal, instale as dependências executando:
   ```bash
   npm install