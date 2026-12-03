const express = require('express');
const Envio = require('../models/Envio');
const Repartidor = require('../models/Repartidor');
const Pago = require('../models/Pago');

const router = express.Router();

// Escapa texto del usuario para usarlo dentro de una expresión regular
const escapar = (txt) => String(txt).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Convierte un query param a número (o undefined si viene vacío / inválido)
const numero = (valor) => {
  if (valor === undefined || valor === '') return undefined;
  const n = Number(valor);
  return Number.isNaN(n) ? undefined : n;
};

// Arma un filtro de rango { $gte, $lte } con los valores que existan
const rango = (min, max) => {
  const filtro = {};
  if (min !== undefined) filtro.$gte = min;
  if (max !== undefined) filtro.$lte = max;
  return Object.keys(filtro).length ? filtro : undefined;
};

const enviarError = (res, error) => {
  console.error(error);
  res.status(500).json({ ok: false, mensaje: 'Error al ejecutar la búsqueda' });
};

/**
 * 1) Envíos pendientes o en ruta, por departamento y costo de envío
 *    GET /api/busquedas/envios?estado=pendiente|en_ruta&departamento=San Miguel&costo_min=10&costo_max=50
 *    Si no se manda "estado", trae pendientes y en ruta.
 */
router.get('/envios', async (req, res) => {
  try {
    const { estado, departamento } = req.query;
    const filtro = {};

    if (estado === 'pendiente' || estado === 'en_ruta') {
      filtro.estado = estado;
    } else {
      filtro.estado = { $in: ['pendiente', 'en_ruta'] };
    }

    if (departamento) {
      filtro['direccion_destino.departamento'] = new RegExp(`^${escapar(departamento)}$`, 'i');
    }

    const costo = rango(numero(req.query.costo_min), numero(req.query.costo_max));
    if (costo) filtro.costo_envio = costo;

    const datos = await Envio.find(filtro)
      .populate('id_cliente', 'nombre_completo telefono')
      .populate('id_repartidor', 'nombre')
      .sort({ costo_envio: -1 });

    res.json({ ok: true, total: datos.length, data: datos });
  } catch (error) {
    enviarError(res, error);
  }
});

/**
 * 2) Repartidores disponibles por zonas asignadas
 *    GET /api/busquedas/repartidores-disponibles?disponible=true&departamento=San Miguel&municipio=Chinameca
 *    "disponible" usa el campo "activo" (true por defecto).
 */
router.get('/repartidores-disponibles', async (req, res) => {
  try {
    const { departamento, municipio } = req.query;
    const filtro = {};

    filtro.activo = req.query.disponible === 'false' ? false : true;

    const zona = {};
    if (departamento) zona.departamento = new RegExp(`^${escapar(departamento)}$`, 'i');
    if (municipio) zona.municipio = new RegExp(`^${escapar(municipio)}$`, 'i');
    if (Object.keys(zona).length) filtro.zonas_asignadas = { $elemMatch: zona };

    const datos = await Repartidor.find(filtro).sort({ nombre: 1 });
    res.json({ ok: true, total: datos.length, data: datos });
  } catch (error) {
    enviarError(res, error);
  }
});

/**
 * 3) Pagos que requieren revisión, según estado, monto y método de pago
 *    GET /api/busquedas/pagos-revision?estado=pendiente|fallido&monto_min=10&monto_max=100&metodo=tarjeta
 *    Si no se manda "estado", trae pendientes y fallidos (los que necesitan revisión).
 */
router.get('/pagos-revision', async (req, res) => {
  try {
    const { estado, metodo } = req.query;
    const filtro = {};

    if (estado === 'pendiente' || estado === 'fallido' || estado === 'aprobado') {
      filtro.estado_pago = estado;
    } else {
      filtro.estado_pago = { $in: ['pendiente', 'fallido'] };
    }

    if (metodo) filtro.metodo_pago = metodo;

    const monto = rango(numero(req.query.monto_min), numero(req.query.monto_max));
    if (monto) filtro.monto = monto;

    const datos = await Pago.find(filtro)
      .populate('id_cliente', 'nombre_completo')
      .populate('id_envio', 'codigo_rastreo estado')
      .sort({ monto: -1 });

    res.json({ ok: true, total: datos.length, data: datos });
  } catch (error) {
    enviarError(res, error);
  }
});

/**
 * 4) Clientes con mayor cantidad de envíos y costos acumulados
 *    GET /api/busquedas/clientes-top?min_envios=2&costo_min=50&limite=10
 */
router.get('/clientes-top', async (req, res) => {
  try {
    const minEnvios = numero(req.query.min_envios) ?? 1;
    const costoMin = numero(req.query.costo_min) ?? 0;
    const limite = numero(req.query.limite) ?? 10;

    const datos = await Envio.aggregate([
      {
        $group: {
          _id: '$id_cliente',
          total_envios: { $sum: 1 },
          costo_acumulado: { $sum: '$costo_envio' }
        }
      },
      { $match: { total_envios: { $gte: minEnvios }, costo_acumulado: { $gte: costoMin } } },
      {
        $lookup: { from: 'clientes', localField: '_id', foreignField: '_id', as: 'cliente' }
      },
      { $unwind: '$cliente' },
      {
        $project: {
          _id: 0,
          id_cliente: '$_id',
          nombre_completo: '$cliente.nombre_completo',
          departamento: '$cliente.direccion.departamento',
          total_envios: 1,
          costo_acumulado: { $round: ['$costo_acumulado', 2] }
        }
      },
      { $sort: { total_envios: -1, costo_acumulado: -1 } },
      { $limit: limite }
    ]);

    res.json({ ok: true, total: datos.length, data: datos });
  } catch (error) {
    enviarError(res, error);
  }
});

/**
 * 5) Repartidores con alto volumen de entregas
 *    GET /api/busquedas/repartidores-top?min_entregados=2&limite=10
 */
router.get('/repartidores-top', async (req, res) => {
  try {
    const minEntregados = numero(req.query.min_entregados) ?? 1;
    const limite = numero(req.query.limite) ?? 10;

    const datos = await Envio.aggregate([
      { $match: { estado: 'entregado', id_repartidor: { $ne: null } } },
      {
        $group: {
          _id: '$id_repartidor',
          envios_entregados: { $sum: 1 },
          ingresos_generados: { $sum: '$costo_envio' }
        }
      },
      { $match: { envios_entregados: { $gte: minEntregados } } },
      {
        $lookup: { from: 'repartidores', localField: '_id', foreignField: '_id', as: 'repartidor' }
      },
      { $unwind: '$repartidor' },
      {
        $project: {
          _id: 0,
          id_repartidor: '$_id',
          nombre: '$repartidor.nombre',
          activo: '$repartidor.activo',
          envios_entregados: 1,
          ingresos_generados: { $round: ['$ingresos_generados', 2] }
        }
      },
      { $sort: { envios_entregados: -1 } },
      { $limit: limite }
    ]);

    res.json({ ok: true, total: datos.length, data: datos });
  } catch (error) {
    enviarError(res, error);
  }
});

module.exports = router;
