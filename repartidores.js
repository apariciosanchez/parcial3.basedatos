const crearCrud = require('./crud');
const Repartidor = require('../models/Repartidor');

// CRUD 2: colección "repartidores"
module.exports = crearCrud(Repartidor, {
  camposBusqueda: ['nombre', 'licencia', 'telefono', 'zonas_asignadas.departamento', 'zonas_asignadas.municipio'],
  alActualizar: (cambios) => {
    cambios['auditoria.fecha_modificacion'] = new Date();
    delete cambios.auditoria;
  }
});
