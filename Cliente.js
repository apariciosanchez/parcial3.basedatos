const mongoose = require('mongoose');

const clienteSchema = new mongoose.Schema(
  {
    nombre_completo: { type: String, required: true, trim: true },
    dui: { type: String, required: true, trim: true },
    telefono: { type: String, trim: true },
    correo: { type: String, trim: true, lowercase: true },
    direccion: {
      departamento: { type: String, trim: true },
      municipio: { type: String, trim: true },
      colonia: { type: String, trim: true },
      detalle: { type: String, trim: true }
    },
    tiene_envios_pendientes: { type: Boolean, default: false },
    auditoria: {
      fecha_modificacion: { type: Date, default: Date.now },
      usuario_sistema: { type: String, default: 'api_rapidexpress' }
    }
  },
  { collection: 'clientes', versionKey: false }
);

module.exports = mongoose.model('Cliente', clienteSchema);
