const crearCrud = require('./crud');
const Cliente = require('../models/Cliente');

// CRUD 1: colección "clientes"
module.exports = crearCrud(Cliente, {
  camposBusqueda: ['nombre_completo', 'dui', 'correo', 'direccion.departamento', 'direccion.municipio'],
  alActualizar: (cambios) => {
    // Cada vez que se edita, se refresca la auditoría
    cambios['auditoria.fecha_modificacion'] = new Date();
    delete cambios.auditoria;
  }
});
