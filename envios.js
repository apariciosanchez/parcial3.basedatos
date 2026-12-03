const crearCrud = require('./crud');
const Envio = require('../models/Envio');

// CRUD 3: colección "envios"
module.exports = crearCrud(Envio, {
  camposBusqueda: [
    'codigo_rastreo',
    'estado',
    'direccion_destino.departamento',
    'direccion_destino.municipio'
  ]
});
