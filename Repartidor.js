const mongoose = require('mongoose');

const repartidorSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    licencia: { type: String, required: true, trim: true },
    telefono: { type: String, trim: true },
    zonas_asignadas: [
      {
        _id: false,
        departamento: { type: String, trim: true },
        municipio: { type: String, trim: true }
      }
    ],
    activo: { type: Boolean, default: true },
    auditoria: {
      fecha_modificacion: { type: Date, default: Date.now },
      usuario_sistema: { type: String, default: 'api_rapidexpress' }
    }
  },
  { collection: 'repartidores', versionKey: false }
);

module.exports = mongoose.model('Repartidor', repartidorSchema);
