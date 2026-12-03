const mongoose = require('mongoose');

const ESTADOS = ['pendiente', 'en_ruta', 'entregado', 'devuelto'];

const envioSchema = new mongoose.Schema(
  {
    id_cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'Cliente', required: true },
    id_repartidor: { type: mongoose.Schema.Types.ObjectId, ref: 'Repartidor', default: null },
    id_ruta: { type: mongoose.Schema.Types.ObjectId, default: null },
    codigo_rastreo: { type: String, required: true, trim: true },
    fecha_envio: { type: Date, default: Date.now },
    fecha_entrega: { type: Date, default: null },
    direccion_destino: {
      departamento: { type: String, trim: true },
      municipio: { type: String, trim: true },
      colonia: { type: String, trim: true },
      detalle: { type: String, trim: true }
    },
    peso_kg: { type: Number, min: 0 },
    costo_envio: { type: Number, required: true, min: 0 },
    estado: { type: String, enum: ESTADOS, default: 'pendiente' },
    historial_estados: [
      {
        _id: false,
        estado: String,
        fecha: Date,
        ubicacion: String,
        comentario: String
      }
    ]
  },
  { collection: 'envios', versionKey: false }
);

module.exports = mongoose.model('Envio', envioSchema);
module.exports.ESTADOS = ESTADOS;
