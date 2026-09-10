import axios from 'axios';

// Remplacez 192.168.X.X par votre adresse IP locale (ex: 192.168.1.50)
// ou par l'URL de votre serveur hébergé sur Heroku/Render
const API_BASE_URL = 'http://192.168.X.X:5000/api'; 

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;