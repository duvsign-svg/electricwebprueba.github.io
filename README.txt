WEB ELECTRO SMART - VERSIÓN CON FIREBASE

Esta versión fue modificada para que el panel administrador guarde productos en Firebase.
Cuando guardes, edites o elimines un producto en admin.html, la tienda index.html se actualiza automáticamente desde la base de datos online.

ARCHIVOS INCLUIDOS
- index.html: vista pública del comprador.
- admin.html: panel administrativo.
- styles.css: diseño visual.
- firebase-config.js: aquí debes pegar la configuración de Firebase.
- data.js: conexión con Firebase, productos, configuración, imágenes y WhatsApp.
- app.js: funcionamiento de la tienda pública.
- admin.js: funcionamiento del panel administrativo.
- firebase-rules-firestore.txt: reglas temporales de Firestore.
- firebase-rules-storage.txt: reglas temporales de Storage.

PASO 1: CREAR FIREBASE
1. Entra a Firebase Console.
2. Crea un proyecto nuevo.
3. Crea una app web.
4. Copia la configuración de Firebase.
5. Abre firebase-config.js y reemplaza los textos PEGA_AQUI... por tus datos reales.

PASO 2: ACTIVAR FIRESTORE
1. En Firebase, entra a Firestore Database.
2. Crea la base de datos.
3. Usa modo de prueba para comenzar.
4. Opcionalmente copia las reglas de firebase-rules-firestore.txt.

PASO 3: ACTIVAR STORAGE PARA IMÁGENES
1. En Firebase, entra a Storage.
2. Activa Storage.
3. Opcionalmente copia las reglas de firebase-rules-storage.txt.

PASO 4: USAR LA WEB
1. Sube estos archivos a tu hosting.
2. Abre index.html para ver la tienda.
3. Abre admin.html para administrar productos.
4. Contraseña demo: smart2026.
5. Al guardar un producto, se guardará en Firebase y aparecerá automáticamente en index.html.

IMPORTANTE SOBRE SEGURIDAD
Esta versión usa una contraseña demo en el navegador para facilitar el uso.
Para una tienda real, lo correcto es usar Firebase Authentication y reglas de seguridad privadas.
Las reglas incluidas son temporales para pruebas, no son recomendables como seguridad final.

NOTA
Si no pegas la configuración real en firebase-config.js, la web seguirá funcionando con localStorage como respaldo, pero los cambios no serán públicos para todos.
