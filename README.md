# Mi estantería

Estantería personal de libros en 3D, sin servidor ni compilación. Los cambios se guardan en el navegador (`localStorage`).

- `libros.js`: los libros iniciales.
- `sinopsis.js`: las sinopsis de esos libros.
- `app.js`: estanterías, ficha, buscador (Open Library), plan y hábito de lectura, y copia de seguridad.
- `sw.js`: uso sin conexión.

Para verla en local: `python3 -m http.server` y abrir `http://localhost:8000`.

La geometría 3D del libro está adaptada de [3d-bookshelf](https://github.com/elishacoad/3d-bookshelf), © 2026 Elisha Coad, licencia MIT (`LICENSE-3d-bookshelf.txt`). Las portadas pertenecen a sus editoriales. Datos del buscador: [Open Library](https://openlibrary.org).
