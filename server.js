require('dns').setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 9062;

app.use(cors());
app.use(express.json());

// Front-end (HTML + CSS) servido desde la carpeta /public
app.use(express.static(path.join(__dirname, 'public')));

// CRUDs
app.use('/api/clientes', require('./routes/clientes'));
app.use('/api/repartidores', require('./routes/repartidores'));
app.use('/api/envios', require('./routes/envios'));

// Búsquedas con filtros
app.use('/api/busquedas', require('./routes/busquedas'));

// Ruta no encontrada (solo para /api)
app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, mensaje: 'Ruta no encontrada' });
});

conectarDB()
  .then(() => {
    app.listen(PORT, () => console.log(`API lista en http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error('No se pudo conectar a MongoDB:', error.message);
    process.exit(1);
  });
