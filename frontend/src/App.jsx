
import { useState } from 'react'
import './App.css'

const destinos = [
  {
    id: 1,
    nombre: 'Machu Picchu',
    ubicacion: 'Cusco, Perú',
    categoria: 'Cultural',
    descripcion: 'Descubre la impresionante ciudadela inca, rodeada de montañas y naturaleza.',
    imagen: 'https://images.unsplash.com/photo-1587595431973-160d0d94add1?w=900'
  },
  {
    id: 2,
    nombre: 'Lago Titicaca',
    ubicacion: 'Puno, Perú',
    categoria: 'Naturaleza',
    descripcion: 'Conoce el lago navegable más alto del mundo y sus tradicionales islas.',
    imagen: 'https://images.unsplash.com/photo-1544144554-41d909fadcf3?w=900'
  },
  {
    id: 3,
    nombre: 'Montaña de 7 Colores',
    ubicacion: 'Cusco, Perú',
    categoria: 'Aventura',
    descripcion: 'Disfruta de un paisaje natural único con impresionantes colores.',
    imagen: 'https://images.unsplash.com/photo-1744295816404-4c73fd69e0f2?w=900'
  },
  {
    id: 4,
    nombre: 'Cañón del Colca',
    ubicacion: 'Arequipa, Perú',
    categoria: 'Aventura',
    descripcion: 'Explora uno de los cañones más impresionantes del Perú.',
    imagen: 'https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=900'
  },
  {
    id: 5,
    nombre: 'Líneas de Nazca',
    ubicacion: 'Ica, Perú',
    categoria: 'Cultural',
    descripcion: 'Conoce los misteriosos geoglifos que forman parte del patrimonio peruano.',
    imagen: 'https://images.unsplash.com/photo-1530789253388-582c481c54b0?w=900'
  },
  {
    id: 6,
    nombre: 'Paracas',
    ubicacion: 'Ica, Perú',
    categoria: 'Naturaleza',
    descripcion: 'Visita sus playas, paisajes desérticos y la riqueza de su reserva natural.',
    imagen: 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=900'
  }
]

function App() {
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('Todos')
  const [destinoSeleccionado, setDestinoSeleccionado] = useState(null)

  const destinosFiltrados = destinos.filter((destino) => {
    const coincideBusqueda =
      destino.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      destino.ubicacion.toLowerCase().includes(busqueda.toLowerCase())

    const coincideCategoria =
      categoria === 'Todos' || destino.categoria === categoria

    return coincideBusqueda && coincideCategoria
  })

  return (
    <div className="pagina">
      <header className="navbar">
        <a className="logo" href="#">Viajo<span>.</span></a>

        <nav>
          <a href="#inicio">Inicio</a>
          <a href="#destinos">Destinos</a>
          <a href="#nosotros">Nosotros</a>
        </nav>

        <a className="boton-nav" href="#destinos">Explorar destinos</a>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-contenido">
            <span className="etiqueta">DESCUBRE EL PERÚ</span>
            <h1>Vive nuevas experiencias, <span>explora nuevos destinos.</span></h1>
            <p>
              Encuentra lugares increíbles, conoce nuevas culturas
              y comienza tu próxima aventura por el Perú.
            </p>
            <a href="#destinos" className="boton-principal">
              Explorar destinos →
            </a>
          </div>
        </section>

        <section className="seccion-destinos" id="destinos">
          <div className="encabezado">
            <span className="subtitulo">LUGARES POR DESCUBRIR</span>
            <h2>Destinos turísticos</h2>
            <p>Encuentra el lugar perfecto para tu próxima aventura.</p>
          </div>

          <div className="controles">
            <input
              type="text"
              placeholder="Buscar por destino o ubicación..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
            >
              <option value="Todos">Todas las categorías</option>
              <option value="Cultural">Cultural</option>
              <option value="Naturaleza">Naturaleza</option>
              <option value="Aventura">Aventura</option>
            </select>
          </div>

          <div className="grid-destinos">
            {destinosFiltrados.map((destino) => (
              <article className="tarjeta" key={destino.id}>
                <div className="imagen-contenedor">
                  <img src={destino.imagen} alt={destino.nombre} />
                  <span className="categoria">{destino.categoria}</span>
                </div>

                <div className="tarjeta-contenido">
                  <span className="ubicacion">📍 {destino.ubicacion}</span>
                  <h3>{destino.nombre}</h3>
                  <p>{destino.descripcion}</p>
                  <button
                    className="boton-detalle"
                    onClick={() => setDestinoSeleccionado(destino)}
                  >
                    Ver detalles →
                  </button>
                </div>
              </article>
            ))}
          </div>

          {destinosFiltrados.length === 0 && (
            <p className="sin-resultados">
              No se encontraron destinos. Prueba con otra búsqueda.
            </p>
          )}
        </section>

        <section className="nosotros" id="nosotros">
          <h2>Tu próxima aventura comienza aquí</h2>
          <p>Explora, descubre y disfruta de todo lo que el Perú tiene para ofrecer.</p>
        </section>
      </main>

      <footer>
        <p>© 2026 Viajo. Todos los derechos reservados.</p>
      </footer>

      {destinoSeleccionado && (
        <div className="modal-fondo" onClick={() => setDestinoSeleccionado(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="cerrar-modal"
              onClick={() => setDestinoSeleccionado(null)}
            >
              ×
            </button>
            <img
              src={destinoSeleccionado.imagen}
              alt={destinoSeleccionado.nombre}
            />
            <div className="modal-contenido">
              <span className="subtitulo">{destinoSeleccionado.categoria}</span>
              <h2>{destinoSeleccionado.nombre}</h2>
              <p>📍 {destinoSeleccionado.ubicacion}</p>
              <p>{destinoSeleccionado.descripcion}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
