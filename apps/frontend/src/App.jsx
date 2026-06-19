import { useEffect, useState } from 'react';

function App() {
  const [tasks, setTasks] = useState([]);
  const [source, setSource] = useState('');
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    async function fetchTasks() {
      try {
        const response = await fetch('/api/tasks', {
          headers: {
            Accept: 'application/json'
          },
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`La API respondio con HTTP ${response.status}`);
        }

        const contentType = response.headers.get('content-type') || '';

        if (!contentType.includes('application/json')) {
          throw new Error('La API no devolvio JSON. Revisa el proxy inverso de Nginx.');
        }

        const payload = await response.json();
        const taskList = Array.isArray(payload.data) ? payload.data : [];

        setTasks(taskList);
        setSource(payload.source || 'unknown');
        setStatus(taskList.length > 0 ? 'success' : 'empty');
      } catch (requestError) {
        if (requestError.name === 'AbortError') {
          setError('Tiempo de espera agotado al conectar con la API.');
        } else {
          setError(requestError.message || 'Error desconocido al conectar con la API.');
        }

        setStatus('error');
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    fetchTasks();

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  if (status === 'loading') {
    return (
      <main>
        <h1>Task Manager</h1>
        <p>Cargando datos...</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main>
        <h1>Task Manager</h1>
        <p>Error al conectar con la API.</p>
        <pre>{error}</pre>
      </main>
    );
  }

  if (status === 'empty') {
    return (
      <main>
        <h1>Task Manager</h1>
        <p>Conexion exitosa, pero no hay tareas.</p>
        <p>Fuente de datos: {source}</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Task Manager</h1>
      <p>Conexion exitosa. Datos servidos desde: {source}</p>

      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <strong>{task.title}</strong> - {task.status} - asignada a {task.username}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default App;
