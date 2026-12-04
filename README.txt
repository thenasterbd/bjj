Arte Suave SC — temporizador con música MP3 local

La aplicación obtiene la lista de canciones directamente de la carpeta musica/ del repositorio público de GitHub. No necesita playlist.json, clave de API ni búsqueda de YouTube.

Para agregar canciones:
1. Copia los archivos MP3 dentro de musica/.
2. Sube y confirma esos archivos en la rama main del repositorio thenasterbd/artesuaveSC.
3. Cuando GitHub Pages termine de publicar los cambios, recarga la página en el televisor. La lista se actualiza automáticamente al abrir la aplicación.
4. Selecciona una canción, inicia el entrenamiento y pulsa ACTIVAR con el control remoto.

La aplicación consulta el listado público de archivos de GitHub cada vez que se carga. Si publicas esta copia en otro repositorio, cambia MUSIC_REPO_OWNER, MUSIC_REPO_NAME y MUSIC_REPO_BRANCH al inicio de script.js.

La carpeta solo se puede consultar en el repositorio después de subir y confirmar los archivos. La página abierta en el televisor no puede ver archivos que todavía estén únicamente en tu computadora.
