const mongoose = require('mongoose');

const pagoSchema = new mongoose.Schema(
  {
    id_envio: { type: mongoose.Schema.Types.ObjectId, ref: 'Envio', required: true },
    id_cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'Cliente', required: true },
    monto: { type: Number, required: true, min: 0 },
    metodo_pago: { type: String, enum: ['efectivo', 'tarjeta', 'contra_entrega'] },
    fecha: { type: Date, default: Date.now },
    estado_pago: { type: String, enum: ['pendiente', 'aprobado', 'fallido'], default: 'pendiente' }
  },
  { collection: 'pagos', versionKey: false }
);

module.exports = mongoose.model('Pago', pagoSchema);
