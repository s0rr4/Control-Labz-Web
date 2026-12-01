import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { labService } from '../services/labService';

export default function LabsPage() {
  const { user } = useAuth();
  const [laboratorio, setLaboratorio] = useState('');
  const [laboratorios, setLaboratorios] = useState([]);
  const [estatus, setEstatus] = useState('');
  const [computers, setComputers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ numeroInventario: '', especificaciones: '' });
  const [form, setForm] = useState({ materia: '', horasUso: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadComputers = async () => {
    setLoading(true);
    setError('');
    try {
      const nextComputers = await labService.computers();
      const nextLaboratorios = [...new Set(nextComputers.map((computer) => computer.laboratorio).filter(Boolean))]
        .sort((first, second) => first.localeCompare(second, 'es'));
      setComputers(nextComputers);
      setLaboratorios(nextLaboratorios);
      setLaboratorio((current) => nextLaboratorios.includes(current) ? current : '');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredComputers = computers.filter((computer) =>
    (!laboratorio || computer.laboratorio === laboratorio) &&
    (!estatus || computer.estatus === estatus)
  );

  useEffect(() => { loadComputers(); }, []);

  const handleSelect = (computer) => {
    if (computer.estatus !== 'DISPONIBLE') return;
    setSelected(computer);
    setForm({ materia: '', horasUso: '' });
    setError('');
  };

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleEdit = (computer) => {
    setEditing(computer);
    setEditForm({
      numeroInventario: computer.numeroInventario,
      especificaciones: computer.especificaciones,
    });
    setError('');
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    const numeroInventario = editForm.numeroInventario.trim();
    const especificaciones = editForm.especificaciones.trim();
    if (!numeroInventario || !especificaciones) {
      setError('El nombre y las especificaciones son obligatorios.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await labService.updateComputer(editing.id, { numeroInventario, especificaciones });
      setEditing(null);
      setMessage('Computadora actualizada correctamente.');
      await loadComputers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleComputerStatus = async (computer) => {
    const estatus = computer.estatus === 'DISPONIBLE' ? 'MANTENIMIENTO' : 'DISPONIBLE';
    if (computer.estatus === 'OCUPADA' && !window.confirm(`¿Liberar ${computer.numeroInventario} y cerrar su asignación activa?`)) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      await labService.updateComputer(computer.id, { estatus });
      setMessage(estatus === 'DISPONIBLE' ? 'Computadora marcada como disponible.' : 'Computadora enviada a mantenimiento.');
      await loadComputers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const hours = Number(form.horasUso);
    if (!form.materia.trim() || !Number.isFinite(hours) || hours <= 0) {
      setError('Complete los datos y capture horas positivas.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await labService.createAssignment({
        computerId: selected.id,
        userId: user.id,
        materia: form.materia.trim(),
        horasUso: hours,
      });
      setSelected(null);
      setMessage('Asignación registrada correctamente.');
      await loadComputers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <div className="page-heading">
        <div><span className="eyebrow">Inventario disponible</span><h2>Laboratorios y computadoras</h2></div>
        <div className="filters">
          <select value={laboratorio} onChange={(event) => setLaboratorio(event.target.value)}>
            <option value="">Todos los laboratorios</option>
            {laboratorios.map((lab) => <option key={lab} value={lab}>{lab}</option>)}
          </select>
          <select value={estatus} onChange={(event) => setEstatus(event.target.value)}>
            <option value="">Todos los estados</option>
            <option value="DISPONIBLE">Disponible</option>
            <option value="OCUPADA">Ocupada</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
          </select>
        </div>
      </div>
      {message && <div className="alert success">{message}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && !selected && <div className="loading-inline">Cargando computadoras...</div>}
      <div className="computer-grid">
        {filteredComputers.map((computer) => user?.rol === 'ADMIN' ? (
          <article className={`computer-card admin-computer-card ${computer.estatus.toLowerCase()}`} key={computer.id}>
            <span className="status-dot" />
            <strong>{computer.numeroInventario}</strong>
            <small className="computer-lab">Laboratorio: {computer.laboratorio}</small>
            <p>{computer.especificaciones}</p>
            <small>{computer.estatus}</small>
            <div className="computer-card-actions">
              <button type="button" className="small-button" onClick={() => handleEdit(computer)}>Editar</button>
              <button type="button" className="small-button" onClick={() => handleComputerStatus(computer)}>
                {computer.estatus === 'DISPONIBLE' ? 'Enviar a mantenimiento' : computer.estatus === 'OCUPADA' ? 'Liberar equipo' : 'Marcar disponible'}
              </button>
            </div>
          </article>
        ) : (
          <button
            type="button"
            className={`computer-card ${computer.estatus.toLowerCase()}`}
            key={computer.id}
            onClick={() => handleSelect(computer)}
            disabled={computer.estatus !== 'DISPONIBLE'}
          >
            <span className="status-dot" />
            <strong>{computer.numeroInventario}</strong>
            <small className="computer-lab">Laboratorio: {computer.laboratorio}</small>
            <p>{computer.especificaciones}</p>
            <small>{computer.estatus}</small>
          </button>
        ))}
      </div>
      {!loading && !error && filteredComputers.length === 0 && (
        <div className="loading-inline">No hay computadoras para los filtros seleccionados.</div>
      )}

      {selected && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card" onSubmit={handleSubmit}>
            <div className="modal-heading"><div><span>Asignación de equipo</span><h3>{selected.numeroInventario}</h3></div><button type="button" className="icon-button" onClick={() => setSelected(null)}>×</button></div>
            <label>Laboratorio<input value={selected.laboratorio} disabled /></label>
            <label>Materia<input name="materia" value={form.materia} onChange={handleChange} placeholder="Ej. Desarrollo Web" /></label>
            <label>Horas de uso<input name="horasUso" type="number" min="0.01" step="any" inputMode="decimal" value={form.horasUso} onChange={handleChange} /></label>
            {error && <div className="alert error">{error}</div>}
            <button className="primary-button full" disabled={loading}>{loading ? 'Procesando...' : 'Confirmar asignación'}</button>
          </form>
        </div>
      )}

      {editing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card" onSubmit={handleSaveEdit}>
            <div className="modal-heading"><div><span>Editar computadora</span><h3>{editing.numeroInventario}</h3></div><button type="button" className="icon-button" onClick={() => setEditing(null)}>×</button></div>
            <label>Nombre o número de inventario<input value={editForm.numeroInventario} onChange={(event) => setEditForm((current) => ({ ...current, numeroInventario: event.target.value }))} required /></label>
            <label>Especificaciones<textarea value={editForm.especificaciones} onChange={(event) => setEditForm((current) => ({ ...current, especificaciones: event.target.value }))} required /></label>
            <button className="primary-button full" disabled={loading}>{loading ? 'Guardando...' : 'Guardar cambios'}</button>
          </form>
        </div>
      )}
    </section>
  );
}
