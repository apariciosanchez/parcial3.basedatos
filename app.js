const API = '/api';

/* =========================================================
   Utilidades
   ========================================================= */
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

function setPath(obj, path, valor) {
  const partes = path.split('.');
  let actual = obj;
  partes.slice(0, -1).forEach((k) => {
    actual[k] = actual[k] || {};
    actual = actual[k];
  });
  actual[partes[partes.length - 1]] = valor;
}

const fechaCorta = (f) => (f ? new Date(f).toLocaleDateString('es-SV') : '—');
const dinero = (n) => (n == null ? '—' : `$${Number(n).toFixed(2)}`);
const badge = (txt) => `<span class="badge badge--${esc(txt)}">${esc(String(txt).replace('_', ' '))}</span>`;
const siNo = (b) => `<span class="badge badge--${b ? 'si' : 'no'}">${b ? 'Sí' : 'No'}</span>`;

let toastTimer;
function aviso(mensaje, error = false) {
  const t = document.getElementById('toast');
  t.textContent = mensaje;
  t.classList.toggle('is-error', error);
  t.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-visible'), 3000);
}

async function api(metodo, url, cuerpo) {
  const opciones = { method: metodo, headers: {} };
  if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }
  const resp = await fetch(API + url, opciones);
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || json.ok === false) {
    throw new Error(json.mensaje || `Error ${resp.status}`);
  }
  return json;
}

/* =========================================================
   Definición de los 3 CRUD
   ========================================================= */
const DEPARTAMENTOS = [
  'Ahuachapán', 'Cabañas', 'Chalatenango', 'Cuscatlán', 'La Libertad', 'La Paz', 'La Unión',
  'Morazán', 'San Miguel', 'San Salvador', 'San Vicente', 'Santa Ana', 'Sonsonate', 'Usulután'
];

const ENTIDADES = {
  clientes: {
    titulo: 'Clientes',
    url: '/clientes',
    placeholderBusqueda: 'Buscar por nombre, DUI, correo, departamento…',
    campos: [
      { name: 'nombre_completo', label: 'Nombre completo', type: 'text', required: true },
      { name: 'dui', label: 'DUI', type: 'text', required: true },
      { name: 'telefono', label: 'Teléfono', type: 'text' },
      { name: 'correo', label: 'Correo', type: 'email' },
      { name: 'direccion.departamento', label: 'Departamento', type: 'select', opciones: DEPARTAMENTOS },
      { name: 'direccion.municipio', label: 'Municipio', type: 'text' },
      { name: 'direccion.colonia', label: 'Colonia', type: 'text' },
      { name: 'direccion.detalle', label: 'Detalle de dirección', type: 'text' },
      { name: 'tiene_envios_pendientes', label: 'Tiene envíos pendientes', type: 'checkbox' }
    ],
    columnas: [
      { label: 'Nombre', valor: (d) => esc(d.nombre_completo) },
      { label: 'DUI', valor: (d) => esc(d.dui) },
      { label: 'Teléfono', valor: (d) => esc(d.telefono) },
      { label: 'Municipio', valor: (d) => esc(getPath(d, 'direccion.municipio')) },
      { label: 'Departamento', valor: (d) => esc(getPath(d, 'direccion.departamento')) },
      { label: 'Pendientes', valor: (d) => siNo(d.tiene_envios_pendientes) }
    ]
  },

  repartidores: {
    titulo: 'Repartidores',
    url: '/repartidores',
    placeholderBusqueda: 'Buscar por nombre, licencia, zona…',
    campos: [
      { name: 'nombre', label: 'Nombre', type: 'text', required: true },
      { name: 'licencia', label: 'Licencia', type: 'text', required: true },
      { name: 'telefono', label: 'Teléfono', type: 'text' },
      {
        name: 'zonas_asignadas',
        label: 'Zonas (Departamento:Municipio; …)',
        type: 'zonas',
        placeholder: 'San Miguel:San Miguel; Usulután:Usulután'
      },
      { name: 'activo', label: 'Activo / disponible', type: 'checkbox', porDefecto: true }
    ],
    columnas: [
      { label: 'Nombre', valor: (d) => esc(d.nombre) },
      { label: 'Licencia', valor: (d) => esc(d.licencia) },
      { label: 'Teléfono', valor: (d) => esc(d.telefono) },
      {
        label: 'Zonas',
        valor: (d) => esc((d.zonas_asignadas || []).map((z) => `${z.municipio} (${z.departamento})`).join(', '))
      },
      { label: 'Activo', valor: (d) => siNo(d.activo) }
    ]
  },

  envios: {
    titulo: 'Envíos',
    url: '/envios',
    placeholderBusqueda: 'Buscar por código, estado, departamento, municipio…',
    campos: [
      { name: 'codigo_rastreo', label: 'Código de rastreo', type: 'text', required: true, placeholder: 'REX-2026-000110' },
      { name: 'id_cliente', label: 'Cliente', type: 'select-remoto', fuente: 'clientes', etiqueta: 'nombre_completo', required: true },
      { name: 'id_repartidor', label: 'Repartidor', type: 'select-remoto', fuente: 'repartidores', etiqueta: 'nombre', opcional: true },
      { name: 'direccion_destino.departamento', label: 'Departamento destino', type: 'select', opciones: DEPARTAMENTOS },
      { name: 'direccion_destino.municipio', label: 'Municipio destino', type: 'text' },
      { name: 'direccion_destino.colonia', label: 'Colonia destino', type: 'text' },
      { name: 'direccion_destino.detalle', label: 'Detalle destino', type: 'text' },
      { name: 'peso_kg', label: 'Peso (kg)', type: 'number', step: '0.1' },
      { name: 'costo_envio', label: 'Costo de envío ($)', type: 'number', step: '0.01', required: true },
      { name: 'estado', label: 'Estado', type: 'select', opciones: ['pendiente', 'en_ruta', 'entregado', 'devuelto'], porDefecto: 'pendiente' },
      { name: 'fecha_envio', label: 'Fecha de envío', type: 'date' },
      { name: 'fecha_entrega', label: 'Fecha de entrega', type: 'date' }
    ],
    columnas: [
      { label: 'Código', valor: (d) => esc(d.codigo_rastreo) },
      { label: 'Destino', valor: (d) => esc(`${getPath(d, 'direccion_destino.municipio') || ''}, ${getPath(d, 'direccion_destino.departamento') || ''}`) },
      { label: 'Peso', valor: (d) => (d.peso_kg == null ? '—' : `${d.peso_kg} kg`) },
      { label: 'Costo', valor: (d) => dinero(d.costo_envio) },
      { label: 'Estado', valor: (d) => badge(d.estado) },
      { label: 'Fecha envío', valor: (d) => fechaCorta(d.fecha_envio) }
    ]
  }
};

/* =========================================================
   Generador del CRUD en pantalla
   ========================================================= */
const cache = { clientes: [], repartidores: [] }; // para los <select> remotos

function campoHTML(c, entidad) {
  const id = `${entidad}-${c.name.replace(/\./g, '_')}`;
  const req = c.required ? 'required' : '';

  if (c.type === 'checkbox') {
    return `<div class="campo campo--check">
      <input type="checkbox" id="${id}" data-name="${c.name}" ${c.porDefecto ? 'checked' : ''}>
      <label for="${id}">${esc(c.label)}</label></div>`;
  }

  let control;
  if (c.type === 'select') {
    const ops = c.opciones.map((o) => `<option value="${esc(o)}">${esc(o.replace('_', ' '))}</option>`).join('');
    control = `<select id="${id}" data-name="${c.name}" ${req}><option value="">— Seleccione —</option>${ops}</select>`;
  } else if (c.type === 'select-remoto') {
    control = `<select id="${id}" data-name="${c.name}" ${req}><option value="">— Seleccione —</option></select>`;
  } else {
    const tipo = c.type === 'zonas' ? 'text' : c.type;
    control = `<input id="${id}" data-name="${c.name}" type="${tipo}" ${req}
      ${c.step ? `step="${c.step}"` : ''} ${c.type === 'number' ? 'min="0"' : ''}
      ${c.placeholder ? `placeholder="${esc(c.placeholder)}"` : ''}>`;
  }
  return `<div class="campo"><label for="${id}">${esc(c.label)}${c.required ? ' *' : ''}</label>${control}</div>`;
}

function leerFormulario(form, def) {
  const cuerpo = {};
  def.campos.forEach((c) => {
    const el = form.querySelector(`[data-name="${c.name}"]`);
    let valor;
    if (c.type === 'checkbox') valor = el.checked;
    else if (c.type === 'number') valor = el.value === '' ? undefined : Number(el.value);
    else if (c.type === 'zonas') {
      valor = el.value
        .split(';')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
          const [departamento, municipio] = p.split(':').map((s) => (s || '').trim());
          return { departamento, municipio };
        });
    } else if (c.type === 'date') valor = el.value ? el.value : null;
    else if (c.type === 'select-remoto') valor = el.value || null;
    else valor = el.value;
    if (valor !== undefined) setPath(cuerpo, c.name, valor);
  });
  return cuerpo;
}

function llenarFormulario(form, def, doc) {
  def.campos.forEach((c) => {
    const el = form.querySelector(`[data-name="${c.name}"]`);
    const v = getPath(doc, c.name);
    if (c.type === 'checkbox') el.checked = !!v;
    else if (c.type === 'zonas') el.value = (v || []).map((z) => `${z.departamento}:${z.municipio}`).join('; ');
    else if (c.type === 'date') el.value = v ? String(v).slice(0, 10) : '';
    else el.value = v ?? '';
  });
}

function limpiarFormulario(form, def) {
  form.reset();
  form.dataset.editId = '';
  def.campos.forEach((c) => {
    const el = form.querySelector(`[data-name="${c.name}"]`);
    if (c.type === 'checkbox') el.checked = !!c.porDefecto;
    else if (c.porDefecto) el.value = c.porDefecto;
  });
  form.querySelector('.titulo-form').textContent = `Nuevo registro de ${def.titulo.toLowerCase()}`;
  form.querySelector('[data-accion="cancelar"]').hidden = true;
  form.querySelector('[type="submit"]').textContent = 'Guardar';
}

async function cargarSelectsRemotos(panel, def) {
  for (const c of def.campos.filter((x) => x.type === 'select-remoto')) {
    const { data } = await api('GET', `/${c.fuente}`);
    cache[c.fuente] = data;
    const select = panel.querySelector(`[data-name="${c.name}"]`);
    const actual = select.value;
    select.innerHTML =
      '<option value="">— Seleccione —</option>' +
      data.map((d) => `<option value="${esc(d._id)}">${esc(d[c.etiqueta])}</option>`).join('');
    select.value = actual;
  }
}

function montarCrud(clave) {
  const def = ENTIDADES[clave];
  const panel = document.getElementById(clave);

  panel.innerHTML = `
    <div class="tarjeta">
      <form novalidate>
        <h2 class="titulo-form"></h2>
        <p class="desc">Los campos con * son obligatorios.</p>
        <div class="rejilla">${def.campos.map((c) => campoHTML(c, clave)).join('')}</div>
        <div class="acciones">
          <button type="submit" class="btn btn--naranja">Guardar</button>
          <button type="button" class="btn btn--gris" data-accion="cancelar" hidden>Cancelar edición</button>
        </div>
      </form>
    </div>
    <div class="tarjeta">
      <h2>Listado de ${esc(def.titulo.toLowerCase())}</h2>
      <div class="barra-lista">
        <input type="search" placeholder="${esc(def.placeholderBusqueda)}" data-accion="buscar">
        <span class="contador"></span>
      </div>
      <div class="tabla-wrap"><table>
        <thead><tr>${def.columnas.map((c) => `<th>${esc(c.label)}</th>`).join('')}<th>Acciones</th></tr></thead>
        <tbody></tbody>
      </table></div>
    </div>`;

  const form = panel.querySelector('form');
  const tbody = panel.querySelector('tbody');
  const contador = panel.querySelector('.contador');
  const buscador = panel.querySelector('[data-accion="buscar"]');
  let registros = [];

  limpiarFormulario(form, def);

  async function listar() {
    try {
      const q = buscador.value.trim();
      const { data } = await api('GET', `${def.url}${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      registros = data;
      contador.textContent = `${data.length} registro(s)`;
      tbody.innerHTML = data.length
        ? data
            .map(
              (d, i) => `<tr>
                ${def.columnas.map((c) => `<td>${c.valor(d)}</td>`).join('')}
                <td class="acciones-td">
                  <button class="btn btn--mini" data-editar="${i}">Editar</button>
                  <button class="btn btn--mini btn--rojo" data-eliminar="${i}">Eliminar</button>
                </td></tr>`
            )
            .join('')
        : `<tr><td class="vacio" colspan="${def.columnas.length + 1}">Sin resultados</td></tr>`;
    } catch (e) {
      aviso(e.message, true);
    }
  }

  // CREATE / UPDATE
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const cuerpo = leerFormulario(form, def);
    const id = form.dataset.editId;
    try {
      if (id) {
        await api('PUT', `${def.url}/${id}`, cuerpo);
        aviso('Registro actualizado');
      } else {
        await api('POST', def.url, cuerpo);
        aviso('Registro creado');
      }
      limpiarFormulario(form, def);
      listar();
    } catch (e) {
      aviso(e.message, true);
    }
  });

  form.querySelector('[data-accion="cancelar"]').addEventListener('click', () => limpiarFormulario(form, def));

  // Editar / Eliminar (delegación de eventos)
  tbody.addEventListener('click', async (ev) => {
    const btnEditar = ev.target.closest('[data-editar]');
    const btnEliminar = ev.target.closest('[data-eliminar]');

    if (btnEditar) {
      const doc = registros[Number(btnEditar.dataset.editar)];
      await cargarSelectsRemotos(panel, def);
      llenarFormulario(form, def, doc);
      form.dataset.editId = doc._id;
      form.querySelector('.titulo-form').textContent = `Editando ${def.titulo.toLowerCase()}`;
      form.querySelector('[data-accion="cancelar"]').hidden = false;
      form.querySelector('[type="submit"]').textContent = 'Actualizar';
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (btnEliminar) {
      const doc = registros[Number(btnEliminar.dataset.eliminar)];
      if (!confirm('¿Seguro que deseas eliminar este registro?')) return;
      try {
        await api('DELETE', `${def.url}/${doc._id}`);
        aviso('Registro eliminado');
        listar();
      } catch (e) {
        aviso(e.message, true);
      }
    }
  });

  let temporizador;
  buscador.addEventListener('input', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(listar, 300);
  });

  panel.recargar = async () => {
    await cargarSelectsRemotos(panel, def).catch(() => {});
    await listar();
  };
  panel.recargar();
}

/* =========================================================
   Las 5 búsquedas con filtros
   ========================================================= */
const BUSQUEDAS = [
  {
    id: 'envios',
    titulo: '1. Envíos pendientes o en ruta',
    desc: 'Filtra por estado, departamento de destino y rango de costo de envío.',
    url: '/busquedas/envios',
    filtros: [
      { name: 'estado', label: 'Estado', type: 'select', opciones: [['', 'Pendientes y en ruta'], ['pendiente', 'Pendiente'], ['en_ruta', 'En ruta']] },
      { name: 'departamento', label: 'Departamento', type: 'select', opciones: [['', 'Todos'], ...DEPARTAMENTOS.map((d) => [d, d])] },
      { name: 'costo_min', label: 'Costo mínimo ($)', type: 'number' },
      { name: 'costo_max', label: 'Costo máximo ($)', type: 'number' }
    ],
    columnas: [
      ['Código', (d) => esc(d.codigo_rastreo)],
      ['Cliente', (d) => esc(getPath(d, 'id_cliente.nombre_completo'))],
      ['Repartidor', (d) => esc(getPath(d, 'id_repartidor.nombre') || 'Sin asignar')],
      ['Destino', (d) => esc(`${getPath(d, 'direccion_destino.municipio') || ''}, ${getPath(d, 'direccion_destino.departamento') || ''}`)],
      ['Costo', (d) => dinero(d.costo_envio)],
      ['Estado', (d) => badge(d.estado)]
    ]
  },
  {
    id: 'repartidores-disponibles',
    titulo: '2. Repartidores disponibles por zona',
    desc: 'Filtra por disponibilidad (activo) y por zona asignada (departamento y/o municipio).',
    url: '/busquedas/repartidores-disponibles',
    filtros: [
      { name: 'disponible', label: 'Disponibilidad', type: 'select', opciones: [['true', 'Disponibles'], ['false', 'No disponibles']] },
      { name: 'departamento', label: 'Departamento', type: 'select', opciones: [['', 'Todos'], ...DEPARTAMENTOS.map((d) => [d, d])] },
      { name: 'municipio', label: 'Municipio', type: 'text' }
    ],
    columnas: [
      ['Nombre', (d) => esc(d.nombre)],
      ['Teléfono', (d) => esc(d.telefono)],
      ['Zonas asignadas', (d) => esc((d.zonas_asignadas || []).map((z) => `${z.municipio} (${z.departamento})`).join(', '))],
      ['Disponible', (d) => siNo(d.activo)]
    ]
  },
  {
    id: 'pagos-revision',
    titulo: '3. Pagos que requieren revisión',
    desc: 'Filtra por estado del pago, rango de monto y método de pago.',
    url: '/busquedas/pagos-revision',
    filtros: [
      { name: 'estado', label: 'Estado del pago', type: 'select', opciones: [['', 'Pendientes y fallidos'], ['pendiente', 'Pendiente'], ['fallido', 'Fallido'], ['aprobado', 'Aprobado']] },
      { name: 'metodo', label: 'Método de pago', type: 'select', opciones: [['', 'Todos'], ['efectivo', 'Efectivo'], ['tarjeta', 'Tarjeta'], ['contra_entrega', 'Contra entrega']] },
      { name: 'monto_min', label: 'Monto mínimo ($)', type: 'number' },
      { name: 'monto_max', label: 'Monto máximo ($)', type: 'number' }
    ],
    columnas: [
      ['Envío', (d) => esc(getPath(d, 'id_envio.codigo_rastreo'))],
      ['Cliente', (d) => esc(getPath(d, 'id_cliente.nombre_completo'))],
      ['Monto', (d) => dinero(d.monto)],
      ['Método', (d) => esc(String(d.metodo_pago || '').replace('_', ' '))],
      ['Fecha', (d) => fechaCorta(d.fecha)],
      ['Estado', (d) => badge(d.estado_pago)]
    ]
  },
  {
    id: 'clientes-top',
    titulo: '4. Clientes con más envíos y costos acumulados',
    desc: 'Ranking de clientes. Filtra por mínimo de envíos y costo acumulado mínimo.',
    url: '/busquedas/clientes-top',
    filtros: [
      { name: 'min_envios', label: 'Mínimo de envíos', type: 'number' },
      { name: 'costo_min', label: 'Costo acumulado mínimo ($)', type: 'number' },
      { name: 'limite', label: 'Máximo de resultados', type: 'number' }
    ],
    columnas: [
      ['Cliente', (d) => esc(d.nombre_completo)],
      ['Departamento', (d) => esc(d.departamento)],
      ['Total de envíos', (d) => esc(d.total_envios)],
      ['Costo acumulado', (d) => dinero(d.costo_acumulado)]
    ]
  },
  {
    id: 'repartidores-top',
    titulo: '5. Repartidores con alto volumen de entregas',
    desc: 'Ranking de repartidores. Filtra por cantidad mínima de envíos entregados.',
    url: '/busquedas/repartidores-top',
    filtros: [
      { name: 'min_entregados', label: 'Mínimo de envíos entregados', type: 'number' },
      { name: 'limite', label: 'Máximo de resultados', type: 'number' }
    ],
    columnas: [
      ['Repartidor', (d) => esc(d.nombre)],
      ['Envíos entregados', (d) => esc(d.envios_entregados)],
      ['Ingresos generados', (d) => dinero(d.ingresos_generados)],
      ['Activo', (d) => siNo(d.activo)]
    ]
  }
];

function filtroHTML(f, idBase) {
  const id = `${idBase}-${f.name}`;
  if (f.type === 'select') {
    const ops = f.opciones.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
    return `<div class="campo"><label for="${id}">${esc(f.label)}</label><select id="${id}" name="${f.name}">${ops}</select></div>`;
  }
  return `<div class="campo"><label for="${id}">${esc(f.label)}</label>
    <input id="${id}" name="${f.name}" type="${f.type}" ${f.type === 'number' ? 'min="0" step="any"' : ''}></div>`;
}

function montarBusquedas() {
  const panel = document.getElementById('busquedas');

  panel.innerHTML = BUSQUEDAS.map(
    (b) => `
    <div class="tarjeta" id="busq-${b.id}">
      <h2>${esc(b.titulo)}</h2>
      <p class="desc">${esc(b.desc)}</p>
      <form novalidate>
        <div class="rejilla">${b.filtros.map((f) => filtroHTML(f, b.id)).join('')}</div>
        <div class="acciones">
          <button type="submit" class="btn btn--naranja">Buscar</button>
          <button type="reset" class="btn btn--gris">Limpiar filtros</button>
        </div>
      </form>
      <p class="contador" style="margin-top:.8rem"></p>
      <div class="tabla-wrap"><table>
        <thead><tr>${b.columnas.map(([t]) => `<th>${esc(t)}</th>`).join('')}</tr></thead>
        <tbody></tbody>
      </table></div>
    </div>`
  ).join('');

  BUSQUEDAS.forEach((b) => {
    const tarjeta = document.getElementById(`busq-${b.id}`);
    const form = tarjeta.querySelector('form');
    const tbody = tarjeta.querySelector('tbody');
    const contador = tarjeta.querySelector('.contador');

    async function ejecutar() {
      const params = new URLSearchParams();
      new FormData(form).forEach((valor, clave) => {
        if (String(valor).trim() !== '') params.append(clave, String(valor).trim());
      });
      try {
        const { data, total } = await api('GET', `${b.url}${params.toString() ? `?${params}` : ''}`);
        contador.textContent = `${total} resultado(s)`;
        tbody.innerHTML = data.length
          ? data.map((d) => `<tr>${b.columnas.map(([, fn]) => `<td>${fn(d)}</td>`).join('')}</tr>`).join('')
          : `<tr><td class="vacio" colspan="${b.columnas.length}">Sin resultados con esos filtros</td></tr>`;
      } catch (e) {
        aviso(e.message, true);
      }
    }

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      ejecutar();
    });
    form.addEventListener('reset', () => setTimeout(ejecutar, 0));
    ejecutar();
  });
}

/* =========================================================
   Pestañas e inicio
   ========================================================= */
document.getElementById('tabs').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.tab');
  if (!btn) return;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('is-active', t === btn));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('is-active', p.id === btn.dataset.panel));
  const panel = document.getElementById(btn.dataset.panel);
  if (typeof panel.recargar === 'function') panel.recargar();
});

montarCrud('clientes');
montarCrud('repartidores');
montarCrud('envios');
montarBusquedas();
