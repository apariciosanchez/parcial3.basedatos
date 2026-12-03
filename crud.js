const express = require('express');
const mongoose = require('mongoose');

/**
 * Crea un CRUD completo (Create, Read, Update, Delete) para un modelo.
 *
 * Endpoints que genera (con prefijo definido en server.js):
 *   POST   /        -> crear
 *   GET    /        -> listar (acepta ?q= para buscar texto en los campos indicados)
 *   GET    /:id     -> obtener uno
 *   PUT    /:id     -> actualizar
 *   DELETE /:id     -> eliminar
 */
function crearCrud(Model, { camposBusqueda = [], alActualizar = null } = {}) {
  const router = express.Router();

  const idValido = (id) => mongoose.Types.ObjectId.isValid(id);

  const manejarError = (res, error) => {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, mensaje: error.message });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ ok: false, mensaje: `Valor inválido en "${error.path}"` });
    }
    console.error(error);
    return res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
  };

  // CREATE
  router.post('/', async (req, res) => {
    try {
      const creado = await Model.create(req.body);
      res.status(201).json({ ok: true, data: creado });
    } catch (error) {
      manejarError(res, error);
    }
  });

  // READ (todos)
  router.get('/', async (req, res) => {
    try {
      const filtro = {};
      const q = (req.query.q || '').trim();
      if (q && camposBusqueda.length) {
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filtro.$or = camposBusqueda.map((campo) => ({ [campo]: regex }));
      }
      const datos = await Model.find(filtro).sort({ _id: -1 });
      res.json({ ok: true, total: datos.length, data: datos });
    } catch (error) {
      manejarError(res, error);
    }
  });

  // READ (uno)
  router.get('/:id', async (req, res) => {
    try {
      if (!idValido(req.params.id)) {
        return res.status(400).json({ ok: false, mensaje: 'ID inválido' });
      }
      const dato = await Model.findById(req.params.id);
      if (!dato) return res.status(404).json({ ok: false, mensaje: 'No encontrado' });
      res.json({ ok: true, data: dato });
    } catch (error) {
      manejarError(res, error);
    }
  });

  // UPDATE
  router.put('/:id', async (req, res) => {
    try {
      if (!idValido(req.params.id)) {
        return res.status(400).json({ ok: false, mensaje: 'ID inválido' });
      }
      const cambios = { ...req.body };
      delete cambios._id;
      if (alActualizar) alActualizar(cambios);

      const actualizado = await Model.findByIdAndUpdate(req.params.id, cambios, {
        new: true,
        runValidators: true
      });
      if (!actualizado) return res.status(404).json({ ok: false, mensaje: 'No encontrado' });
      res.json({ ok: true, data: actualizado });
    } catch (error) {
      manejarError(res, error);
    }
  });

  // DELETE
  router.delete('/:id', async (req, res) => {
    try {
      if (!idValido(req.params.id)) {
        return res.status(400).json({ ok: false, mensaje: 'ID inválido' });
      }
      const eliminado = await Model.findByIdAndDelete(req.params.id);
      if (!eliminado) return res.status(404).json({ ok: false, mensaje: 'No encontrado' });
      res.json({ ok: true, mensaje: 'Eliminado correctamente', data: eliminado });
    } catch (error) {
      manejarError(res, error);
    }
  });

  return router;
}

module.exports = crearCrud;
